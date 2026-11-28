"use client";

import { useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { TOKENS } from "@/styles/tokens";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { useFocusTrap } from "./_focus-trap";

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  confirmLabel = "Done",
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  loading = false,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  onConfirm?: () => void;
  loading?: boolean;
  className?: string;
}) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useFocusTrap(open, panelRef, onClose);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !loading) onClose();
          }}
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0 : 0.18 }}
            className="fixed inset-0 bg-canvas/75 backdrop-blur-sm"
            aria-hidden="true"
            onClick={() => {
              if (!loading) onClose();
            }}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role={tone === "danger" ? "alertdialog" : "dialog"}
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={prefersReduced ? { duration: 0 } : TOKENS.motion.springs.snappy}
            className={cn(
              "relative z-10 flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[var(--radius-sheet)] bg-surface p-6 shadow-[var(--shadow-floating)]",
              className,
            )}
          >
            <h2
              id={titleId}
              className="shrink-0 text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descId}
                className="mt-2 shrink-0 text-[length:var(--font-body-size)] leading-[var(--font-body-leading)] text-fg-secondary"
              >
                {description}
              </p>
            )}
            {children && (
              <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {children}
              </div>
            )}
            <div className="mt-6 flex shrink-0 flex-wrap justify-end gap-3">
              <Button variant="secondary" disabled={loading} onClick={onClose}>
                {cancelLabel}
              </Button>
              {onConfirm && (
                <Button variant={tone === "danger" ? "danger" : "primary"} loading={loading} onClick={onConfirm}>
                  {confirmLabel}
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
