"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button, Input, SegmentedControl } from "@/components/ui";

type PortalRole = "TRAINER" | "NUTRITIONIST" | "STAFF" | "OWNER" | "ADMIN";

export function BusinessLoginForm() {
  const router = useRouter();
  const [role, setRole] = useState<PortalRole>("TRAINER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const mfaRequired = role === "OWNER" || role === "ADMIN";

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.includes("@")) {
      setError("Enter a valid work email.");
      return;
    }
    if (password.length < 6) {
      setError("Enter your password.");
      return;
    }
    if (mfaRequired && !/^\d{6}$/.test(totpCode.trim())) {
      setError("Enter 6-digit authenticator code.");
      return;
    }
    setError(null);
    start(async () => {
      try {
        const res = await fetch("/api/business/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, role, totpCode: totpCode.trim() }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setError(data.error ?? "Sign in failed.");
          return;
        }
        router.push("/business");
        router.refresh();
      } catch {
        setError("Network error.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <SegmentedControl
        label="Portal role"
        value={role}
        onChange={(v) => {
          setRole(v as PortalRole);
          setError(null);
        }}
        options={[
          { value: "TRAINER", label: "Trainer" },
          { value: "OWNER", label: "Owner" },
          { value: "STAFF", label: "Staff" },
        ]}
      />

      <Input
        label="Email"
        type="email"
        name="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="coach@gym.in"
        autoComplete="email"
      />

      <Input
        label="Password"
        type="password"
        name="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        autoComplete="current-password"
      />

      {mfaRequired && (
        <Input
          label="Authenticator code"
          type="text"
          inputMode="numeric"
          maxLength={6}
          name="totpCode"
          value={totpCode}
          onChange={(e) => setTotpCode(e.target.value)}
          placeholder="6-digit TOTP"
          autoComplete="one-time-code"
        />
      )}

      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}

      <Button type="submit" variant="primary" className="w-full" disabled={pending}>
        <span>{pending ? "Signing in" : "Sign in"}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
