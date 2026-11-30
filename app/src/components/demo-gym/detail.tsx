import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { ChennaiMap } from "@/components/chennai-map";
import { demoGymPath, demoPlans, type DemoGym } from "@/lib/demo-gym-data";
import { directions } from "@/lib/directory-data";
import { DemoGymGallery } from "./gallery";

const tabs = ["Overview", "Plans", "Staff"] as const;
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function DemoGymDetail({ gym, tab }: { gym: DemoGym; tab?: string | string[] }) {
  const active = tabs.find((item) => item.toLowerCase() === tab) ?? "Overview";
  const link = demoGymPath(gym.id);
  const route = (value: typeof active) => value === "Overview" ? link : `${link}?section=${value.toLowerCase()}`;
  const plans = [
    ...demoPlans.slice(0,1),
    ...gym.memberships.map((total,index) => ({ name: "Membership", time: ["1 month","3 months","12 months"][index], total })),
    ...demoPlans.slice(1),
  ];

  return (
    <main className="mx-auto max-w-2xl space-y-8 px-5 pb-12 pt-5">
      <Link href="/gyms" className="inline-flex min-h-11 items-center gap-2 text-accent-text">
        <ChevronLeft strokeWidth={1.75} aria-hidden="true" className="size-5" /> Gyms
      </Link>
      <header className="space-y-3">
        <p className="text-fg-secondary">FORGE Demo · Demo data</p>
        <h1 className="break-words text-[length:var(--font-title-size)] font-semibold tracking-tight">{gym.name}</h1>
        <p className="text-fg-secondary">{gym.area}, Chennai · {gym.region}</p>
        <p className="tabular-nums">Day pass {currency.format(demoPlans[0].total)}</p>
      </header>
      <DemoGymGallery id={gym.id} />
      <nav aria-label="Gym details" className="flex flex-wrap gap-x-5">
        {tabs.map((item) => (
          <Link key={item} href={route(item)} aria-current={active === item ? "page" : undefined}
            className="inline-flex min-h-11 items-center text-accent-text aria-current:font-semibold">{item}</Link>
        ))}
      </nav>

      {active === "Overview" && (
        <div className="space-y-8">
          <section className="space-y-4" aria-labelledby="demo-overview">
            <h2 id="demo-overview" className="text-[length:var(--font-heading-size)] font-semibold">Overview</h2>
            <p>{gym.description}</p>
            <dl className="divide-y divide-divider">
              <div className="space-y-1 py-4"><dt className="font-semibold">Hours</dt><dd>{gym.hours}</dd>
                {gym.womenHours && <dd>Women-only hours · {gym.womenHours}</dd>}
              </div>
              <div className="space-y-1 py-4"><dt className="font-semibold">Amenities</dt><dd>{gym.amenities.join(" · ")}</dd></div>
              <div className="space-y-1 py-4"><dt className="font-semibold">Ambience</dt><dd>{gym.ambience.join(" · ")}</dd></div>
              <div className="space-y-1 py-4"><dt className="font-semibold">Capacity</dt><dd>{gym.capacity} guests per demo slot</dd></div>
            </dl>
          </section>
          <section aria-labelledby="demo-crowd" className="space-y-3">
            <h2 id="demo-crowd" className="text-[length:var(--font-heading-size)] font-semibold">Typical crowd</h2>
            <dl className="grid grid-cols-3 gap-2">
              {gym.crowd.map((load,index) => <div key={index} className="space-y-1">
                <dt className="text-fg-secondary">{["7 AM","Noon","7 PM"][index]}</dt>
                <dd className="tabular-nums">{load}%</dd>
              </div>)}
            </dl>
          </section>
          <section className="space-y-3" aria-labelledby="demo-classes">
            <h2 id="demo-classes" className="text-[length:var(--font-heading-size)] font-semibold">Class timetable</h2>
            <ul className="divide-y divide-divider">{gym.classes.map(([name,days,time]) => (
              <li key={name} className="py-3"><p className="font-semibold">{name}</p><p className="text-fg-secondary">{days} · {time}</p></li>
            ))}</ul>
          </section>
          <section className="space-y-3" aria-labelledby="demo-location">
            <h2 id="demo-location" className="text-[length:var(--font-heading-size)] font-semibold">Demo location</h2>
            <ChennaiMap center={gym} pins={[{ ...gym, label: "FORGE Demo" }]} detail />
            <a href={directions(gym).osm} className="inline-flex min-h-11 items-center text-accent-text">OSM directions</a>
          </section>
        </div>
      )}
      {active === "Plans" && (
        <section className="space-y-3" aria-labelledby="demo-plans">
          <h2 id="demo-plans" className="text-[length:var(--font-heading-size)] font-semibold">Plans</h2>
          <p className="text-fg-secondary">Demo pricing · Taxes included · No joining fee</p>
          <ul className="divide-y divide-divider">{plans.map(({ name, time, total }) => (
            <li key={name + time} className="flex flex-wrap justify-between gap-3 py-3">
              <div><p className="font-semibold">{name}</p><p className="text-fg-secondary">{time}</p></div>
              <p className="tabular-nums">{currency.format(total)}</p>
            </li>
          ))}</ul>
          <p className="text-fg-secondary">Transformation plans include a nutritionist’s Indian macro plan, weekly check-ins, chat, form review, meal feedback and progress tracking.</p>
        </section>
      )}
      {active === "Staff" && (
        <section className="space-y-3" aria-labelledby="demo-staff">
          <h2 id="demo-staff" className="text-[length:var(--font-heading-size)] font-semibold">Staff</h2>
          <ul className="divide-y divide-divider">{gym.staff.map(([name,certification,languages,specialty]) => (
            <li key={name} className="flex items-start gap-3 py-4">
              <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-surface font-semibold">{name.split(" ").map((word) => word[0]).join("")}</span>
              <div><p className="font-semibold">{name}</p><p className="text-fg-secondary">{certification} · {specialty}</p><p className="text-fg-secondary">{languages}</p></div>
            </li>
          ))}</ul>
        </section>
      )}
    </main>
  );
}
