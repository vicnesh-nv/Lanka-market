import Link from "next/link";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Create account · LankaMarket" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="font-display text-3xl font-bold text-[var(--ink)]">Create your account</h1>
      <p className="mb-6 mt-1.5 text-slate-600">One account lets you both buy and sell.</p>
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-[var(--tea)] hover:underline">Log in</Link>
      </p>
    </>
  );
}
