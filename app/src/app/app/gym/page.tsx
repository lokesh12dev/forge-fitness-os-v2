import { redirect } from "next/navigation";

export default function GymPortalRedirectPage() {
  const crmUrl = process.env.NEXT_PUBLIC_CRM_URL || "/crm";
  redirect(crmUrl);
}
