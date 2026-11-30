"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";

export function AuthenticatorSetup({ enabled }: { enabled: boolean }) {
  const [password, setPassword] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [verified, setVerified] = useState(enabled);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/two-factor/" + (secret ? "verify-totp" : "enable"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(secret ? { code } : { password }),
      });
      if (!response.ok) {
        setError(secret ? "Check your authenticator code." : "Check your password.");
        return;
      }
      if (secret) {
        setVerified(true);
        setSecret("");
        setCode("");
      } else {
        const setup: { totpURI: string } = await response.json();
        const key = new URL(setup.totpURI).searchParams.get("secret");
        if (!key) throw new Error("Missing authenticator key");
        setSecret(key);
        setPassword("");
      }
    } catch {
      setError("Setup was interrupted. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg space-y-5">
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Authenticator</h1>
      {verified ? <p role="status">Authenticator enabled.</p> : (
        <form onSubmit={submit} className="space-y-4">
          {secret ? (
            <>
              <p>Enter this key in your authenticator app.</p>
              <code className="block break-all select-all">{secret}</code>
              <Input label="Authenticator code" inputMode="numeric" autoComplete="one-time-code"
                value={code} onChange={(event) => setCode(event.target.value)} pattern="[0-9]{6}" maxLength={6} required />
            </>
          ) : (
            <Input label="Current password" type="password" autoComplete="current-password"
              value={password} onChange={(event) => setPassword(event.target.value)} required />
          )}
          {error && <p role="alert" className="text-danger">{error}</p>}
          <Button type="submit" loading={pending}>{secret ? "Verify" : "Set up"}</Button>
        </form>
      )}
    </section>
  );
}
