import { DemoGymDetail } from "@/components/demo-gym/detail";
import { findDemoGym } from "@/lib/demo-gyms";
import { DirectoryDetail } from "@/components/directory-detail";
import { findDirectoryListing } from "@/lib/gym-directory";
import { GymLocationMap } from "@/components/gym-location-map";
import { GymTour } from "@/components/gym-tour";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { Button, ButtonLink, ListGroup, ListRow } from "@/components/ui";
import { findListing, formatPrice, formatVisit } from "@/lib/marketplace";
import { reserveVisit } from "../../actions";

type Props = { params: Promise<{ city: string; slug: string }>; searchParams: Promise<{ section?: string | string[] }> };
const loadGym = cache(findListing);
const loadDemo = cache(findDemoGym);
const loadDirectory = cache(findDirectoryListing);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city, slug } = await params;
  const directory = city === "chennai" ? await loadDirectory(slug) : null;
  if (directory) return { title: directory.record.name + " · FORGE", description: directory.record.address };
  const demo = city === "chennai" ? await loadDemo(slug) : null;
  if (demo) return { title: demo.name + " · FORGE", description: demo.description, robots: { index: false },
    openGraph: { title: demo.name, description: demo.description, images: [`/demo-galleries/${demo.id}/1-900.webp`] } };
  const gym = await loadGym(city, slug);
  if (!gym) return { title: "Gym unavailable · FORGE", robots: { index: false } };
  return {
    title: gym.name + " · FORGE",
    description: gym.description,
    alternates: { canonical: `/gyms/${city}/${slug}` },
    openGraph: { title: gym.name, description: gym.description },
  };
}

export default async function GymDetailPage({ params, searchParams }: Props) {
  const { city, slug } = await params;
  const directory = city === "chennai" ? await loadDirectory(slug) : null;
  if (directory) return <DirectoryDetail record={directory.record} geocode={directory.geocode} />;
  const demo = city === "chennai" ? await loadDemo(slug) : null;
  if (demo) return <DemoGymDetail gym={demo} tab={(await searchParams).section} />;
  const gym = await loadGym(city, slug);
  if (!gym) notFound();
  const [user, visits, reviews, tours] = await Promise.all([
    getCurrentUser(),
    db.all<{ id: string; startsAt: number; pricePaise: number; remaining: number }>(sql`
      SELECT slot.id, slot.starts_at AS startsAt, slot.price_paise AS pricePaise,
        slot.capacity - (SELECT count(*) FROM gym_visits WHERE slot_id = slot.id AND cancelled_at IS NULL) AS remaining
      FROM gym_visit_slots slot WHERE slot.gym_id = ${gym.id} AND slot.starts_at > ${Date.now()}
      ORDER BY slot.starts_at LIMIT 20`),
    db.all<{ id: string; rating: number; review: string }>(sql`
      SELECT id, rating, review FROM gym_reviews WHERE gym_id = ${gym.id} ORDER BY created_at DESC LIMIT 20`),
    db.all(sql`SELECT gym_id FROM gym_tours WHERE gym_id = ${gym.id}`),
  ]);
  const mapLink = new URL("https://www.google.com/maps/dir/");
  mapLink.searchParams.set("api", "1");
  mapLink.searchParams.set("destination", gym.latitude !== null && gym.longitude !== null
    ? `${gym.latitude},${gym.longitude}` : gym.address);
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: gym.name,
    description: gym.description,
    address: gym.address,
    priceRange: formatPrice(gym.pricePaise),
  }).replace(/</g, "\\u003c");

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Link href="/gyms" className="inline-flex min-h-11 items-center text-accent-text">Gyms</Link>
      <header className="space-y-2">
        <h1 className="break-words text-[length:var(--font-title-size)] font-semibold tracking-tight">{gym.name}</h1>
        <p className="text-fg-secondary">{gym.address}</p>
        <p>Day pass from {formatPrice(gym.pricePaise)}</p>
      </header>
      {tours.length > 0 && <GymTour gymId={gym.id} />}
      <section className="space-y-2" aria-label="Overview">
        <p className="whitespace-pre-wrap break-words">{gym.description}</p>
        <p className="text-fg-secondary">{gym.ambience}</p>
        <a href={mapLink.href} className="inline-flex min-h-11 items-center text-accent-text">Directions</a>
        {gym.whatsapp && <a className="inline-flex min-h-11 items-center text-accent-text"
          href={`https://wa.me/${gym.whatsapp}?text=${encodeURIComponent("Hi, I found your gym on FORGE.")}`}>Message on WhatsApp</a>}
      </section>
      {gym.latitude !== null && gym.longitude !== null && <GymLocationMap latitude={gym.latitude} longitude={gym.longitude} />}
      <section className="space-y-3" aria-labelledby="visit-heading">
        <h2 id="visit-heading" className="text-[length:var(--font-heading-size)] font-semibold">Day passes</h2>
        {visits.some((visit) => visit.remaining > 0) ? (!user || user.isDemo ? (
          <ButtonLink href={`/login?next=${encodeURIComponent(`/gyms/${city}/${slug}`)}`}>Sign in to book</ButtonLink>
        ) : (
          <form action={reserveVisit} className="space-y-4">
            <label htmlFor="visit-slot" className="block">Visit time (IST)</label>
            <select id="visit-slot" name="slot" required className="min-h-12 w-full rounded-[var(--radius-card)] bg-surface-raised px-3">
              {visits.filter((visit) => visit.remaining > 0).map((visit) => (
                <option key={visit.id} value={visit.id}>{formatVisit.format(visit.startsAt)} · {formatPrice(visit.pricePaise)}</option>
              ))}
            </select>
            <p className="text-fg-secondary">Pay at the gym.</p>
            <Button type="submit">Book</Button>
          </form>
        )) : <p className="text-fg-secondary">No visits available.</p>}
      </section>
      <section aria-labelledby="staff-heading" className="space-y-3">
        <h2 id="staff-heading" className="text-[length:var(--font-heading-size)] font-semibold">Staff</h2>
        <p className="whitespace-pre-wrap break-words text-fg-secondary">{gym.staff}</p>
      </section>
      <section aria-labelledby="reviews-heading" className="space-y-3">
        <h2 id="reviews-heading" className="text-[length:var(--font-heading-size)] font-semibold">Verified reviews</h2>
        {reviews.length ? (
          <ListGroup>{reviews.map((review) => (
            <ListRow key={review.id} title={`${review.rating} of 5`} subtitle={review.review} />
          ))}</ListGroup>
        ) : <p className="text-fg-secondary">No reviews yet.</p>}
      </section>
    </main>
  );
}
