import { sql, type SQL } from "drizzle-orm";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core";
import { db, sqliteClient } from "@/db";
import { storedMealEstimate, type MealEstimate } from "@/lib/meal-estimate";

export type ChatActor = { id: string; side: "client" | "coach" };
type Thread = { id: string; name: string; unread: number; readThrough: number; peerReadThrough: number };
export type ChatMessage = {
  sequence: number; body: string; createdAt: number; mine: boolean;
  meal: MealEstimate | null; confirmed: boolean;
};
const PAGE_SIZE = 50;

function membership(actor: ChatActor) {
  const member = actor.side === "client" ? sql`thread.client_id` : sql`thread.coach_id`;
  return sql`${member} = ${actor.id} AND thread.revoked_at IS NULL
    AND EXISTS (SELECT 1 FROM business_accounts WHERE user_id = thread.coach_id AND role IN ('TRAINER', 'NUTRITIONIST'))`;
}

function threadRows(actor: ChatActor) {
  const peer = actor.side === "client" ? sql`thread.coach_id` : sql`thread.client_id`;
  const read = actor.side === "client" ? sql`thread.client_read_through` : sql`thread.coach_read_through`;
  const peerRead = actor.side === "client" ? sql`thread.coach_read_through` : sql`thread.client_read_through`;
  return sql`SELECT thread.id, users.name, ${read} AS readThrough, ${peerRead} AS peerReadThrough,
    (SELECT count(*) FROM coaching_messages WHERE thread_id = thread.id
      AND sequence > ${read} AND sender_id <> ${actor.id}) AS unread
    FROM coaching_threads AS thread INNER JOIN users ON users.id = ${peer}
    WHERE ${membership(actor)}`;
}

export function listThreads(actor: ChatActor) {
  return db.all<Thread>(sql`${threadRows(actor)}
    ORDER BY unread DESC, (SELECT max(sequence) FROM coaching_messages
      WHERE thread_id = thread.id) DESC, thread.created_at DESC, thread.id LIMIT 100`);
}

export async function loadThread(actor: ChatActor, threadId: string, before?: number) {
  // Keep the access check and history read in one database snapshot.
  return db.transaction(async (tx) => {
    const [thread] = await tx.all<Thread>(sql`${threadRows(actor)} AND thread.id = ${threadId}`);
    if (!thread) return null;
    const rows = await tx.all<Omit<ChatMessage, "mine" | "meal" | "confirmed"> & {
      mine: number; mealJson: string | null; mealConfirmedAt: number | null;
    }>(sql`
      SELECT sequence, body, created_at AS createdAt, sender_id = ${actor.id} AS mine,
        meal_json AS mealJson, meal_confirmed_at AS mealConfirmedAt
      FROM coaching_messages WHERE thread_id = ${threadId}
      AND ${before === undefined ? sql`1 = 1` : sql`sequence < ${before}`}
      ORDER BY sequence DESC LIMIT ${PAGE_SIZE + 1}`);
    return {
      thread,
      olderThan: rows.length > PAGE_SIZE ? rows[PAGE_SIZE - 1].sequence : null,
      messages: rows.slice(0, PAGE_SIZE).reverse().map(({ mine, mealJson, mealConfirmedAt, ...message }) => ({
        ...message, mine: Boolean(mine), meal: mealJson ? storedMealEstimate.parse(JSON.parse(mealJson)) : null,
        confirmed: mealConfirmedAt !== null,
      })),
    };
  }, { behavior: "deferred" });
}

export async function sendMessage(actor: ChatActor, threadId: string, sendKey: string, body: string, meal: MealEstimate | null = null) {
  const mealJson = meal ? JSON.stringify(meal) : null;
  const now = Date.now();
  // A single conditional write enforces membership, the rate cap and retry
  // deduplication even when multiple instances receive the request.
  await db.run(sql`INSERT INTO coaching_messages (thread_id, sender_id, send_key, body, created_at, meal_json)
    SELECT thread.id, ${actor.id}, ${sendKey}, ${body}, ${now}, ${mealJson}
    FROM coaching_threads AS thread WHERE thread.id = ${threadId} AND ${membership(actor)}
      AND (SELECT count(*) FROM coaching_messages WHERE sender_id = ${actor.id}
        AND created_at > ${now - 60_000}) < 30
    ON CONFLICT(thread_id, sender_id, send_key) DO NOTHING`);

  const [result] = await db.all<{ sequence: number | null; body: string | null; mealJson: string | null }>(sql`
    SELECT message.sequence, message.body, message.meal_json AS mealJson FROM coaching_threads AS thread
    LEFT JOIN coaching_messages AS message ON message.thread_id = thread.id
      AND message.sender_id = ${actor.id} AND message.send_key = ${sendKey}
    WHERE thread.id = ${threadId} AND ${membership(actor)}`);
  if (!result) return { status: 404 } as const;
  if (result.sequence === null) return { status: 429 } as const;
  if (result.body !== body || result.mealJson !== mealJson) return { status: 409 } as const;
  return { status: 200, sequence: result.sequence } as const;
}

export async function acknowledgeRead(actor: ChatActor, threadId: string, through: number) {
  const field = actor.side === "client" ? sql`client_read_through` : sql`coach_read_through`;
  return db.run(sql`UPDATE coaching_threads AS thread SET ${field} = max(${field}, ${through})
    WHERE thread.id = ${threadId} AND ${membership(actor)}
    AND EXISTS (SELECT 1 FROM coaching_messages WHERE thread_id = thread.id AND sequence = ${through})`);
}

export async function countUnread(actor: ChatActor) {
  const field = actor.side === "client" ? sql`thread.client_read_through` : sql`thread.coach_read_through`;
  const [row] = await db.all<{ count: number }>(sql`
    SELECT count(message.sequence) AS count FROM coaching_threads thread
    INNER JOIN coaching_messages message ON message.thread_id = thread.id
      AND message.sequence > ${field} AND message.sender_id <> ${actor.id}
    WHERE ${membership(actor)}`);
  return row.count;
}


export async function confirmMealEstimate(actor: ChatActor, threadId: string, sequence: number, date: string) {
  if (actor.side !== "client") return false;
  const now = Date.now();
  const logId = "coach-meal-" + sequence;
  const match = sql`thread.id = ${threadId} AND ${membership(actor)}
    AND message.sequence = ${sequence} AND message.sender_id = thread.coach_id
    AND message.meal_json IS NOT NULL AND message.meal_confirmed_at IS NULL`;
  const path = (key: keyof MealEstimate) => sql`json_extract(message.meal_json, ${"$." + key})`;
  const statement = (query: SQL) => {
    const compiled = new SQLiteSyncDialect().sqlToQuery(query);
    return { sql: compiled.sql, args: compiled.params as (string | number | null)[] };
  };
  const results = await sqliteClient.batch([
    statement(sql`INSERT INTO nutrition_logs (id, user_id, date, meal, name, serving, calories, protein, carbs, fat, source, created_at)
      SELECT ${logId}, ${actor.id}, ${date}, ${path("meal")}, ${path("name")}, ${path("grams")} || ' g',
        ${path("calories")}, ${path("protein")}, ${path("carbs")}, ${path("fat")}, 'coach', ${now}
      FROM coaching_messages AS message JOIN coaching_threads AS thread ON thread.id = message.thread_id
      WHERE ${match} ON CONFLICT(id) DO NOTHING`),
    statement(sql`UPDATE coaching_messages AS message SET meal_confirmed_at = ${now}
      WHERE EXISTS (SELECT 1 FROM coaching_threads AS thread WHERE thread.id = message.thread_id AND ${match})
      AND EXISTS (SELECT 1 FROM nutrition_logs WHERE id = ${logId} AND user_id = ${actor.id})`),
  ], "write");
  if (results[1].rowsAffected > 0) return true;
  const [prior] = await db.all<{ sequence: number }>(sql`
    SELECT message.sequence FROM coaching_messages AS message
    JOIN coaching_threads AS thread ON thread.id = message.thread_id
    WHERE thread.id = ${threadId} AND ${membership(actor)}
      AND message.sequence = ${sequence} AND message.meal_confirmed_at IS NOT NULL`);
  return Boolean(prior);
}
