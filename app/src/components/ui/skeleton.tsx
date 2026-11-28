import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  pill = false,
}: {
  className?: string;
  pill?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse bg-surface-raised motion-reduce:animate-none",
        pill ? "rounded-full" : "rounded-[var(--radius-card)]",
        className,
      )}
    />
  );
}

export function SkeletonRow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("flex min-h-14 items-center justify-between gap-4 px-4 py-3", className)}
    >
      <div className="flex flex-1 items-center gap-3">
        <Skeleton className="size-10 shrink-0" pill />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-5 w-14 shrink-0" pill />
    </div>
  );
}
