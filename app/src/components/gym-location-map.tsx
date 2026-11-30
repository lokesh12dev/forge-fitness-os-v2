"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { ChennaiMap } from "@/components/chennai-map";

export function GymLocationMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  const [open, setOpen] = useState(false);
  const center = useMemo(() => ({ lat: latitude, lng: longitude }), [latitude, longitude]);
  const pins = useMemo(() => [{ ...center, name: "Gym location" }], [center]);
  return (
    <div className="space-y-2">
      <Button type="button" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide map" : "Show map"}
      </Button>
      {open && <ChennaiMap center={center} pins={pins} detail />}
    </div>
  );
}
