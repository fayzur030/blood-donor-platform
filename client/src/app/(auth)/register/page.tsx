import type { Metadata } from "next";

import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Create Account | Blood Donation Platform",
  description:
    "Register as a blood donor to connect with people in need and support life-saving donation requests.",
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10 sm:py-14">
      <div className="w-full max-w-160">
        <RegisterForm />
      </div>
    </main>
  );
}
