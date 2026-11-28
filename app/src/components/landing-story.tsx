"use client";

import { useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TOKENS } from "@/styles/tokens";

export interface StoryBeat {
  id: string;
  title: string;
  line: string;
  imageSrc: string;
  imageAlt: string;
  width: number;
  height: number;
}

export function LandingHeroVideo() {
  const prefersReduced = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  if (prefersReduced) {
    return (
      <div className="mx-auto mt-10 w-full max-w-4xl overflow-hidden rounded-[var(--radius-sheet)] bg-surface shadow-floating">
        <img
          src="/landing/hero-poster.webp"
          alt="FORGE Today dashboard preview"
          width={1200}
          height={750}
          className="h-auto w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto mt-10 w-full max-w-4xl overflow-hidden rounded-[var(--radius-sheet)] bg-surface shadow-floating">
      <video
        ref={videoRef}
        src="/landing/hero-loop.mp4"
        poster="/landing/hero-poster.webp"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-label="FORGE app walkthrough preview"
        className="h-auto w-full object-cover"
      />
    </div>
  );
}

export function LandingStoryBeats({ beats }: { beats: StoryBeat[] }) {
  const prefersReduced = useReducedMotion();

  return (
    <section aria-label="Product highlights" className="mx-auto max-w-5xl space-y-24 px-5 py-20 sm:px-8 sm:py-28">
      {beats.map((beat, idx) => {
        const reversed = idx % 2 === 1;
        return (
          <motion.article
            key={beat.id}
            initial={prefersReduced ? false : { opacity: 0, y: 24 }}
            whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={TOKENS.motion.springs.gentle}
            className="grid items-center gap-10 md:grid-cols-2 md:gap-14"
          >
            <div className={reversed ? "md:order-2" : undefined}>
              <h2 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
                {beat.title}
              </h2>
              <p className="mt-4 max-w-md text-[length:var(--font-body-size)] leading-[var(--font-body-leading)] text-fg-secondary">
                {beat.line}
              </p>
            </div>

            <div className={reversed ? "md:order-1" : undefined}>
              <div className="overflow-hidden rounded-[var(--radius-sheet)] bg-surface p-3 shadow-floating">
                <img
                  src={beat.imageSrc}
                  alt={beat.imageAlt}
                  width={beat.width}
                  height={beat.height}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto max-h-[520px] w-auto rounded-[var(--radius-card)] object-contain"
                />
              </div>
            </div>
          </motion.article>
        );
      })}
    </section>
  );
}
