import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Create Account | Blood Donation Platform",
  description:
    "Register as a blood donor to connect with people in need and support life-saving donation requests.",
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center px-4 py-8 sm:px-8">
      <div className="w-full max-w-160">
        <Link
          href="/"
          className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Home
        </Link>
        <RegisterForm />
      </div>
    </main>
  );
}