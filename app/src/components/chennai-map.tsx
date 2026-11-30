"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { useRouter } from "next/navigation";
import { MapAttribution } from "@/components/map-attribution";
import { chennaiCenter, type Coordinates } from "@/lib/directory-data";
import "leaflet/dist/leaflet.css";

export type GymPin = Coordinates & { name: string; href?: string; label?: string };

export function ChennaiMap({ pins, center = chennaiCenter, detail = false }: {
  pins: GymPin[];
  center?: Coordinates;
  detail?: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "offline">("loading");
  const router = useRouter();

  useEffect(() => {
    if (!element.current) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    const container = element.current;
    void import("leaflet").then((leaflet) => {
      if (disposed) return;
      map = leaflet.map(container, {
        attributionControl: false, scrollWheelZoom: false, zoomControl: false,
      }).setView([center.lat, center.lng], detail ? 15 : 11);
      const tiles = leaflet.tileLayer(
        process.env.NEXT_PUBLIC_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        { maxZoom: 19, keepBuffer: 1 },
      );
      tiles.on("tileerror", (event) => {
        const tile = event.tile as HTMLImageElement;
        tile.style.visibility = "hidden";
        setStatus("offline");
      });
      tiles.addTo(map);
      const groups = new Map<string, GymPin[]>();
      for (const pin of pins) {
        const key = `${pin.lat},${pin.lng}`;
        const group = groups.get(key) ?? [];
        group.push(pin);
        groups.set(key, group);
      }
      for (const group of groups.values()) {
        const pin = group[0];
        const label = group.length > 1 ? `${group.length} gyms at this location` : [pin.name, pin.label].filter(Boolean).join(" · ");
        const marker = leaflet.marker([pin.lat, pin.lng], {
          icon: leaflet.divIcon({
            className: "forge-gym-pin", iconSize: [44, 44], iconAnchor: [22, 22],
            html: group.length > 1 ? `<span aria-hidden="true">${group.length}</span>` : "",
          }),
          title: label,
          keyboard: Boolean(pin.href),
          interactive: Boolean(pin.href),
          bubblingMouseEvents: false,
        }).addTo(map);
        const icon = marker.getElement();
        icon?.setAttribute("role", pin.href ? "button" : "img");
        icon?.setAttribute("aria-label", label);
        if (group.length > 1) {
          const items = document.createElement("div");
          items.className = "forge-map-list";
          for (const result of group) {
            if (!result.href) continue;
            const anchor = document.createElement("a");
            anchor.href = result.href;
            anchor.textContent = [result.name, result.label].filter(Boolean).join(" · ");
            items.append(anchor);
          }
          marker.bindPopup(items);
        } else if (pin.href) {
          const href = pin.href;
          marker.on("click", () => router.push(href));
        }
      }
      setStatus("ready");
      function zoom(event: Event) {
        const { detail: amount } = event as CustomEvent<number>;
        map?.setZoom(map.getZoom() + amount, { animate: false });
      }
      container.addEventListener("forge-map-zoom", zoom);
      map.once("unload", () => container.removeEventListener("forge-map-zoom", zoom));
    }).catch(() => {
      if (!disposed) setStatus("offline");
    });
    return () => {
      disposed = true;
      map?.remove();
    };
  }, [center.lat, center.lng, detail, pins, router]);

  function zoom(amount: number) {
    element.current?.dispatchEvent(new CustomEvent("forge-map-zoom", { detail: amount }));
  }

  return (
    <section aria-label="Gym map" className="overflow-hidden rounded-[var(--radius-card)] bg-surface">
      <div className="relative isolate">
        <div ref={element} role="region" aria-label="Map of gym locations" className="forge-map-surface" />
        <div className="absolute right-3 top-3 z-[500] flex flex-col gap-1">
          <button type="button" aria-label="Zoom in" onClick={() => zoom(1)} className="grid min-h-11 min-w-11 place-items-center rounded-[var(--radius-card)] bg-canvas text-fg">+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoom(-1)} className="grid min-h-11 min-w-11 place-items-center rounded-[var(--radius-card)] bg-canvas text-fg">−</button>
        </div>
      </div>
      <div role="status" className="sr-only">{status === "loading" ? "Loading map" : status === "offline" ? "Map tiles unavailable. Gym links remain available." : "Map ready"}</div>
      {status === "offline" && <p className="px-4 pt-2 text-fg-secondary">Map tiles unavailable. Gym links remain available.</p>}
      <MapAttribution />
    </section>
  );
}
