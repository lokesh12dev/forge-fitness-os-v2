import { SafeImage } from "@/components/ui/safe-image";
import { directoryTypes, type DirectoryRecord } from "@/lib/directory-data";
import artwork from "@/lib/directory-art.json";

export function DirectoryIllustration({ type, thumbnail = false }: {
  type: DirectoryRecord["listingType"];
  thumbnail?: boolean;
}) {
  const path = `/directory-art/${type}`;
  return (
    <SafeImage
      small={`${path}-360.webp`}
      large={`${path}-900.webp`}
      blur={artwork[type]}
      sizes={thumbnail ? "112px" : "(max-width: 720px) calc(100vw - 40px), 680px"}
      alt={`${directoryTypes[type]} illustration`}
      priority={!thumbnail}
    />
  );
}
