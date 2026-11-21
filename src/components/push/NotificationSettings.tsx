"use client";

import { useEffect, useState, useTransition } from "react";
import { BellRing, Loader2, Smartphone } from "lucide-react";
import { disablePush, enablePush, getPushStatus, type PushStatus } from "@/lib/push-client";
import { savePushPreferences, sendTestNotification } from "@/app/settings/notifications/actions";

export type Prefs = { messages: boolean; reviews: boolean; listings: boolean; verification: boolean; favorites: boolean; announcements: boolean };
const GROUPS: { key: keyof Prefs; label: string; hint: string }[] = [
  { key: "messages", label: "New messages", hint: "When a buyer or seller writes to you." },
  { key: "reviews", label: "Reviews", hint: "New reviews, and requests to review a purchase." },
  { key: "listings", label: "Your listings", hint: "Approved, rejected, removed, and featured promotions." },
  { key: "verification", label: "Verification", hint: "Phone, identity and seller level updates." },
  { key: "favorites", label: "Saved listings", hint: "A listing you saved gets cheaper or is sold." },
  { key: "announcements", label: "Announcements", hint: "Important news from LankaMarket." },
];

export default function NotificationSettings({ userId, initialPrefs }: { userId: string; initialPrefs: Prefs }) {
  const [status, setStatus] = useState<PushStatus | "loading">("loading");
  const [prefs, setPrefs] = useState(initialPrefs);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();

  useEffect(() => { getPushStatus(userId).then(setStatus); }, [userId]);

  async function turnOn() {
    setBusy(true); setMsg(null);
    const res = await enablePush(userId);
    setBusy(false);
    if (!res.ok) setMsg({ ok: false, text: res.error ?? "Something went wrong." });
    setStatus(await getPushStatus(userId));
  }
  async function turnOff() {
    setBusy(true); setMsg(null);
    await disablePush(userId);
    setBusy(false);
    setStatus(await getPushStatus(userId));
  }
  function toggle(key: keyof Prefs, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    start(async () => {
      const res = await savePushPreferences(next);
      if (!res.ok) { setPrefs(prefs); setMsg({ ok: false, text: res.error ?? "Couldn't save." }); }
    });
  }
  async function test() {
    setBusy(true); setMsg(null);
    const res = await sendTestNotification();
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: "Sent. It should arrive in a few seconds. If this window is open you'll see it in your bell instead." } : { ok: false, text: res.error ?? "Couldn't send." });
  }

  const card = "space-y-3 rounded-xl border border-[var(--line)] bg-white p-5";
  const primary = "inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--tea)] px-5 text-sm font-semibold text-white hover:bg-[var(--tea-dark)] disabled:opacity-60";
  const secondary = "inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--line)] bg-white px-4 text-sm font-medium hover:bg-slate-50 disabled:opacity-60";

  return (
    <div className="space-y-5">
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-lg border px-3.5 py-2.5 text-sm ${msg.ok ? "border-emerald-200 bg-emerald-50 text-[var(--tea-dark)]" : "border-red-200 bg-red-50 text-[var(--danger)]"}`}>{msg.text}</p>}

      <section className={card} aria-labelledby="dev-h">
        <h2 id="dev-h" className="font-display flex items-center gap-2 text-xl font-bold"><Smartphone className="h-5 w-5" aria-hidden />This device</h2>
        {status === "loading" && <p className="text-sm text-slate-500">Checking...</p>}
        {status === "no-key" && <p className="text-sm text-slate-600">Push notifications haven&apos;t been set up on this site yet. You still get everything in your notification center.</p>}
        {status === "unsupported" && <p className="text-sm text-slate-600">This browser doesn&apos;t support push notifications. You still get everything in your notification center.</p>}
        {status === "needs-install" && (
          <div className="space-y-2 text-sm text-slate-700">
            <p>On iPhone and iPad, push works only after you add LankaMarket to your Home Screen:</p>
            <ol className="list-decimal space-y-1 pl-5"><li>Tap the Share button in Safari.</li><li>Choose <strong>Add to Home Screen</strong>.</li><li>Open LankaMarket from your Home Screen and come back to this page.</li></ol>
          </div>
        )}
        {status === "blocked" && <p className="text-sm text-slate-700">Notifications are blocked for this site in your browser. Allow them in the site settings (usually the padlock next to the address), then reload this page.</p>}
        {status === "off" && (
          <>
            <p className="text-sm text-slate-600">Get alerts on this device even when LankaMarket is closed. You can turn this off any time.</p>
            <button onClick={turnOn} disabled={busy} className={primary}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <BellRing className="h-4 w-4" aria-hidden />}Turn on notifications</button>
          </>
        )}
        {status === "on" && (
          <>
            <p className="text-sm font-medium text-[var(--tea-dark)]">Notifications are on for this device.</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={test} disabled={busy} className={secondary}>Send me a test</button>
              <button onClick={turnOff} disabled={busy} className={secondary}>Turn off</button>
            </div>
          </>
        )}
      </section>

      <section className={card} aria-labelledby="cat-h">
        <h2 id="cat-h" className="font-display text-xl font-bold">What should we notify you about?</h2>
        <p className="text-sm text-slate-600">These control push alerts only. Everything always appears in your notification center, and important account notices can&apos;t be switched off.</p>
        <ul className="divide-y divide-[var(--line)]">
          {GROUPS.map((g) => (
            <li key={g.key}>
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <input type="checkbox" checked={prefs[g.key]} onChange={(e) => toggle(g.key, e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--tea)]" />
                <span><span className="block text-sm font-medium">{g.label}</span><span className="block text-sm text-slate-500">{g.hint}</span></span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
