import { notFound } from "next/navigation";
import { DesignSystemClient } from "./design-system-client";

export const dynamic = "force-dynamic";

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production" && process.env.FORGE_SHOW_DESIGN_SYSTEM !== "1") {
    notFound();
  }

  return <DesignSystemClient />;
}
