-- Stage 8 hardening. Run once in Supabase > SQL Editor.
-- These rules live in the database, so they apply no matter how a request reaches it.

-- 1. Rate limits (admins and the SQL editor are exempt)
create or replace function public.enforce_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  max_rows  int  := tg_argv[0]::int;
  hours     int  := tg_argv[1]::int;
  owner_col text := tg_argv[2];
  used      int;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  execute format(
    'select count(*) from public.%I where %I = $1 and created_at > now() - make_interval(hours => $2)',
    tg_table_name, owner_col
  ) into used using auth.uid(), hours;
  if used >= max_rows then
    raise exception 'rate_limit_exceeded';
  end if;
  return new;
end $$;

drop trigger if exists listings_rate_limit  on public.listings;
drop trigger if exists reports_rate_limit   on public.reports;
drop trigger if exists favorites_rate_limit on public.favorites;
create trigger listings_rate_limit  before insert on public.listings  for each row execute function public.enforce_rate_limit(20, 24, 'seller_id');
create trigger reports_rate_limit   before insert on public.reports   for each row execute function public.enforce_rate_limit(10, 24, 'reporter_id');
create trigger favorites_rate_limit before insert on public.favorites for each row execute function public.enforce_rate_limit(200, 1, 'user_id');

-- 2. Listing images: max 8 per listing, and the file must live in the seller's own folder
create or replace function public.guard_listing_image()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner uuid; n int;
begin
  select seller_id into owner from public.listings where id = new.listing_id;
  if owner is null then raise exception 'listing_not_found'; end if;
  if split_part(new.storage_path, '/', 1) <> owner::text then raise exception 'invalid_image_path'; end if;
  select count(*) into n from public.listing_images where listing_id = new.listing_id;
  if n >= 8 then raise exception 'too_many_images'; end if;
  return new;
end $$;
drop trigger if exists listing_images_guard on public.listing_images;
create trigger listing_images_guard before insert on public.listing_images for each row execute function public.guard_listing_image();

-- 3. Avatars must point at the user's own storage folder (no hotlinked external images)
alter table public.profiles drop constraint if exists profiles_avatar_own_folder;
alter table public.profiles add constraint profiles_avatar_own_folder
  check (avatar_url is null or avatar_url like ('%/storage/v1/object/public/avatars/' || id::text || '/%'));

-- 4. Faster description search (the browse page searches title and description)
create index if not exists listings_description_trgm_idx
  on public.listings using gin (description extensions.gin_trgm_ops);
