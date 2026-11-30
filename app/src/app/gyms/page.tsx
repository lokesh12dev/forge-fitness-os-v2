import Link from "next/link";
import { and, asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button, Input, ListGroup, ListRow } from "@/components/ui";
import { formatPrice, listingIsPublic } from "@/lib/marketplace";

export const metadata = { title: "Find a gym · FORGE", description: "Search verified gyms by name or locality." };
const pageSize = 20;

export default async function GymsPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; page?: string }>;
}) {
  const query = await searchParams;
  const term = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const page = Math.min(100, Math.max(1, Number.parseInt(query.page ?? "", 10) || 1));
  const search = term.toLowerCase();
  const listings = await db.select({
    city: schema.gymListings.city, slug: schema.gymListings.slug, name: schema.gymListings.name,
    address: schema.gymListings.address, price: schema.gymListings.pricePaise,
  }).from(schema.gymListings)
    .where(and(listingIsPublic, search
      ? sql`instr(lower(${schema.gymListings.name} || ' ' || ${schema.gymListings.address} || ' ' || ${schema.gymListings.city}), ${search}) > 0`
      : undefined))
    .orderBy(asc(schema.gymListings.name), asc(schema.gymListings.id))
    .limit(pageSize + 1).offset((page - 1) * pageSize);
  const pageLink = (number: number) => "/gyms?" + new URLSearchParams({ q: term, page: String(number) });

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-accent-text">FORGE</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Gyms</h1>
      <form action="/gyms" className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1"><Input name="q" label="Name or locality" defaultValue={term} maxLength={100} /></div>
        <Button type="submit">Search</Button>
      </form>
      {listings.length ? (
        <ListGroup>
          {listings.slice(0, pageSize).map((gym) => (
            <ListRow key={gym.city + "/" + gym.slug} title={gym.name} subtitle={gym.address}
              trailing={formatPrice(gym.price)} href={`/gyms/${gym.city}/${gym.slug}`} chevron />
          ))}
        </ListGroup>
      ) : <p className="text-fg-secondary">{term ? "No gyms match your search." : "No verified gyms are listed yet."}</p>}
      <nav aria-label="Search pages" className="flex gap-5">
        {page > 1 && <Link href={pageLink(page - 1)} className="inline-flex min-h-11 items-center text-accent-text">Previous</Link>}
        {listings.length > pageSize && page < 100 && <Link href={pageLink(page + 1)} className="inline-flex min-h-11 items-center text-accent-text">Next</Link>}
      </nav>
    </main>
  );
}
