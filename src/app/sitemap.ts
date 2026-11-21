import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";

export const revalidate = 3600; // rebuild at most once an hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  // A plain anonymous client: the sitemap only needs public data.
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data } = await supabase
    .from("listings").select("id, updated_at").eq("status", "active").order("created_at", { ascending: false }).limit(5000);

  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/browse`, changeFrequency: "hourly", priority: 0.8 },
    ...(data ?? []).map((l) => ({ url: `${base}/listings/${l.id}`, lastModified: l.updated_at, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
