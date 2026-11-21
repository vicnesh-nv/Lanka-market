import { createBrowserClient } from "@supabase/ssr";

// For Client Components (runs in the browser). Uses only the public anon key.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
