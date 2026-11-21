"use client";

import { createClient } from "@/lib/supabase/client";

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const OWNER_KEY = "lm_push_user";   // which account turned push on for THIS device
export type PushStatus = "no-key" | "unsupported" | "needs-install" | "blocked" | "off" | "on";

function keyToBytes(base64Url: string) {
  const padded = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function currentSubscription() {
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function getPushStatus(userId: string): Promise<PushStatus> {
  if (!VAPID_PUBLIC_KEY) return "no-key";
  if (!supported()) return isIos() && !isInstalled() ? "needs-install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const sub = await currentSubscription();
  return sub && localStorage.getItem(OWNER_KEY) === userId ? "on" : "off";
}

async function register(sub: PushSubscription) {
  const json = sub.toJSON();
  return createClient().rpc("register_push_subscription", {
    p_endpoint: sub.endpoint, p_p256dh: json.keys?.p256dh ?? "", p_auth: json.keys?.auth ?? "", p_ua: navigator.userAgent.slice(0, 200),
  });
}

export async function enablePush(userId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return { ok: false, error: permission === "denied" ? "Notifications are blocked for this site. Allow them in your browser settings, then try again." : "Permission wasn't granted." };
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY) }));
    const { error } = await register(sub);
    if (error) return { ok: false, error: "Couldn't save this device. Please try again." };
    localStorage.setItem(OWNER_KEY, userId);
    return { ok: true };
  } catch {
    return { ok: false, error: "Couldn't turn on notifications in this browser." };
  }
}

export async function disablePush(userId: string): Promise<void> {
  try {
    const sub = await currentSubscription();
    if (sub) {
      await createClient().rpc("unregister_push_subscription", { p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
    if (localStorage.getItem(OWNER_KEY) === userId) localStorage.removeItem(OWNER_KEY);
  } catch { /* nothing more to do */ }
}

// On logout: stop sending THIS person's alerts to this device. (Logging back in restores it automatically.)
export async function forgetThisDevice(): Promise<void> {
  try {
    if (!supported()) return;
    const sub = await currentSubscription();
    if (sub) await createClient().rpc("unregister_push_subscription", { p_endpoint: sub.endpoint });
    sessionStorage.removeItem("lm_push_synced");
  } catch { /* ignore */ }
}

// On each visit: if this account already enabled push on this device, quietly keep it registered.
export async function syncPush(userId: string): Promise<void> {
  try {
    if (!VAPID_PUBLIC_KEY || !supported() || Notification.permission !== "granted") return;
    if (localStorage.getItem(OWNER_KEY) !== userId) return;           // only the account that opted in
    if (sessionStorage.getItem("lm_push_synced") === userId) return;
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY) }));
    const { error } = await register(sub);
    if (!error) sessionStorage.setItem("lm_push_synced", userId);
  } catch { /* ignore */ }
}
