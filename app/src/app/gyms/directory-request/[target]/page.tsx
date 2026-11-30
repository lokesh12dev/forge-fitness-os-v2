import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { directoryPath } from "@/lib/directory-data";
import { findDirectoryListing } from "@/lib/gym-directory";
import { RequestForm } from "./request-form";

export const metadata = { title: "Directory request · FORGE", robots: { index: false } };

export default async function DirectoryRequestPage({ params }: { params: Promise<{ target: string }> }) {
  const { target } = await params;
  const listing = target === "suggest" ? null : await findDirectoryListing(target);
  if (target !== "suggest" && (!listing || listing.record.status !== "directory" || listing.record.listingType === "equipment_store")) notFound();
  const user = await getCurrentUser();

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      <Link href={listing ? directoryPath(listing.slug) : "/gyms"} className="inline-flex min-h-11 items-center text-accent-text">Back</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">{listing ? "Claim this gym" : "Suggest a gym"}</h1>
      {listing && <p className="text-fg-secondary">{listing.record.name} · {listing.record.area}</p>}
      {!user || user.isDemo ? <ButtonLink href={`/login?next=${encodeURIComponent(`/gyms/directory-request/${target}`)}`}>Sign in</ButtonLink> : <RequestForm target={target} />}
    </main>
  );
}
