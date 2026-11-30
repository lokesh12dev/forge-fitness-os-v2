import Link from "next/link";
import { notFound } from "next/navigation";

const policies = {
  terms: {
    title: "Terms of use",
    sections: [
      ["Directory listings", "The Chennai directory publishes attributed business information. Confirm hours, access, rates and availability directly with the business."],
      ["Demo listings", "Listings marked FORGE Demo are fictional. Their prices, class schedules and staff profiles illustrate the service."],
      ["Map licence", "OpenStreetMap contributors provide map data under the Open Database License (ODbL)."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    sections: [
      ["Location", "The marketplace requests location only after you choose Near me. It rounds that position to three decimal places for the search. Your search address may be stored in browser history."],
      ["Directory requests", "FORGE administrators receive the details you submit with a correction, suggestion or claim. Include a business contact. Keep IDs and medical information out of the request."],
      ["Coaching records", "Training, nutrition and chat records are tied to your account. Review data and privacy settings for the controls currently available to you."],
      ["Map licence", "OpenStreetMap contributors supply map data under the Open Database License (ODbL). Your browser requests tiles from the map provider when you open a map."],
    ],
  },
} as const;

function isPolicy(value: string): value is keyof typeof policies {
  return Object.hasOwn(policies,value);
}

export const metadata = { robots: { index: false } };

export default async function PolicyPage({ params }: { params: Promise<{ document: string }> }) {
  const { document } = await params;
  if (!isPolicy(document)) notFound();
  const policy = policies[document];
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 py-8">
      <Link href="/gyms" className="inline-flex min-h-11 items-center text-accent-text">Gyms</Link>
      <header className="space-y-3">
        <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">{policy.title}</h1>
        <p className="text-fg-secondary">DRAFT — requires legal review</p>
      </header>
      {policy.sections.map(([heading,body]) => (
        <section key={heading} className="space-y-2">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold">{heading}</h2>
          <p>{body}</p>
          {heading === "Map licence" && <a href="https://www.openstreetmap.org/copyright" className="inline-flex min-h-11 items-center text-accent-text">Map attribution</a>}
        </section>
      ))}
    </main>
  );
}
