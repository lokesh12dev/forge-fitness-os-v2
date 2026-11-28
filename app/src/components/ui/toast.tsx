"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";
import { IconButton } from "./icon-button";

export type ToastTone = "neutral" | "success" | "danger";

export function ToastBanner({
  message,
  tone = "neutral",
  onDismiss,
  className,
}: {
  message: string;
  tone?: ToastTone;
  onDismiss?: () => void;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex min-h-11 max-w-md items-center gap-3 rounded-full bg-surface px-4 py-2 text-[length:var(--font-caption-size)] font-semibold text-fg shadow-[var(--shadow-floating)]",
        className,
      )}
    >
      {tone === "success" && <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />}
      {tone === "danger" && <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden="true" />}
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <IconButton aria-label="Dismiss notification" variant="ghost" onClick={onDismiss}>
          <X className="size-4" aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

export function Toast({
  message,
  tone = "neutral",
  onDismiss,
}: {
  message: string | null;
  tone?: ToastTone;
  onDismiss?: () => void;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
          transition={prefersReduced ? { duration: 0 } : TOKENS.motion.springs.snappy}
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6"
        >
          <ToastBanner message={message} tone={tone} onDismiss={onDismiss} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
