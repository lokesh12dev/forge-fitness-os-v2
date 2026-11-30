"use client";

import dynamic from "next/dynamic";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Component, useCallback, useState, type ReactNode } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import type { DemoGymId } from "./layouts";
import manifest from "@/lib/demo-gallery.json";

const InteractiveTour = dynamic(() => import("./interactive-tour"), {
  ssr: false,
  loading: () => <div aria-label="Loading 3D" className="aspect-[3/2] rounded-[var(--radius-card)] bg-surface-raised" />,
});
const angles = ["Gym layout", "Free weights", "Cardio floor", "Functional turf", "Reception"];
const tabs = ["Photos", "3D"] as const;

class TourBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function supports3D() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

export function DemoGymGallery({ id }: { id: DemoGymId }) {
  const [mode, setMode] = useState<typeof tabs[number]>("Photos");
  const [index, setIndex] = useState(0);
  const [fallback, setFallback] = useState(false);
  const unavailable = useCallback(() => setFallback(true), []);
  const path = `/demo-galleries/${id}/${index + 1}`;

  return (
    <section aria-label="Gym gallery" className="space-y-3">
      <div role="group" aria-label="Gallery view" className="flex gap-4">
        {tabs.map((tab) => <button key={tab} type="button" aria-pressed={tab === mode} onClick={() => {
          if (tab === "3D" && !supports3D()) setFallback(true);
          setMode(tab);
        }} className="min-h-11 text-accent-text aria-pressed:font-semibold">{tab}</button>)}
      </div>
      {mode === "3D" && !fallback ? (
        <TourBoundary onUnavailable={unavailable}><InteractiveTour id={id} onUnavailable={unavailable} /></TourBoundary>
      ) : (
        <figure className="space-y-2">
          {mode === "3D" && <p role="status" className="text-fg-secondary">3D unavailable. Showing the rendered layout.</p>}
          <div className="overflow-hidden rounded-[var(--radius-card)]">
            <SafeImage key={index} small={`${path}-360.webp`} large={`${path}-900.webp`}
              blur={manifest[id][index]} alt={`Illustrative layout · ${angles[index]}`}
              sizes="(max-width: 720px) calc(100vw - 40px), 680px" priority={index === 0} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <figcaption className="text-[length:var(--font-caption-size)] text-fg-secondary">
              {angles[index]} · {index + 1} / {angles.length}
            </figcaption>
            <div className="flex">
              <button type="button" aria-label="Previous photo" className="grid min-h-11 min-w-11 place-items-center text-accent-text"
                onClick={() => setIndex((current) => (current + angles.length - 1) % angles.length)}>
                <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next photo" className="grid min-h-11 min-w-11 place-items-center text-accent-text"
                onClick={() => setIndex((current) => (current + 1) % angles.length)}>
                <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
        </figure>
      )}
      <p className="text-[length:var(--font-caption-size)] text-fg-secondary">Illustrative layout</p>
    </section>
  );
}
