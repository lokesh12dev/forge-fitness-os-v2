import Link from "next/link";
import { ChevronLeft, MapPin } from "lucide-react";
import { ChennaiMap } from "@/components/chennai-map";
import { DirectoryIllustration } from "@/components/directory-illustration";
import { ButtonLink } from "@/components/ui";
import {
  directions, directoryAsOf, directoryTypes, priceSources,
  type DirectoryGeocode, type DirectoryRecord,
} from "@/lib/directory-data";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function DirectoryDetail({ record, geocode }: {
  record: DirectoryRecord;
  geocode: DirectoryGeocode | null;
}) {
  const mapLinks = geocode ? directions(geocode) : null;
  const date = directoryAsOf(record);
  const call = record.phone ? `tel:${record.phone.replace(/[^+\d]/g, "")}` : null;
  const claim = record.listingType !== "equipment_store" && record.status === "directory";
  const mapNote = !geocode ? "Location unconfirmed" : geocode.precision === "approximate" ? "Location approximate" : null;

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 pb-12 pt-5">
      <Link href="/gyms" className="inline-flex min-h-11 items-center gap-2 text-accent-text">
        <ChevronLeft strokeWidth={1.75} aria-hidden="true" className="size-5" /> Gyms
      </Link>
      <header className="space-y-3">
        <p className="text-fg-secondary">Directory · {directoryTypes[record.listingType]}</p>
        <h1 className="break-words text-[length:var(--font-title-size)] font-semibold tracking-tight">{record.name}</h1>
        <p className="text-fg-secondary">{record.area}, Chennai</p>
        {call && <ButtonLink href={call}>Call</ButtonLink>}
        <p className="text-fg-secondary">Not on FORGE yet</p>
      </header>

      <figure className="space-y-2">
        <div className="overflow-hidden rounded-[var(--radius-card)]"><DirectoryIllustration type={record.listingType} /></div>
        <figcaption className="text-[length:var(--font-caption-size)] text-fg-secondary">Illustration</figcaption>
      </figure>

      <section aria-labelledby="directory-overview" className="space-y-4">
        <h2 id="directory-overview" className="text-[length:var(--font-heading-size)] font-semibold">Overview</h2>
        {record.caveat && <p className="text-fg-secondary">{record.caveat}</p>}
        <dl className="divide-y divide-divider">
          <div className="space-y-1 py-4 first:pt-0">
            <dt className="font-semibold">Address</dt>
            <dd>{record.address}</dd>
            <dd className="text-[length:var(--font-caption-size)] text-fg-secondary">Owner’s directory · {date}</dd>
            {mapNote && <dd className="text-fg-secondary">{mapNote}</dd>}
          </div>
          <div className="space-y-1 py-4">
            <dt className="font-semibold">Hours</dt>
            <dd>{record.hours.text}</dd>
            {record.hours.conflict && <dd className="text-fg-secondary">Sources disagree · Hours unconfirmed</dd>}
            {!record.hours.conflict && !record.hours.reliableSchedule.length && record.status === "directory"
              && record.hours.text !== "Hours unconfirmed." && <dd className="text-fg-secondary">Hours unconfirmed</dd>}
            <dd className="text-[length:var(--font-caption-size)] text-fg-secondary">{record.hours.source} · {date}</dd>
          </div>
          {call && <div className="space-y-1 py-4">
            <dt className="font-semibold">Phone</dt>
            <dd>{record.phone}</dd>
            <dd className="text-[length:var(--font-caption-size)] text-fg-secondary">Owner’s directory · {date}</dd>
          </div>}
          {record.facilities && <div className="space-y-1 py-4">
            <dt className="font-semibold">Facilities</dt><dd>{record.facilities}</dd>
            <dd className="text-[length:var(--font-caption-size)] text-fg-secondary">Owner’s directory · {date}</dd>
          </div>}
        </dl>
      </section>

      {(record.pricing.length > 0 || record.pricingNote) && (
        <section aria-labelledby="directory-prices" className="space-y-3">
          <h2 id="directory-prices" className="text-[length:var(--font-heading-size)] font-semibold">Pricing</h2>
          {record.pricingNote && <p className="text-fg-secondary">{record.pricingNote}</p>}
          <dl className="divide-y divide-divider">
            {record.pricing.map((price) => (
              <div key={price.label} className="grid grid-cols-[1fr_auto] gap-x-4 py-3">
                <dt className="font-semibold">{price.label}</dt>
                <dd className="tabular-nums">{inr.format(price.inr)}</dd>
                <dd className="col-span-full text-[length:var(--font-caption-size)] text-fg-secondary">
                  {priceSources[price.basis]} · {price.source} · {date}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {mapLinks && geocode && (
        <section aria-label="Directions" className="space-y-3">
          <ChennaiMap center={geocode} pins={[{ ...geocode, name: record.name }]} detail />
          <div className="flex flex-wrap gap-x-5">
            <a href={mapLinks.osm} className="inline-flex min-h-11 items-center gap-2 text-accent-text">
              <MapPin className="size-5" aria-hidden="true" strokeWidth={1.75} /> OSM directions
            </a>
            <a href={mapLinks.google} className="inline-flex min-h-11 items-center text-accent-text">Google directions</a>
          </div>
        </section>
      )}
      {claim && <Link href={`/gyms/directory-request/${record.slug}`} className="inline-flex min-h-11 items-center text-accent-text">Claim this gym</Link>}
    </main>
  );
}
