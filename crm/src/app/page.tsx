import { prisma } from "@/lib/prisma";
import { CrmLandingClient } from "@/components/crm-landing";

export const dynamic = "force-dynamic";

export default async function CrmHomePage() {
  let metrics = {
    members: 0,
    branches: 0,
    leads: 0,
    checkIns: 0,
    invoices: 0,
  };

  try {
    const [members, branches, leads, checkIns, invoices] = await Promise.all([
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.branch.count({ where: { isActive: true } }),
      prisma.lead.count(),
      prisma.checkIn.count(),
      prisma.invoice.count(),
    ]);
    metrics = { members, branches, leads, checkIns, invoices };
  } catch {
    // Database may not be configured or migrated yet on fresh Vercel deploys.
  }

  return <CrmLandingClient metrics={metrics} />;
}
