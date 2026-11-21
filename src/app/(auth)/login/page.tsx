import Link from "next/link";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Log in · LankaMarket" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">Welcome back</h1>
      <p className="mb-6 mt-1.5 text-slate-600">Log in to manage your listings and favorites.</p>
      {error === "link_invalid" && (
        <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-[var(--danger)]">
          That link has expired or was already used. Log in, or request a new reset link.
        </p>
      )}
      <LoginForm next={next ?? "/"} />
      <p className="mt-6 text-center text-sm text-slate-600">
        New here?{" "}
        <Link href="/register" className="font-medium text-[var(--tea)] hover:underline">Create an account</Link>
      </p>
    </>
  );
}
