import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BusinessLoginForm } from "@/components/business-login-form";

export const metadata: Metadata = {
  title: "Business sign in · FORGE",
  description: "For trainers, nutritionists, staff, and gym owners.",
};

export default function BusinessLoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-5 py-8 text-fg">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-fg-secondary hover:text-fg"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>FORGE</span>
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center text-[15px] text-fg-secondary hover:text-fg"
        >
          Client sign in
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="space-y-6 rounded-2xl bg-surface p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-accent-fill text-accent-on-fill">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-[24px] leading-[30px] font-semibold text-fg">
                Business sign in
              </h1>
              <p className="text-[13px] leading-[18px] text-fg-secondary">
                For trainers, nutritionists, staff, and owners.
              </p>
            </div>
          </div>

          <BusinessLoginForm />
        </div>
      </main>
    </div>
  );
}
