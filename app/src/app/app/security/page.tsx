import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { AuthenticatorSetup } from "@/components/authenticator-setup";

export default async function SecurityPage() {
  const user = await requireUser();
  if (user.isDemo) notFound();
  return <AuthenticatorSetup enabled={user.twoFactorEnabled} />;
}
