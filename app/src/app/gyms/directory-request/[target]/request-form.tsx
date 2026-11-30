"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import { requestDirectoryReview } from "./actions";

export function RequestForm({ target }: { target: string }) {
  const [state, action, pending] = useActionState<import("./actions").DirectoryRequestResult, FormData>(
    requestDirectoryReview.bind(null, target),
    { status: "idle", message: "" },
  );

  if (state.status === "sent") return (
    <div className="space-y-2">
      <p role="status">{state.message}</p>
      <Link href="/gyms" className="inline-flex min-h-11 items-center text-accent-text">Find gyms</Link>
    </div>
  );
  return (
    <form action={action} className="space-y-4">
      {target === "suggest" && <Input name="subject" label="Gym name" maxLength={120} required />}
      <div className="space-y-2">
        <label htmlFor="directory-details" className="block font-medium">{target === "suggest" ? "Address and details" : "Business contact and role"}</label>
        <textarea id="directory-details" name="details" required minLength={8} maxLength={1500} rows={5}
          className="block w-full rounded-[var(--radius-card)] bg-surface px-4 py-3 text-fg" />
      </div>
      {state.status === "error" && <p role="alert" className="text-fg">{state.message}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Sending" : "Send request"}</Button>
    </form>
  );
}
