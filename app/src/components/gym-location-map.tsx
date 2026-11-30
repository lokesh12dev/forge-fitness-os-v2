"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function GymLocationMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  const [open, setOpen] = useState(false);
  const url = new URL("https://www.openstreetmap.org/export/embed.html");
  url.searchParams.set("bbox", [
    Math.max(-180, longitude - 0.007), latitude - 0.005,
    Math.min(180, longitude + 0.007), latitude + 0.005,
  ].join(","));
  url.searchParams.set("marker", `${latitude},${longitude}`);
  url.searchParams.set("layer", "mapnik");
  return (
    <div className="space-y-2">
      <Button type="button" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide map" : "Show map"}
      </Button>
      {open && <iframe title="Gym location on OpenStreetMap" src={url.href} loading="lazy"
        className="block aspect-video w-full rounded-[var(--radius-card)]" />}
    </div>
  );
}
