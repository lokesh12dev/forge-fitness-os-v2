"use server";

import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireBusinessActor } from "@/lib/business-auth";

const slug = z.string().trim().toLowerCase().min(2).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const price = z.string().trim().regex(/^\d{1,6}(?:\.\d{1,2})?$/).transform((value) => Math.round(Number(value) * 100));
const listingInput = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  city: slug, slug, price,
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(240),
  description: z.string().trim().min(10).max(1500),
  ambience: z.string().trim().min(3).max(240),
  staff: z.string().trim().min(3).max(1000),
  whatsapp: z.string().trim().regex(/^(?:[1-9][0-9]{7,14})?$/),
});

async function authorized(role: "ADMIN" | "OWNER") {
  const actor = await requireBusinessActor();
  if (actor.role !== role) redirect("/business/inbox");
  return actor;
}

export async function saveGymListing(form: FormData) {
  const actor = await authorized("OWNER");
  const parsed = listingInput.safeParse(Object.fromEntries(
    Object.keys(listingInput.shape).map((name) => [name, form.get(name)]),
  ));
  if (!parsed.success) redirect("/business/gym?result=invalid");
  const { id, price, ...listing } = parsed.data;

  const values = {
    ...listing, pricePaise: price, ownerId: actor.id, whatsapp: listing.whatsapp || null,
    updatedAt: Date.now(), verifiedAt: null,
  };
  const result = id
    ? await db.run(sql`UPDATE gym_listings SET name = ${values.name}, address = ${values.address},
        description = ${values.description}, ambience = ${values.ambience}, staff = ${values.staff},
        whatsapp = ${values.whatsapp}, price_paise = ${price}, updated_at = ${values.updatedAt}, verified_at = NULL
      WHERE id = ${id} AND owner_id = ${actor.id}`)
    : await db.insert(schema.gymListings).values({ ...values, id: randomUUID() }).onConflictDoNothing();
  redirect("/business/gym?result=" + (result.rowsAffected ? "saved" : "invalid"));
}

export async function verifyGymListing(form: FormData) {
  await authorized("ADMIN");
  const input = z.object({ gym: z.uuid(), updatedAt: z.coerce.number().int().positive() })
    .safeParse({ gym: form.get("gym"), updatedAt: form.get("updatedAt") });
  if (!input.success) redirect("/business/gym?result=invalid");
  const { rowsAffected } = await db.update(schema.gymListings).set({ verifiedAt: Date.now() })
    .where(and(eq(schema.gymListings.id, input.data.gym), eq(schema.gymListings.updatedAt, input.data.updatedAt)));
  redirect("/business/gym?result=" + (rowsAffected ? "verified" : "invalid"));
}

export async function addVisitSlot(form: FormData) {
  const actor = await authorized("OWNER");
  const input = z.object({
    gym: z.uuid(), startsAt: z.iso.datetime({ local: true }),
    capacity: z.coerce.number().int().min(1).max(100),
  }).safeParse({ gym: form.get("gym"), startsAt: form.get("startsAt"), capacity: form.get("capacity") });
  if (!input.success) redirect("/business/gym?result=invalid");
  const { gym, startsAt, capacity } = input.data;
  const now = Date.now();
  const timestamp = Date.parse(startsAt + "+05:30");
  if (!Number.isFinite(timestamp) || timestamp <= now || timestamp > now + 180 * 86_400_000) {
    redirect("/business/gym?result=invalid");
  }
  const { rowsAffected } = await db.run(sql`
    INSERT INTO gym_visit_slots (id, gym_id, starts_at, capacity, price_paise)
    SELECT ${randomUUID()}, id, ${timestamp}, ${capacity}, price_paise
    FROM gym_listings WHERE id = ${gym} AND owner_id = ${actor.id}
    ON CONFLICT (gym_id, starts_at) DO NOTHING
  `);
  redirect("/business/gym?result=" + (rowsAffected ? "slot" : "invalid"));
}

export async function checkInVisit(form: FormData) {
  const actor = await authorized("OWNER");
  const input = z.uuid().safeParse(form.get("visit"));
  if (!input.success) redirect("/business/gym?result=invalid");
  const now = Date.now();
  const { rowsAffected } = await db.run(sql`
    UPDATE gym_visits SET checked_in_at = ${now}
    WHERE id = ${input.data} AND cancelled_at IS NULL AND checked_in_at IS NULL
      AND EXISTS (SELECT 1 FROM gym_visit_slots slot JOIN gym_listings gym ON gym.id = slot.gym_id
        WHERE slot.id = slot_id AND gym.owner_id = ${actor.id}
          AND slot.starts_at BETWEEN ${now - 3_600_000 * 12} AND ${now + 3_600_000})
  `);
  redirect("/business/gym?result=" + (rowsAffected ? "checked-in" : "invalid"));
}
