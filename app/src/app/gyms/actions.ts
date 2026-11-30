"use server";

import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";

const uuid = z.uuid();

export async function reserveVisit(form: FormData) {
  const user = await requireUser();
  if (user.isDemo) redirect("/app/gym/bookings?result=demo");
  const slot = uuid.safeParse(form.get("slot"));
  if (!slot.success) redirect("/app/gym/bookings?result=unavailable");
  const now = Date.now();
  const result = await db.run(sql`
    INSERT INTO gym_visits (id, slot_id, member_id, created_at)
    SELECT ${randomUUID()}, slot.id, ${user.id}, ${now}
    FROM gym_visit_slots slot JOIN gym_listings gym ON gym.id = slot.gym_id
    JOIN business_accounts owner ON owner.user_id = gym.owner_id AND owner.role = 'OWNER'
    WHERE slot.id = ${slot.data} AND slot.starts_at > ${now} AND gym.verified_at IS NOT NULL
      AND (SELECT count(*) FROM gym_visits WHERE slot_id = slot.id AND cancelled_at IS NULL) < slot.capacity
    ON CONFLICT (slot_id, member_id) DO UPDATE SET cancelled_at = NULL, created_at = excluded.created_at
    WHERE gym_visits.cancelled_at IS NOT NULL
  `);
  const [existing] = await db.all<{ id: string }>(sql`
    SELECT id FROM gym_visits WHERE slot_id = ${slot.data} AND member_id = ${user.id} AND cancelled_at IS NULL`);
  redirect("/app/gym/bookings?result=" + (result.rowsAffected || existing ? "reserved" : "unavailable"));
}

export async function cancelVisit(form: FormData) {
  const user = await requireUser();
  const id = uuid.safeParse(form.get("visit"));
  const now = Date.now();
  if (!id.success || user.isDemo) redirect("/app/gym/bookings?result=unavailable");
  const { rowsAffected } = await db.run(sql`
    UPDATE gym_visits SET cancelled_at = ${now}
    WHERE id = ${id.data} AND member_id = ${user.id} AND cancelled_at IS NULL AND checked_in_at IS NULL
      AND EXISTS (SELECT 1 FROM gym_visit_slots WHERE id = slot_id AND starts_at > ${now})
  `);
  redirect("/app/gym/bookings?result=" + (rowsAffected ? "cancelled" : "unavailable"));
}

export async function submitGymReview(form: FormData) {
  const user = await requireUser();
  const review = z.object({
    visit: uuid, rating: z.coerce.number().int().min(1).max(5), body: z.string().trim().min(3).max(1000),
  }).safeParse({ visit: form.get("visit"), rating: form.get("rating"), body: form.get("review") });
  if (!review.success || user.isDemo) redirect("/app/gym/bookings?result=review-invalid");
  const { visit, rating, body } = review.data;
  const { rowsAffected } = await db.run(sql`
    INSERT INTO gym_reviews (id, gym_id, visit_id, member_id, rating, review, created_at)
    SELECT ${randomUUID()}, slot.gym_id, v.id, ${user.id}, ${rating}, ${body}, ${Date.now()}
    FROM gym_visits v JOIN gym_visit_slots slot ON slot.id = v.slot_id
    JOIN gym_listings gym ON gym.id = slot.gym_id
    WHERE v.id = ${visit} AND v.member_id = ${user.id} AND v.checked_in_at IS NOT NULL AND v.cancelled_at IS NULL
      AND gym.owner_id <> ${user.id}
    ON CONFLICT (gym_id, member_id) DO NOTHING
  `);
  redirect("/app/gym/bookings?result=" + (rowsAffected ? "reviewed" : "review-invalid"));
}
