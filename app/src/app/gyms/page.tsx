import Link from "next/link";
import { and, asc, desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button, Input, ListGroup, ListRow } from "@/components/ui";
import { formatPrice, listingIsPublic } from "@/lib/marketplace";

export const metadata = { title: "Find a gym · FORGE", description: "Search verified gyms by name or locality." };
const pageSize = 20;

export default async function GymsPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; page?: string; max?: string; tour?: string }>;
}) {
  const query = await searchParams;
  const term = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const page = Math.min(100, Math.max(1, Number.parseInt(query.page ?? "", 10) || 1));
  const search = term.toLowerCase();
  const maxPrice = typeof query.max === "string" && /^\d{1,6}$/.test(query.max) ? Number(query.max) : null;
  const tourOnly = query.tour === "yes";
  const filters = and(
    listingIsPublic,
    search ? sql`instr(lower(${schema.gymListings.name} || ' ' || ${schema.gymListings.address}
      || ' ' || ${schema.gymListings.city} || ' ' || ${schema.gymListings.ambience}), ${search}) > 0` : undefined,
    maxPrice === null ? undefined : sql`${schema.gymListings.pricePaise} <= ${maxPrice * 100}`,
    tourOnly ? sql`EXISTS (SELECT 1 FROM gym_tours WHERE gym_id = ${schema.gymListings.id})` : undefined,
  );
  const fields = {
    city: schema.gymListings.city, slug: schema.gymListings.slug, name: schema.gymListings.name,
    address: schema.gymListings.address, price: schema.gymListings.pricePaise,
  };
  const spend = sql<number>`(SELECT COALESCE(SUM(amount_paise), 0) FROM gym_promotions
    WHERE gym_id = ${schema.gymListings.id} AND paid_at IS NOT NULL
      AND expires_at > ${Date.now()} AND mode = 'live')`;
  const [listings, sponsored] = await Promise.all([
    db.select(fields).from(schema.gymListings).where(filters)
      .orderBy(asc(schema.gymListings.name), asc(schema.gymListings.id))
      .limit(pageSize + 1).offset((page - 1) * pageSize),
    page === 1 ? db.select(fields).from(schema.gymListings).where(and(filters, sql`${spend} > 0`))
      .orderBy(desc(spend), asc(schema.gymListings.name), asc(schema.gymListings.id)).limit(3) : [],
  ]);
  const pageLink = (number: number) => "/gyms?" + new URLSearchParams({ q: term, page: String(number), ...(maxPrice === null ? {} : { max: String(maxPrice) }), ...(tourOnly ? { tour: "yes" } : {}) });

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-accent-text">FORGE</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Gyms</h1>
      <form action="/gyms" className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1"><Input name="q" label="Name, locality or ambience" defaultValue={term} maxLength={100} /></div>
        <Button type="submit">Search</Button>
        </div>
        <details open={maxPrice !== null || tourOnly}>
          <summary className="min-h-11 cursor-pointer text-accent-text">Filters</summary>
          <Input label="Maximum day pass (₹)" name="max" type="number" min={0} max={999999} defaultValue={maxPrice ?? undefined} />
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="tour" value="yes" defaultChecked={tourOnly} /> 3D tour available
          </label>
        </details>
      </form>
      {sponsored.length > 0 && (
        <ListGroup title="Sponsored">
          {sponsored.map((gym) => (
            <ListRow key={gym.city + "/" + gym.slug} title={gym.name} subtitle={`Sponsored · ${gym.address}`}
              trailing={formatPrice(gym.price)} href={`/gyms/${gym.city}/${gym.slug}`} chevron />
          ))}
        </ListGroup>
      )}
      {listings.length ? (
        <ListGroup>
          {listings.slice(0, pageSize).map((gym) => (
            <ListRow key={gym.city + "/" + gym.slug} title={gym.name} subtitle={gym.address}
              trailing={formatPrice(gym.price)} href={`/gyms/${gym.city}/${gym.slug}`} chevron />
          ))}
        </ListGroup>
      ) : <p className="text-fg-secondary">{term || maxPrice !== null || tourOnly ? "No gyms match your search." : "No verified gyms are listed yet."}</p>}
      <nav aria-label="Search pages" className="flex gap-5">
        {page > 1 && <Link href={pageLink(page - 1)} className="inline-flex min-h-11 items-center text-accent-text">Previous</Link>}
        {listings.length > pageSize && page < 100 && <Link href={pageLink(page + 1)} className="inline-flex min-h-11 items-center text-accent-text">Next</Link>}
      </nav>
    </main>
  );
}
