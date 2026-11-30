"use server";

import { randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { findDirectoryListing } from "@/lib/gym-directory";

const fields = z.object({ subject: z.string().trim().min(2).max(120), details: z.string().trim().min(8).max(1500) });
export type DirectoryRequestResult = { status: "idle" | "error" | "sent"; message: string };

export async function requestDirectoryReview(target: string, _: DirectoryRequestResult, form: FormData): Promise<DirectoryRequestResult> {
  const user = await getCurrentUser();
  if (!user || user.isDemo) return { status: "error", message: "Sign in with a permanent account to continue." };
  const listing = target === "suggest" ? null : await findDirectoryListing(target);
  if (target !== "suggest" && (!listing || listing.record.status !== "directory" || listing.record.listingType === "equipment_store")) {
    return { status: "error", message: "This listing cannot be claimed." };
  }
  const input = fields.safeParse({ subject: listing?.record.name ?? form.get("subject"), details: form.get("details") });
  if (!input.success) return { status: "error", message: "Enter the gym name and at least eight characters of detail." };

  const now = Date.now();
  const recent = await db.select({ id: schema.directoryRequests.id }).from(schema.directoryRequests)
    .where(and(eq(schema.directoryRequests.submittedBy, user.id), gt(schema.directoryRequests.createdAt, now - 3600000)))
    .limit(5);
  if (recent.length >= 5) return { status: "error", message: "Try again in an hour." };

  await db.insert(schema.directoryRequests).values({
    id: randomUUID(), kind: listing ? "claim" : "suggestion", listingId: listing?.id,
    submittedBy: user.id, subject: input.data.subject, details: input.data.details, createdAt: now,
  }).onConflictDoNothing();

  return { status: "sent", message: "Request pending review." };
}
