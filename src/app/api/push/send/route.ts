import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import * as webpush from "web-push";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Called ONLY by your database (through pg_net), signed with a shared secret.
// This route cannot read your data: the database hands it everything it needs.

const ALLOWED_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
function allowedEndpoint(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && ALLOWED_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

function sameSecret(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const schema = z.object({
  notification_id: z.string().max(64),
  title: z.string().max(120),
  body: z.string().max(300).default(""),
  url: z.string().max(500).refine((v) => v.startsWith("/") && !v.startsWith("//")),
  subscriptions: z.array(z.object({ endpoint: z.string().max(2000), p256dh: z.string().max(200), auth: z.string().max(100) })).max(10),
});

export async function POST(request: Request) {
  const secret = process.env.PUSH_SECRET;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!secret || !publicKey || !privateKey || !subject) return NextResponse.json({ error: "Push is not configured" }, { status: 503 });

  const given = request.headers.get("x-push-secret");
  if (!given || !sameSecret(given, secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { notification_id, title, body, url, subscriptions } = parsed.data;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const payload = JSON.stringify({ id: notification_id, title, body, url });
  const targets = subscriptions.filter((s) => allowedEndpoint(s.endpoint));

  const results = await Promise.allSettled(
    targets.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24, urgency: "normal" }))
  );

  // 404 / 410 means the browser says this device is gone for good: forget it.
  const gone = targets.filter((_, i) => {
    const r = results[i];
    const code = r.status === "rejected" ? (r.reason as { statusCode?: number })?.statusCode : undefined;
    return code === 404 || code === 410;
  });
  if (gone.length) {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    await Promise.all(gone.map((s) => supabase.rpc("push_remove_endpoint", { p_endpoint: s.endpoint, p_secret: secret })));
  }

  return NextResponse.json({ sent: results.filter((r) => r.status === "fulfilled").length, removed: gone.length });
}
