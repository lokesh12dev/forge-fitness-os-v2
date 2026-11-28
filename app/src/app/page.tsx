import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ButtonLink } from "@/components/ui";
import {
  LandingHeroVideo,
  LandingStoryBeats,
  type StoryBeat,
} from "@/components/landing-story";

const CRM_BASE_URL = (process.env.NEXT_PUBLIC_CRM_URL || "/crm").replace(/\/$/, "");

const STORY_BEATS: StoryBeat[] = [
  {
    id: "log-fast",
    title: "Log fast.",
    line: "One exercise at a time. Huge weight and reps. Tap Done with one thumb in two seconds, even offline.",
    imageSrc: "/landing/log-fast.webp",
    imageAlt: "FORGE one-thumb workout logging screen",
    width: 780,
    height: 1688,
  },
  {
    id: "see-form",
    title: "See your form.",
    line: "Private on-device camera form check. Live skeleton tracking and a single score — your video never leaves your phone.",
    imageSrc: "/landing/see-form.webp",
    imageAlt: "FORGE private on-device camera form check studio",
    width: 1200,
    height: 750,
  },
  {
    id: "eat-indian",
    title: "Eat Indian food right.",
    line: "Built on native IFCT Indian nutrition data alongside global foods. Track roti, dal, paneer, idli, and protein gaps without guessing.",
    imageSrc: "/landing/eat-indian.webp",
    imageAlt: "FORGE IFCT Indian nutrition and macro tracking screen",
    width: 780,
    height: 1688,
  },
];

export default async function LandingPage() {
  let signedIn = false;
  try {
    const user = await getCurrentUser();
    signedIn = Boolean(user);
  } catch {
    signedIn = false;
  }

  const ctaHref = signedIn ? "/app" : "/login";

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent-fill focus:px-4 focus:py-2 focus:text-accent-on-fill"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 text-fg">
            <span className="grid size-8 place-items-center rounded-full bg-accent-fill text-[15px] font-bold text-accent-on-fill">
              F
            </span>
            <span className="text-[17px] font-semibold tracking-tight">
              FORGE
            </span>
          </Link>

          <ButtonLink href={ctaHref} variant="ghost" size="md">
            {signedIn ? "Open" : "Sign in"}
          </ButtonLink>
        </div>
      </header>

      <main id="main">
        <section className="mx-auto max-w-5xl px-5 pt-14 pb-8 text-center sm:px-8 sm:pt-20">
          <h1 className="mx-auto max-w-2xl text-[length:var(--font-display-size)] font-bold leading-[var(--font-display-leading)] tracking-[var(--font-display-tracking)] text-fg">
            Train smarter.
            <br />
            Fuel right.
          </h1>

          <div className="mt-8 flex justify-center">
            <ButtonLink href={signedIn ? "/app" : "/api/demo-login"} variant="primary" size="lg">
              <span>{signedIn ? "Continue" : "Try the demo"}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </ButtonLink>
          </div>

          <LandingHeroVideo />
        </section>

        <LandingStoryBeats beats={STORY_BEATS} />
      </main>

      <footer className="border-t border-divider">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[length:var(--font-caption-size)] text-fg-secondary sm:px-8">
          <span>FORGE</span>
          <div className="flex items-center gap-6">
            <a href={CRM_BASE_URL} className="inline-flex min-h-11 items-center hover:text-fg">
              Gym &amp; Trainer CRM
            </a>
            <Link href="/login" className="inline-flex min-h-11 items-center hover:text-fg">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
