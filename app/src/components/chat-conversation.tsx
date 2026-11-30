"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import type { ChatActor, ChatMessage } from "@/lib/human-chat";

type Pending = { key: string; body: string; queuedAt: number };
type Snapshot = {
  thread: { name: string; peerReadThrough: number };
  olderThan: number | null;
  messages: ChatMessage[];
};
const MAX_PENDING = 30;
const POLL_MS = 5000;
const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function readQueue(prefix: string): Pending[] {
  const messages: Pending[] = [];
  const expired: string[] = [];
  for (let index = 0; index < localStorage.length; index++) {
    const storageKey = localStorage.key(index);
    if (storageKey?.startsWith(prefix)) {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const entry: Pending = JSON.parse(raw);
      if (Date.now() - entry.queuedAt > 24 * 60 * 60 * 1000) expired.push(storageKey);
      else messages.push(entry);
    }
  }
  for (const key of expired) localStorage.removeItem(key);
  return messages.sort((a, b) => a.queuedAt - b.queuedAt || a.key.localeCompare(b.key));
}

function mergeMessages(previous: ChatMessage[], next: ChatMessage[]) {
  return [...new Map([...previous, ...next].map((message) => [message.sequence, message])).values()]
    .sort((a, b) => a.sequence - b.sequence);
}

export function ChatConversation({ actor, threadId, initial, inbox, foods }: {
  actor: ChatActor;
  threadId: string;
  initial: Snapshot;
  inbox: string;
  foods?: { id: string; name: string }[];
}) {
  const estimateFormId = useId();
  const [input, setInput] = useState("");
  const [history, setHistory] = useState(initial.messages);
  const [olderThan, setOlderThan] = useState(initial.olderThan);
  const [readThrough, setReadThrough] = useState(initial.thread.peerReadThrough);
  const [pending, setPending] = useState<Pending[]>([]);
  const [status, setStatus] = useState("");
  const [closed, setClosed] = useState(false);
  const polling = useRef(false);
  const acknowledged = useRef(0);
  const prefix = `forge-chat:${actor.id}:${threadId}:`;
  const endpoint = `/api/chat/${threadId}?side=${actor.side}`;

  const sync = useCallback(async () => {
    if (polling.current || document.visibilityState === "hidden") return;
    polling.current = true;
    try {
      const drain = async () => {
        const queue = readQueue(prefix);
        setPending(queue);
        if (!navigator.onLine) {
          setStatus("Offline. Messages will retry here.");
          return;
        }
        for (const message of queue) {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind: "send", key: message.key, body: message.body }),
          });
          if (res.status === 401 || res.status === 404) {
            setClosed(true);
            setHistory([]);
            setPending([]);
            setStatus("Conversation unavailable.");
            return;
          }
          if (!res.ok) {
            setStatus(res.status === 429 ? "Sending paused. Retrying shortly." : "Message saved on this device. Retrying.");
            return;
          }
          localStorage.removeItem(prefix + message.key);
        }
        const res = await fetch(endpoint, { cache: "no-store" });
        if (res.status === 401 || res.status === 404) {
          setClosed(true);
          setHistory([]);
          setPending([]);
          setStatus("Conversation unavailable.");
          return;
        }
        if (!res.ok) throw new Error("Chat refresh failed");
        const snapshot: Snapshot = await res.json();
        setPending(readQueue(prefix));
        setHistory((messages) => mergeMessages(messages, snapshot.messages));
        setReadThrough(snapshot.thread.peerReadThrough);
        setStatus("");
        setClosed(false);
        const newest = snapshot.messages.at(-1)?.sequence;
        if (newest && newest > acknowledged.current) {
          const receipt = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind: "read", through: newest }),
          });
          if (receipt.ok) {
            acknowledged.current = newest;
            if (actor.side === "client") window.dispatchEvent(new Event("forge-chat-read"));
          }
        }
      };
      if (navigator.locks) await navigator.locks.request(prefix, drain);
      else await drain();
    } catch {
      setStatus("Connection interrupted. Chat will retry.");
    } finally {
      polling.current = false;
    }
  }, [actor.side, endpoint, prefix]);

  useEffect(() => {
    const timer = window.setInterval(sync, POLL_MS);
    const start = window.setTimeout(sync, 0);
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(timer);
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [sync]);

  function send(event: FormEvent) {
    event.preventDefault();
    const body = input.trim();
    if (!body || closed) return;
    try {
      const queue = readQueue(prefix);
      if (queue.length >= MAX_PENDING) {
        setStatus("Wait for your queued messages to send.");
        return;
      }
      const message = { key: crypto.randomUUID(), body, queuedAt: Date.now() };
      localStorage.setItem(prefix + message.key, JSON.stringify(message));
      setPending([...queue, message]);
      setInput("");
      void sync();
    } catch {
      setStatus("Message could not be saved. Your draft is still here.");
    }
  }

  async function loadOlder() {
    try {
      const response = await fetch(endpoint + "&before=" + olderThan, { cache: "no-store" });
      if (!response.ok) throw new Error("Chat history unavailable");
      const page: Snapshot = await response.json();
      setHistory((messages) => mergeMessages(messages, page.messages));
      setOlderThan(page.olderThan);
    } catch {
      setStatus("Earlier messages could not load.");
    }
  }

  async function sendEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const estimate = { foodId: values.get("food"), grams: Number(values.get("grams")), meal: values.get("meal") };
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "meal", key: crypto.randomUUID(), estimate }),
      });
      if (!response.ok) throw new Error("Estimate send failed");
      form.reset();
      void sync();
    } catch {
      setStatus("Estimate could not be sent. Try again.");
    }
  }

  async function confirmEstimate(sequence: number) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "confirm-meal", sequence }),
      });
      if (!response.ok) throw new Error("Estimate confirmation failed");
      setHistory((current) => current.map((message) => message.sequence === sequence
        ? { ...message, confirmed: true } : message));
      setStatus("Meal logged.");
    } catch {
      setStatus("Meal could not be logged. Try again.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={inbox} className="inline-flex min-h-11 items-center text-accent-text">Inbox</Link>
      <h1 className="break-words text-[length:var(--font-title-size)] font-semibold tracking-tight">{initial.thread.name}</h1>
      <p className="text-fg-secondary">Both participants can read this conversation.</p>
      {olderThan && !closed && <Button variant="secondary" onClick={loadOlder}>Earlier messages</Button>}
      <ol className="flex flex-col gap-3" aria-label="Messages">
        {history.map((message) => (
          <li key={message.sequence} className={message.mine ? "ml-auto max-w-4/5" : "mr-auto max-w-4/5"}>
            <div className={message.mine ? "rounded-[var(--radius-card)] bg-accent-subtle p-3" : "rounded-[var(--radius-card)] bg-surface p-3"}>
              {message.meal ? (
                <div className="space-y-2">
                  <p className="font-semibold">{message.meal.name}</p>
                  <p>{message.meal.grams} g · {message.meal.calories} kcal</p>
                  <p className="text-fg-secondary">{message.meal.protein} g protein · {message.meal.carbs} g carbs · {message.meal.fat} g fat</p>
                  <p className="text-fg-secondary">Approximate coach estimate</p>
                  {message.confirmed ? <p>Logged</p> : actor.side === "client" && (
                    <Button variant="secondary" onClick={() => confirmEstimate(message.sequence)}>Confirm meal</Button>
                  )}
                </div>
              ) : <p className="whitespace-pre-wrap break-words">{message.body}</p>}
              <p className="text-[length:var(--font-caption-size)] text-fg-secondary">
                {clock.format(message.createdAt)}{message.mine && (message.sequence <= readThrough ? " · Read" : " · Sent")}
              </p>
            </div>
          </li>
        ))}
        {pending.map((message) => (
          <li key={message.key} className="ml-auto max-w-4/5 rounded-[var(--radius-card)] bg-accent-subtle p-3">
            <p className="whitespace-pre-wrap break-words">{message.body}</p>
            <p className="text-[length:var(--font-caption-size)] text-fg-secondary">Queued</p>
          </li>
        ))}
      </ol>
      <p role="status" className="text-[length:var(--font-caption-size)] text-fg-secondary">{status}</p>
      {!closed && foods && (
        <details>
          <summary className="min-h-11 cursor-pointer text-accent-text">Meal estimate</summary>
          <form onSubmit={sendEstimate} className="space-y-3">
            <div>
              <label htmlFor={estimateFormId + "-food"} className="block">Food</label>
              <select id={estimateFormId + "-food"} name="food" required className="mt-2 block min-h-12 w-full rounded-[var(--radius-card)] bg-surface-raised px-3">
                <option value="">Select food</option>
                {foods.map((food) => <option key={food.id} value={food.id}>{food.name}</option>)}
              </select>
            </div>
            <Input label="Portion (g)" name="grams" type="number" min={1} max={2000} required />
            <div>
              <label htmlFor={estimateFormId + "-meal"} className="block">Meal</label>
              <select id={estimateFormId + "-meal"} name="meal" required className="mt-2 block min-h-12 w-full rounded-[var(--radius-card)] bg-surface-raised px-3">
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <Button type="submit" variant="secondary">Send estimate</Button>
          </form>
        </details>
      )}
      {!closed && (
        <form onSubmit={send} className={
          actor.side === "client"
            ? "sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 space-y-2 bg-canvas py-2 md:bottom-0"
            : "space-y-2"
        }>
          <Input label="Message" value={input} maxLength={2000} onChange={(event) => setInput(event.target.value)} />
          <Button type="submit" disabled={!input.trim()}>Send</Button>
        </form>
      )}
    </div>
  );
}
