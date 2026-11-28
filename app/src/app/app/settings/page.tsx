import { requireUser } from "@/lib/auth";
import { getWorkspace } from "@/lib/queries";
import { SettingsClient } from "@/components/settings-client";

export default async function SettingsPage() {
  const user = await requireUser();
  const ws = await getWorkspace(user.id);
  const targets = ws.targets;

  return (
    <SettingsClient
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        handle: user.handle,
        initials: user.initials,
        bio: user.bio,
        goal: user.goal,
        experience: user.experience,
        unitPref: user.unitPref,
        weightKg: user.weightKg,
        heightCm: user.heightCm,
        streak: user.streak,
        equipment: user.equipment,
        themePref: (user.themePref as "system" | "light" | "dark") || "system",
        textScale: (user.textScale as "default" | "large" | "100" | "125" | "150" | "200") || "100",
        isDemo: Boolean(user.isDemo),
        reduceMotion: Boolean(user.reduceMotion),
        hapticsEnabled: Boolean(user.hapticsEnabled),
        wearablesJson: user.wearablesJson,
        subscriptionTier: (user.subscriptionTier as "free" | "pro" | "gym_b2b") || "pro",
        billingCurrency: (user.billingCurrency as "INR" | "USD") || "INR",
        privacyVisibility: (user.privacyVisibility as "public" | "friends" | "private") || "public",
        telemetryOptIn: user.telemetryOptIn,
      }}
      targets={{
        calories: targets.calories,
        protein: targets.protein,
        carbs: targets.carbs,
        fat: targets.fat,
        waterMl: targets.waterMl,
      }}
    />
  );
}
