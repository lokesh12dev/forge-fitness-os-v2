"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LocateFixed } from "lucide-react";

export function NearMeButton({ query }: { query: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  function locate() {
    const params = new URLSearchParams(query);
    params.delete("page");
    params.delete("lat");
    params.delete("lng");
    function fallbackToChennai() {
      params.set("near", "chennai");
      setLoading(false);
      router.push("/gyms?" + params.toString());
    }
    if (!navigator.geolocation) return fallbackToChennai();
    setLoading(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      params.set("near", "me");
      params.set("lat", coords.latitude.toFixed(3));
      params.set("lng", coords.longitude.toFixed(3));
      setLoading(false);
      router.push("/gyms?" + params.toString());
    }, fallbackToChennai, { timeout: 5000, maximumAge: 60_000 });
  }
  return (
    <button type="button" onClick={locate} disabled={loading} className="inline-flex min-h-11 items-center gap-2 text-accent-text">
      <LocateFixed className="size-5" strokeWidth={1.75} aria-hidden="true" /> {loading ? "Locating" : "Near me"}
    </button>
  );
}
