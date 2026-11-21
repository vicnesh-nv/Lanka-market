import Link from "next/link";
import { ForgotForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Reset password · LankaMarket" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">Reset your password</h1>
      <p className="mb-6 mt-1.5 text-slate-600">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      <ForgotForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-[var(--tea)] hover:underline">Back to log in</Link>
      </p>
    </>
  );
}
