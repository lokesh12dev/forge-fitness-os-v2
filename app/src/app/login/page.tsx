import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export const metadata = {
  title: "Sign in · FORGE",
  description: "Sign in to FORGE.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const destination = next && /^(?:\/app(?:\/[a-z0-9-]+)*|\/gyms\/[a-z0-9-]+\/[a-z0-9-]+)$/.test(next) ? next : "/app";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-fg px-5 py-8">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-[length:var(--font-body-size)] font-medium text-fg-secondary hover:text-fg"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          FORGE
        </Link>
        <Link href="/business/login" className="inline-flex min-h-11 items-center text-accent-text">
          Business sign in
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="rounded-[var(--radius-sheet)] bg-surface p-6 sm:p-8 shadow-floating">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-accent-fill text-[17px] font-bold text-accent-on-fill">
              F
            </span>
            <div>
              <h1 className="text-[length:var(--font-heading-size)] font-bold tracking-[var(--font-heading-tracking)] text-fg">
                Sign in
              </h1>
              <p className="text-[length:var(--font-caption-size)] text-fg-secondary">
                Workouts, form check, and IFCT nutrition.
              </p>
            </div>
          </div>

          {process.env.FORGE_ISOLATED_PREVIEW === "1" && (
            <p className="mb-4 text-[length:var(--font-caption-size)] text-fg-secondary">
              Preview data is temporary. Use test details.
            </p>
          )}
          <LoginForm initialError={error} destination={destination} />
        </div>
      </main>
    </div>
  );
}
