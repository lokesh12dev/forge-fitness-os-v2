"use client";

import Image from "next/image";
import { useState } from "react";

export function SafeImage({ small, large, blur, alt, sizes, priority = false }: {
  small: string;
  large: string;
  blur: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [fallback, setFallback] = useState(false);
  return (
    <picture className="relative block aspect-[3/2] overflow-hidden bg-surface" style={!loaded ? {
      backgroundImage: `url("${blur}")`, backgroundPosition: "center", backgroundSize: "cover",
    } : undefined}>
      {!fallback && <source srcSet={`${small} 360w, ${large} 900w`} sizes={sizes} type="image/webp" />}
      <Image
        src={fallback ? small : large}
        alt={alt}
        fill
        unoptimized
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        className="object-cover"
        onLoad={() => setLoaded(true)}
        onError={() => setFallback(true)}
      />
    </picture>
  );
}
