import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { sql } from "drizzle-orm";
import { listDemoGyms } from "@/lib/demo-gyms";
import { demoGymPath, demoPlans } from "@/lib/demo-gym-data";
import type { DemoGymId } from "@/components/demo-gym/layouts";
import gallery from "@/lib/demo-gallery.json";
import { SafeImage } from "@/components/ui/safe-image";
import { db, schema } from "@/db";
import { Button, Input } from "@/components/ui";
import { ChennaiMap, type GymPin } from "@/components/chennai-map";
import { DirectoryIllustration } from "@/components/directory-illustration";
import { NearMeButton } from "@/components/near-me-button";
import { formatPrice, listingIsPublic } from "@/lib/marketplace";
import {
  chennaiCenter, directoryPath, directoryPrices, directoryTypes, distanceKm, isOpenNow, localities,
  type Coordinates, type DirectoryRecord,
} from "@/lib/directory-data";
import { directoryListings } from "@/lib/gym-directory";

export const metadata = { title: "Find gyms · FORGE", description: "Explore the Chennai gym directory and discover gyms on FORGE." };
const pageSize = 12;
const selectClass = "min-h-11 w-full rounded-[var(--radius-card)] bg-surface px-3";
type SearchValue = string | string[] | undefined;
type Listing = {
  name: string;
  address: string;
  area: string;
  href: string;
  label: string;
  type?: DirectoryRecord["listingType"];
  price?: number;
  coordinates?: Coordinates;
  sponsored?: boolean;
  boost?: number;
  demoId?: DemoGymId;
};

function affordable(value: string) {
  return /^\d{1,6}$/.test(value) ? Number(value) * 100 : undefined;
}

export default async function GymsPage({ searchParams }: {
  searchParams: Promise<Record<string, SearchValue>>;
}) {
  const input = await searchParams;
  const value = (name: string) => typeof input[name] === "string" ? input[name] : "";
  const term = value("q").trim().slice(0, 100);
  const locality = value("locality");
  const kind = value("type");
  const maxPrice = affordable(value("max"));
  const tourOnly = value("tour") === "yes";
  const openOnly = value("open") === "yes";
  const map = value("view") === "map";
  const near = value("near");
  const lat = Number(value("lat"));
  const lng = Number(value("lng"));
  const hasPosition = near === "me" && value("lat") && value("lng") && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const origin = hasPosition ? { lat, lng } : chennaiCenter;
  const page = Math.min(100, Math.max(1, Number.parseInt(value("page"), 10) || 1));
  const isTypeFilter = Object.hasOwn(directoryTypes, kind);
  const query = new URLSearchParams(Object.entries({
    q: term, locality, type: kind, max: value("max"), tour: tourOnly ? "yes" : "",
    open: openOnly ? "yes" : "", view: map ? "map" : "", near,
    lat: hasPosition ? value("lat") : "", lng: hasPosition ? value("lng") : "",
  }).filter(([, text]) => text));
  const linkFor = (changes: Record<string, string>) => {
    const next = new URLSearchParams(query);
    for (const [key, text] of Object.entries(changes)) {
      if (text) next.set(key, text);
      else next.delete(key);
    }
    return "/gyms?" + next.toString();
  };
  const matchesTerm = (text: string) => text.toLowerCase().includes(term.toLowerCase());
  const matchesLocality = (area: string, region?: string | null) => !locality || area.includes(locality) || region === locality;

  const [directory, operatorListings, demos] = await Promise.all([
    directoryListings(),
    db.select({
      city: schema.gymListings.city, slug: schema.gymListings.slug, name: schema.gymListings.name,
      address: schema.gymListings.address, price: schema.gymListings.pricePaise, ambience: schema.gymListings.ambience,
      lat: schema.gymListings.latitude, lng: schema.gymListings.longitude,
      tour: sql<number>`EXISTS (SELECT 1 FROM gym_tours WHERE gym_id = gym_listings.id)`,
      spend: sql<number>`(SELECT COALESCE(SUM(amount_paise), 0) FROM gym_promotions
        WHERE gym_id = gym_listings.id AND paid_at IS NOT NULL AND expires_at > ${Date.now()} AND mode = 'live')`,
    }).from(schema.gymListings).where(listingIsPublic),
    listDemoGyms(),
  ]);

  const real: Listing[] = directory.flatMap(({ record, geocode }) => {
    if (tourOnly || (isTypeFilter && record.listingType !== kind)) return [];
    if (openOnly && !isOpenNow(record)) return [];
    const filterPrice = directoryPrices(record).map(({ inr }) => inr * 100);
    if (maxPrice !== undefined && !filterPrice.some((price) => price <= maxPrice)) return [];
    if (!matchesLocality(record.area, record.region) || !matchesTerm(`${record.name} ${record.area} ${record.address}`)) return [];
    return [{
      name: record.name, address: record.address, href: directoryPath(record.slug),
      label: `Directory · ${directoryTypes[record.listingType]}`, type: record.listingType,
      area: record.area, coordinates: geocode ?? undefined,
    }];
  });
  const operators: Listing[] = operatorListings.flatMap((gym) => {
    if (openOnly || isTypeFilter || (tourOnly && !gym.tour) || (maxPrice !== undefined && gym.price > maxPrice)) return [];
    if (!matchesLocality(gym.address) || !matchesTerm(`${gym.name} ${gym.city} ${gym.address} ${gym.ambience}`)) return [];
    return [{
      name: gym.name, address: gym.address, area: gym.city, href: `/gyms/${gym.city}/${gym.slug}`,
      label: "FORGE", price: gym.price, sponsored: gym.spend > 0, boost: gym.spend,
      coordinates: gym.lat !== null && gym.lng !== null ? { lat: gym.lat, lng: gym.lng } : undefined,
    }];
  });
  const demoResults: Listing[] = demos.flatMap(({ record }) => {
    const price = demoPlans[0].total * 100;
    if (openOnly || (isTypeFilter && kind !== "gym") || (maxPrice !== undefined && price > maxPrice)) return [];
    if (!matchesLocality(record.area, record.region) || !matchesTerm(`${record.name} ${record.area} ${record.ambience.join(" ")}`)) return [];
    return [{
      name: record.name, address: `${record.area}, Chennai`, area: record.area,
      href: demoGymPath(record.id), label: "FORGE Demo", demoId: record.id, price, coordinates: record,
    }];
  });
  const listings = [...real, ...demoResults, ...operators].sort((a, b) => {
    if (near) {
      const distanceA = a.coordinates ? distanceKm(origin, a.coordinates) : Infinity;
      const distanceB = b.coordinates ? distanceKm(origin, b.coordinates) : Infinity;
      if (distanceA !== distanceB) return distanceA - distanceB;
    }
    return (b.boost ?? 0) - (a.boost ?? 0) || a.name.localeCompare(b.name);
  });
  const results = listings.slice((page - 1) * pageSize, page * pageSize);
  const insideChennai = ({ lat, lng }: Coordinates) => lat >= 12.8 && lat <= 13.25 && lng >= 80.1 && lng <= 80.35;
  const pins: GymPin[] = listings.flatMap(({ coordinates, name, href, label, sponsored }) =>
    coordinates && insideChennai(coordinates) ? [{ ...coordinates, name, href, label: sponsored ? `${label} · Sponsored` : label }] : [],
  );

  return (
    <main className="mx-auto max-w-[75rem] space-y-8 px-5 py-6 sm:px-8">
      <Link href="/" className="inline-flex min-h-11 items-center text-accent-text">FORGE</Link>
      <header className="space-y-2">
        <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Find gyms</h1>
        <p className="text-fg-secondary">Chennai directory</p>
      </header>
      <form action="/gyms" className="space-y-4">
        {[["view", map ? "map" : ""], ["near", near], ["lat", hasPosition ? value("lat") : ""], ["lng", hasPosition ? value("lng") : ""]]
          .filter(([, text]) => text).map(([name, text]) => <input key={name} type="hidden" name={name} value={text} />)}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><Input name="q" label="Name or locality" defaultValue={term} maxLength={100} /></div>
          <Button type="submit">Search</Button>
        </div>
        <details open={Boolean(locality || kind || maxPrice !== undefined || tourOnly || openOnly)}>
          <summary className="min-h-11 cursor-pointer content-center text-accent-text">Filters</summary>
          <div className="grid gap-4 pb-2 pt-2 sm:grid-cols-2">
            <label className="grid gap-2">Locality
              <select className={selectClass} name="locality" defaultValue={locality}>
                <option value="">All localities</option>{localities.map((area) => <option key={area}>{area}</option>)}
              </select>
            </label>
            <label className="grid gap-2">Listing type
              <select className={selectClass} name="type" defaultValue={kind}>
                <option value="">All types</option>{Object.entries(directoryTypes).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
              </select>
            </label>
            <Input label="Maximum price (₹)" name="max" type="number" min={0} max={999999} defaultValue={value("max")} />
            <div className="flex flex-wrap gap-x-4 self-end">
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="open" value="yes" defaultChecked={openOnly} /> Open now</label>
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="tour" value="yes" defaultChecked={tourOnly} /> 3D tour available</label>
            </div>
          </div>
        </details>
      </form>
      <nav aria-label="Gym results view" className="flex flex-wrap items-center gap-x-5">
        <Link href={linkFor({ view: "", page: "" })} aria-current={!map ? "page" : undefined} className="inline-flex min-h-11 items-center text-accent-text aria-current:font-semibold">List</Link>
        <Link href={linkFor({ view: "map", page: "" })} aria-current={map ? "page" : undefined} className="inline-flex min-h-11 items-center text-accent-text aria-current:font-semibold">Map</Link>
        <NearMeButton query={query.toString()} />
      </nav>
      {near === "chennai" && <p className="text-fg-secondary" role="status">Showing results near central Chennai.</p>}
      {map && <ChennaiMap pins={pins} center={insideChennai(origin) ? origin : chennaiCenter} />}
      <div className="space-y-2">
        <p className="text-fg-secondary" role="status">{listings.length} {listings.length === 1 ? "result" : "results"}</p>
        {results.length ? (
          <ul aria-label="Gyms" className="grid gap-x-8 sm:grid-cols-2">
            {results.map((gym) => (
              <li key={gym.href} className="border-b border-divider">
                <Link href={gym.href} className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {gym.type && <div className="w-20 shrink-0 overflow-hidden rounded-[var(--radius-card)] sm:w-24">
                      <DirectoryIllustration type={gym.type} thumbnail />
                    </div>}
                    {gym.demoId && <div className="w-20 shrink-0 overflow-hidden rounded-[var(--radius-card)] sm:w-24">
                      <SafeImage small={`/demo-galleries/${gym.demoId}/1-360.webp`} large={`/demo-galleries/${gym.demoId}/1-900.webp`}
                        blur={gallery[gym.demoId][0]} sizes="96px" alt="Illustrative gym layout" />
                    </div>}
                    <div className="min-w-0 space-y-1">
                      <p className="break-words font-semibold">{gym.name}</p>
                      <p className="break-words text-[length:var(--font-caption-size)] text-fg-secondary">{gym.area} · {gym.label}{gym.sponsored ? " · Sponsored" : ""}</p>
                      {gym.price !== undefined && <p className="tabular-nums">{formatPrice(gym.price)}</p>}
                    </div>
                  </div>
                  <ChevronRight className="size-5 text-fg-secondary" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-fg-secondary">No gyms match your filters.</p>}
      </div>
      <nav aria-label="Search pages" className="flex flex-wrap gap-5">
        {page > 1 && <Link href={linkFor({ page: String(page - 1) })} className="inline-flex min-h-11 items-center text-accent-text">Previous</Link>}
        {listings.length > page * pageSize && page < 100 && <Link href={linkFor({ page: String(page + 1) })} className="inline-flex min-h-11 items-center text-accent-text">Next</Link>}
      </nav>
      <footer className="flex flex-wrap gap-x-5">
        <Link href="/gyms/directory-request/suggest" className="inline-flex min-h-11 items-center text-accent-text">Suggest a gym</Link>
        <Link href="/policy/terms" className="inline-flex min-h-11 items-center text-accent-text">Terms</Link>
        <Link href="/policy/privacy" className="inline-flex min-h-11 items-center text-accent-text">Privacy</Link>
      </footer>
    </main>
  );
}
