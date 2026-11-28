"use client";

import { useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";
import { useFocusTrap } from "./_focus-trap";
import { IconButton } from "./icon-button";

export function Sheet({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useFocusTrap(open, panelRef, onClose);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.2 }}
            className="fixed inset-0 bg-canvas/70 backdrop-blur-sm"
            aria-hidden="true"
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={prefersReduced ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 28 }}
            transition={prefersReduced ? { duration: 0 } : TOKENS.motion.springs.gentle}
            className={cn(
              "relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[var(--radius-sheet)] bg-surface p-6 shadow-[var(--shadow-floating)] sm:max-h-[calc(100dvh-3rem)] sm:rounded-[var(--radius-sheet)]",
              className,
            )}
          >
            <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
              <h2
                id={titleId}
                className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg"
              >
                {title}
              </h2>
              <IconButton aria-label={`Close ${title}`} variant="surface" onClick={onClose}>
                <X className="size-4" aria-hidden="true" />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 -mr-1">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
