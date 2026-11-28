"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, RotateCcw } from "lucide-react";
import { Dialog, IconButton, Input, Button, Toast } from "@/components/ui";
import { clearCoachMessages, sendCoachMessage } from "@/app/actions";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  id: string;
  role: string;
  content: string;
  createdAt: number;
};

const QUICK_PROMPTS = [
  "What should I train today?",
  "How much protein is left?",
  "Should I deload this week?",
];

export function CoachChat({
  initialMessages,
  firstName,
}: {
  initialMessages: ChatMessage[];
  firstName: string;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const [clearOpen, setClearOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setInput("");
    const tempUser: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, tempUser]);

    const fd = new FormData();
    fd.set("content", trimmed);
    startTransition(async () => {
      await sendCoachMessage(fd);
      router.refresh();
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    sendPrompt(input);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-2xl flex-col justify-between pt-2">
      <header className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
          Coach
        </h1>
        {messages.length > 0 && (
          <IconButton
            aria-label="Clear chat"
            variant="surface"
            onClick={() => setClearOpen(true)}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </IconButton>
        )}
      </header>

      <div className="flex-1 space-y-4 pb-6">
        {messages.length === 0 ? (
          <div className="rounded-[var(--radius-card)] bg-surface p-6 space-y-4">
            <p className="text-[length:var(--font-body-size)] text-fg">
              Hi {firstName}. Ask about today&apos;s workout, recovery, or Indian meals.
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <Button key={q} variant="secondary" onClick={() => sendPrompt(q)}>
                  {q}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div key={msg.id} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-[var(--radius-card)] px-4 py-3 text-[length:var(--font-body-size)] leading-[var(--font-body-leading)]",
                    isUser ? "bg-accent-fill text-accent-on-fill" : "bg-surface text-fg",
                  )}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={onSubmit} className="sticky bottom-20 flex items-center gap-2 bg-canvas py-3 md:bottom-0">
        <div className="flex-1">
          <Input
            placeholder="Ask Coach"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={pending}
          />
        </div>
        <IconButton
          type="submit"
          aria-label="Send message"
          variant="accent"
          disabled={pending || !input.trim()}
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </IconButton>
      </form>

      <Dialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Clear conversation?"
        confirmLabel="Clear"
        cancelLabel="Cancel"
        tone="danger"
        loading={pending}
        onConfirm={() => {
          startTransition(async () => {
            await clearCoachMessages();
            setMessages([]);
            setClearOpen(false);
            setToast("Cleared");
            router.refresh();
          });
        }}
      />

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
