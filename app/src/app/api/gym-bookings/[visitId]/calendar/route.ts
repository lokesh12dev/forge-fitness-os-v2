import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { requireApiUser } from "@/lib/auth";

function calendarDate(milliseconds: number) {
  return new Date(milliseconds).toISOString().replace(/[:-]|\.\d{3}/g, "");
}

function textValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, (character) => "\\" + character);
}

function fold(line: string) {
  let bytes = 0;
  let result = "";
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += character;
    bytes += size;
  }
  return result;
}

export async function GET(_request: Request, { params }: { params: Promise<{ visitId: string }> }) {
  const { user, response } = await requireApiUser();
  if (!user) return response;
  const id = z.uuid().safeParse((await params).visitId);
  if (!id.success) return new Response(null, { status: 404 });
  const [visit] = await db.all<{ name: string; address: string; startsAt: number; bookedAt: number }>(sql`
    SELECT gym.name, gym.address, slot.starts_at AS startsAt, v.created_at AS bookedAt
    FROM gym_visits v JOIN gym_visit_slots slot ON slot.id = v.slot_id JOIN gym_listings gym ON gym.id = slot.gym_id
    WHERE v.id = ${id.data} AND v.member_id = ${user.id} AND v.cancelled_at IS NULL`);
  if (!visit) return new Response(null, { status: 404 });
  const contents = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FORGE//Gym visits//EN",
    "BEGIN:VEVENT", "UID:" + id.data + "@forge-fitness",
    "DTSTAMP:" + calendarDate(visit.bookedAt), "DTSTART:" + calendarDate(visit.startsAt),
    "SUMMARY:" + textValue(visit.name + " day pass"), "LOCATION:" + textValue(visit.address),
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
  return new Response(contents, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": "attachment; filename=forge-gym-visit.ics",
    },
  });
}
