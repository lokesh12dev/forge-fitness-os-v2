import { GymTour } from "@/components/gym-tour";
import Link from "next/link";
import { desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireBusinessActor } from "@/lib/business-auth";
import { formatPrice, formatVisit } from "@/lib/marketplace";
import { Button, Input } from "@/components/ui";
import { addVisitSlot, checkInVisit, saveGymListing, uploadGymTour, verifyGymListing } from "./actions";

const messages = new Map([
  ["saved", "Listing submitted for review."], ["verified", "Listing published."],
  ["tour-invalid", "Choose a self-contained GLB model under 700 KB and confirm publishing rights."],
  ["tour-saved", "Tour uploaded for review."],
  ["slot", "Visit time added."], ["checked-in", "Visitor checked in."], ["invalid", "Check the details and try again."],
]);

export default async function BusinessGymPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const actor = await requireBusinessActor();
  const { result } = await searchParams;
  const isOwner = actor.role === "OWNER";
  const isAdmin = actor.role === "ADMIN";
  const listings = isOwner || isAdmin ? await db.select().from(schema.gymListings)
    .where(isOwner ? eq(schema.gymListings.ownerId, actor.id) : isNull(schema.gymListings.verifiedAt))
    .orderBy(desc(schema.gymListings.updatedAt)).limit(30) : [];
  const tours = listings.length ? await db.all<{ gymId: string }>(sql`SELECT gym_id AS gymId FROM gym_tours
    WHERE gym_id IN (${sql.join(listings.map((gym) => sql`${gym.id}`), sql`,`)})`) : [];
  const tourIds = new Set(tours.map(({ gymId }) => gymId));
  const visits = isOwner ? await db.all<{ id: string; gym: string; name: string; startsAt: number }>(sql`
    SELECT visit.id, gym.name AS gym, users.name, slot.starts_at AS startsAt
    FROM gym_visits visit JOIN gym_visit_slots slot ON slot.id = visit.slot_id
    JOIN gym_listings gym ON gym.id = slot.gym_id JOIN users ON users.id = visit.member_id
    WHERE gym.owner_id = ${actor.id} AND visit.cancelled_at IS NULL AND visit.checked_in_at IS NULL
      AND slot.starts_at BETWEEN ${Date.now() - 12 * 3_600_000} AND ${Date.now() + 3_600_000}
    ORDER BY slot.starts_at LIMIT 100
  `) : [];
  const fieldClass = "mt-2 block min-h-16 w-full rounded-[var(--radius-card)] bg-surface-raised p-3";
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      <Link href="/business/inbox" className="inline-flex min-h-11 items-center text-accent-text">Inbox</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">{isAdmin ? "Listing review" : "Gym listings"}</h1>
      {isAdmin && <Link href="/business/directory" className="inline-flex min-h-11 items-center text-accent-text">Directory requests</Link>}
      {result && messages.has(result) && <p role="status">{messages.get(result)}</p>}
      {isAdmin && listings.length === 0 && <p className="text-fg-secondary">No listings awaiting review.</p>}
      {listings.map((gym) => (
        <section key={gym.id} className="space-y-3 rounded-[var(--radius-card)] bg-surface p-4">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold">{gym.name}</h2>
          <p>{gym.address} · {formatPrice(gym.pricePaise)}</p>
          {tourIds.has(gym.id) && <GymTour gymId={gym.id} />}
          {isAdmin ? (
            <form action={verifyGymListing} className="space-y-3">
              <p className="whitespace-pre-wrap break-words">{gym.description}</p>
              <p className="break-words">{gym.ambience}</p>
              <p className="whitespace-pre-wrap break-words">{gym.staff}</p>
              {gym.whatsapp && <p>WhatsApp +{gym.whatsapp}</p>}
              {gym.latitude !== null && <p>Map pin · {gym.latitude}, {gym.longitude}</p>}
              <p className="text-fg-secondary">Confirm registration, address, and contact details before publishing.</p>
              <input type="hidden" name="gym" value={gym.id} />
              <input type="hidden" name="updatedAt" value={gym.updatedAt} />
              <Button type="submit">Publish</Button>
            </form>
          ) : (
            <>
              <p className="text-fg-secondary">{gym.verifiedAt ? "Published" : "Awaiting review"}</p>
              {gym.verifiedAt && <Link href={`/gyms/${gym.city}/${gym.slug}`}
                className="inline-flex min-h-11 items-center text-accent-text">View listing</Link>}
              <Link href={`/business/gym/promotion/${gym.id}`} className="inline-flex min-h-11 items-center text-accent-text">Promote listing</Link>
              <details>
                <summary className="min-h-11 cursor-pointer text-accent-text">Upload 3D tour</summary>
                <form action={uploadGymTour} className="space-y-3">
                  <input type="hidden" name="gym" value={gym.id} />
                  <Input name="tour" label="GLB model without textures, up to 700 KB" type="file" accept=".glb" required />
                  <label className="flex min-h-11 items-center gap-2">
                    <input name="rights" type="checkbox" required />
                    I have permission to publish this model.
                  </label>
                  <Button type="submit">Upload for review</Button>
                </form>
              </details>
              <details>
                <summary className="min-h-11 cursor-pointer text-accent-text">Edit listing</summary>
                <ListingForm gym={gym} fieldClass={fieldClass} />
              </details>
              <details>
                <summary className="min-h-11 cursor-pointer text-accent-text">Add visit time</summary>
                <form action={addVisitSlot} className="space-y-3">
                  <input type="hidden" name="gym" value={gym.id} />
                  <Input name="startsAt" label="Start date and time (IST)" type="datetime-local" required />
                  <Input name="capacity" label="Capacity" type="number" min={1} max={100} required />
                  <Button type="submit">Add</Button>
                </form>
              </details>
            </>
          )}
        </section>
      ))}
      {isOwner && (
        <>
          <details open={listings.length === 0}>
            <summary className="min-h-11 cursor-pointer text-accent-text">New listing</summary>
            <ListingForm fieldClass={fieldClass} />
          </details>
          <section className="space-y-3" aria-label="Today's check-ins">
            <h2 className="text-[length:var(--font-heading-size)] font-semibold">Check-in desk</h2>
            {visits.length ? visits.map((visit) => (
              <form key={visit.id} action={checkInVisit} className="space-y-2">
                <p>{visit.name} · {visit.gym} · {formatVisit.format(visit.startsAt)} IST</p>
                <input type="hidden" name="visit" value={visit.id} />
                <Button type="submit" variant="secondary">Check in</Button>
              </form>
            )) : <p className="text-fg-secondary">No arrivals to check in.</p>}
          </section>
        </>
      )}
    </main>
  );
}

function ListingForm({ gym, fieldClass }: { gym?: typeof schema.gymListings.$inferSelect; fieldClass: string }) {
  return (
    <form action={saveGymListing} className="space-y-3">
      <input type="hidden" name="id" value={gym?.id ?? ""} />
      {gym ? (
        <>
          <input type="hidden" name="city" value={gym.city} />
          <input type="hidden" name="slug" value={gym.slug} />
          <p className="text-fg-secondary">Edits return the listing to review.</p>
        </>
      ) : (
        <>
          <Input name="city" label="City URL (e.g. hyderabad)" pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*" maxLength={60} required />
          <Input name="slug" label="Gym URL (e.g. iron-house)" pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*" maxLength={60} required />
        </>
      )}
      <Input name="name" label="Name" defaultValue={gym?.name} maxLength={100} required />
      <Input name="address" label="Address" defaultValue={gym?.address} maxLength={240} required />
      <div className="grid grid-cols-2 gap-2">
        <Input name="latitude" label="Latitude (optional)" type="number" min={-85} max={85} step="any" defaultValue={gym?.latitude ?? ""} />
        <Input name="longitude" label="Longitude (optional)" type="number" min={-180} max={180} step="any" defaultValue={gym?.longitude ?? ""} />
      </div>
      <Input name="ambience" label="Ambience" defaultValue={gym?.ambience} maxLength={240} required />
      <Input name="price" label="Day pass price (₹)" type="number" step="0.01" min="0"
        max="999999.99" defaultValue={gym ? gym.pricePaise / 100 : undefined} required />
      <Input name="whatsapp" label="Public WhatsApp number with country code (optional)"
        type="tel" defaultValue={gym?.whatsapp ?? ""} maxLength={15} />
      <label className="block">Description<textarea name="description" defaultValue={gym?.description}
        minLength={10} maxLength={1500} required className={fieldClass} /></label>
      <label className="block">Public staff details<textarea name="staff" defaultValue={gym?.staff}
        maxLength={1000} required className={fieldClass} /></label>
      <Button type="submit">Submit for review</Button>
    </form>
  );
}
