"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { signInWithPasswordAction, signUpWithPasswordAction } from "@/app/actions";
import { Button, Input, SegmentedControl } from "@/components/ui";

export function LoginForm({ initialError, destination }: { initialError?: string; destination: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [mfa, setMfa] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    initialError === "credentials"
      ? "Invalid email or password."
      : initialError === "email"
        ? "Enter a valid email address."
        : initialError === "password"
          ? "Enter your password (at least 6 characters)."
          : null,
  );
  const [pending, start] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mfa) {
      setError(null);
      start(async () => {
        try {
          const response = await fetch("/api/auth/two-factor/verify-totp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code }),
          });
          if (!response.ok) {
            setError("Check your authenticator code.");
            return;
          }
          router.replace(destination);
          router.refresh();
        } catch {
          setError("Connection interrupted. Try again.");
        }
      });
      return;
    }
    if (mode === "signup" && name.trim().length < 2) {
      setError("Enter your name (at least 2 characters).");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setError(null);
    start(async () => {
      const res =
        mode === "signup"
          ? await signUpWithPasswordAction({ name, email, password })
          : await signInWithPasswordAction({ email, password });
      if (!res.ok) {
        setError(res.error ?? "Authentication failed.");
        return;
      }
      if ("mfaRequired" in res && res.mfaRequired) {
        setMfa(true);
        return;
      }
      router.push(destination);
      router.refresh();
    });
  }

  if (mfa) return (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Authenticator code" autoComplete="one-time-code" inputMode="numeric"
        value={code} onChange={(event) => setCode(event.target.value)} maxLength={6} required />
      {error && <p role="alert" className="text-danger">{error}</p>}
      <Button type="submit" loading={pending}>Verify</Button>
    </form>
  );

  return (
    <div className="space-y-5">
      <SegmentedControl
        label="Authentication mode"
        value={mode}
        onChange={(next) => {
          setMode(next as "signin" | "signup");
          setError(null);
        }}
        options={[
          { value: "signin", label: "Sign In" },
          { value: "signup", label: "Create Account" },
        ]}
      />

      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && (
          <Input
            label="Name"
            type="text"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoComplete="name"
            required
          />
        )}

        <Input
          label="Email"
          type="email"
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={6}
        />

        {error && (
          <p
            role="alert"
            className="rounded-[var(--radius-card)] bg-danger-subtle px-4 py-3 text-[length:var(--font-caption-size)] font-medium text-danger"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={pending}
        >
          {mode === "signup" ? "Create Account" : "Sign In"}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-divider" />
        <span className="text-[length:var(--font-caption-size)] text-fg-secondary">
          or
        </span>
        <div className="h-px flex-1 bg-divider" />
      </div>

      <a
        href="/api/demo-login"
        className="flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-card)] bg-surface-raised px-4 py-3 text-left transition-colors hover:opacity-90"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent-text">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[length:var(--font-body-size)] font-medium text-fg">
            Try Guest Demo
          </span>
          <span className="block text-[length:var(--font-caption-size)] text-fg-secondary">
            Isolated 24-hour workspace
          </span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-fg-tertiary" aria-hidden="true" />
      </a>
    </div>
  );
}
