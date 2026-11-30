import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { MessageCircle, Users, Calendar, Building2, BarChart3, Settings } from "lucide-react";
import { ListGroup, ListRow } from "@/components/ui";

export default async function BusinessPortalHome() {
  const store = await cookies();
  const raw = store.get("forge_biz_session")?.value;
  if (!raw) redirect("/business/login");

  let session: { email: string; role: string; mfaVerified: boolean } | null = null;
  try {
    session = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    redirect("/business/login");
  }
  if (!session) redirect("/business/login");

  return (
    <div className="min-h-screen bg-canvas text-fg md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-divider bg-surface p-5 md:flex md:flex-col md:gap-6">
        <div className="text-[17px] font-semibold text-fg">FORGE Business</div>
        <nav className="space-y-1">
          {[
            { href: "/business/inbox", label: "Inbox", icon: MessageCircle },
            { href: "/business/clients", label: "Clients", icon: Users },
            { href: "/business/schedule", label: "Schedule", icon: Calendar },
            { href: "/business/gym", label: "Gym", icon: Building2 },
            { href: "/business/insights", label: "Insights", icon: BarChart3 },
            { href: "/business/settings", label: "Settings", icon: Settings },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-fg-secondary hover:bg-surface-raised hover:text-fg"
            >
              <item.icon className="size-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-8 p-5 md:p-8">
        <header className="space-y-1">
          <p className="text-[13px] text-fg-secondary">
            {session.role} · {session.email}
          </p>
          <h1 className="text-[34px] leading-[40px] font-semibold tracking-tight text-fg">
            Inbox
          </h1>
        </header>

        <ListGroup>
          <ListRow
            title="Coach Desk"
            subtitle="Reply to clients, meals, and form clips"
            href="/business/inbox"
            leading={<MessageCircle className="size-5 text-accent-text" aria-hidden="true" />}
          />
          <ListRow
            title="1:1 Clients"
            subtitle="Assigned athletes and training plans"
            href="/business/clients"
            leading={<Users className="size-5 text-fg-secondary" aria-hidden="true" />}
          />
          <ListRow
            title="Gym Listing"
            subtitle="Plans, 3D tour, staff, promotions"
            href="/business/gym"
            leading={<Building2 className="size-5 text-fg-secondary" aria-hidden="true" />}
          />
        </ListGroup>
      </main>
    </div>
  );
}
