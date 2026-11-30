"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  CreditCard,
  Download,
  Dumbbell,
  Flame,
  LogOut,
  MessageCircle,
  QrCode,
  Share,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  User,
  Users,
  Utensils,
} from "lucide-react";
import {
  Button,
  Dialog,
  Input,
  ListGroup,
  ListRow,
  SegmentedControl,
  Sheet,
  Toast,
  Toggle,
} from "@/components/ui";
import {
  purgeAccountDataAction,
  selectSubscriptionTierAction,
  signOut,
  updateAccountPreferences,
  updateEquipment,
  updateProfile,
  updateTargets,
} from "@/app/actions";
import { PLANS, mockRazorpayCheckout, mockStripeCheckout, type PlanTier } from "@/lib/plans";
import { cn } from "@/lib/utils";

type SettingsUser = {
  id: string;
  name: string;
  email: string;
  handle: string;
  initials: string;
  bio: string | null;
  goal: string;
  experience: string;
  unitPref: string;
  weightKg: number;
  heightCm: number;
  streak: number;
  equipment: string[];
  themePref: "system" | "light" | "dark";
  textScale: "default" | "large" | "100" | "125" | "150" | "200";
  isDemo?: boolean;
  reduceMotion: boolean;
  hapticsEnabled: boolean;
  wearablesJson?: string | null;
  subscriptionTier?: "free" | "pro" | "gym_b2b";
  billingCurrency?: "INR" | "USD";
  privacyVisibility?: "public" | "friends" | "private";
  telemetryOptIn?: boolean;
};

type TextSizePct = "100" | "125" | "150" | "200";

function normalizeTextSize(raw: SettingsUser["textScale"]): TextSizePct {
  if (raw === "large" || raw === "125") return "125";
  if (raw === "150") return "150";
  if (raw === "200") return "200";
  return "100";
}

const EQUIPMENT_LIST = [
  { id: "barbell", label: "Barbell" },
  { id: "dumbbell", label: "Dumbbells" },
  { id: "machine", label: "Machines" },
  { id: "cable", label: "Cables" },
  { id: "bodyweight", label: "Bodyweight" },
  { id: "kettlebell", label: "Kettlebells" },
  { id: "bands", label: "Bands" },
  { id: "ez-bar", label: "EZ bar" },
  { id: "smith-machine", label: "Smith machine" },
  { id: "trap-bar", label: "Trap bar" },
  { id: "pull-up-bar", label: "Pull-up bar" },
  { id: "sled", label: "Sled" },
];

const GOALS = [
  { value: "hypertrophy", label: "Build muscle" },
  { value: "strength", label: "Get stronger" },
  { value: "fat-loss", label: "Lose fat" },
  { value: "recomp", label: "Recomposition" },
  { value: "endurance", label: "Endurance" },
];

function applyDomTheme(mode: "system" | "light" | "dark") {
  const html = document.documentElement;
  const resolved =
    mode === "light" || mode === "dark"
      ? mode
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  html.setAttribute("data-theme", resolved);
  html.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#000000" : "#F5F5F7");
  try {
    localStorage.setItem("forge_theme", mode);
  } catch {
    /* ignore */
  }
}

export function SettingsClient({
  user,
  targets,
}: {
  user: SettingsUser;
  targets: { calories: number; protein: number; carbs: number; fat: number; waterMl: number };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);

  // Appearance & Accessibility state
  const [themePref, setThemePref] = useState<"system" | "light" | "dark">(user.themePref);
  const [textSize, setTextSize] = useState<TextSizePct>(() => normalizeTextSize(user.textScale));
  const [reduceMotion, setReduceMotion] = useState(user.reduceMotion);
  const [haptics, setHaptics] = useState(user.hapticsEnabled);

  // Sheet visibility state
  const [activeSheet, setActiveSheet] = useState<
    null | "profile" | "equipment" | "targets" | "qr" | "plan" | "privacy" | "install"
  >(null);
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [purgeDialogOpen, setPurgeDialogOpen] = useState(false);
  const [purgeConfirm, setPurgeConfirm] = useState("");
  const [purgeError, setPurgeError] = useState<string | null>(null);

  // Domain state
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio ?? "");
  const [goal, setGoal] = useState(user.goal);
  const [unitPref, setUnitPref] = useState(user.unitPref);
  const [weightKg, setWeightKg] = useState(String(user.weightKg));
  const [heightCm, setHeightCm] = useState(String(user.heightCm));
  const [equipment, setEquipment] = useState<string[]>(user.equipment);

  const [calories, setCalories] = useState(String(targets.calories));
  const [protein, setProtein] = useState(String(targets.protein));
  const [carbs, setCarbs] = useState(String(targets.carbs));
  const [fat, setFat] = useState(String(targets.fat));
  const [waterMl, setWaterMl] = useState(String(targets.waterMl));

  const [qrPass, setQrPass] = useState<{ svg: string; membershipCode: string } | null>(null);

  const [currency, setCurrency] = useState<"INR" | "USD">(user.billingCurrency ?? "INR");
  const [activePlan, setActivePlan] = useState<PlanTier>(user.subscriptionTier ?? "pro");
  const [visibility, setVisibility] = useState<"public" | "friends" | "private">(
    user.privacyVisibility ?? "public",
  );
  const [telemetryOptIn, setTelemetryOptIn] = useState(Boolean(user.telemetryOptIn));

  useEffect(() => {
    setIsStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as { standalone?: boolean }).standalone === true,
    );
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    if (activeSheet !== "qr") return;
    let active = true;
    const loadPass = async () => {
      try {
        const res = await fetch("/api/gym-pass", { cache: "no-store" });
        const json = (await res.json()) as { svg?: string; membershipCode?: string };
        if (active && json.svg && json.membershipCode) {
          setQrPass({ svg: json.svg, membershipCode: json.membershipCode });
        }
      } catch {
        /* ignore */
      }
    };
    void loadPass();
    const timer = window.setInterval(loadPass, 45_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeSheet]);

  function handleThemeChange(next: "system" | "light" | "dark") {
    setThemePref(next);
    applyDomTheme(next);
    startTransition(async () => {
      await updateAccountPreferences({ themePref: next });
    });
  }

  function handleTextSize(next: TextSizePct) {
    setTextSize(next);
    if (next === "100") {
      document.documentElement.removeAttribute("data-text-scale");
    } else {
      document.documentElement.setAttribute("data-text-scale", next);
    }
    try {
      localStorage.setItem("forge_text_scale", next);
    } catch {
      /* ignore */
    }
    startTransition(async () => {
      await updateAccountPreferences({ textScale: next });
    });
  }

  function handleReduceMotion(next: boolean) {
    setReduceMotion(next);
    if (next) document.documentElement.setAttribute("data-reduce-motion", "true");
    else document.documentElement.removeAttribute("data-reduce-motion");
    try {
      localStorage.setItem("forge_reduce_motion", String(next));
    } catch {
      /* ignore */
    }
    startTransition(async () => {
      await updateAccountPreferences({ reduceMotion: next });
    });
  }

  function handleHaptics(next: boolean) {
    setHaptics(next);
    try {
      localStorage.setItem("forge_haptics", String(next));
    } catch {
      /* ignore */
    }
    startTransition(async () => {
      await updateAccountPreferences({ hapticsEnabled: next });
    });
  }

  async function clearLocalCache() {
    try {
      const removeKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && (k.startsWith("forge_") || k.startsWith("forge.") || k.startsWith("forge:"))) {
          removeKeys.push(k);
        }
      }
      removeKeys.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* ignore */
    }
    try {
      if (typeof indexedDB !== "undefined") {
        indexedDB.deleteDatabase("forge-own-media");
        if (typeof indexedDB.databases === "function") {
          const dbs = await indexedDB.databases();
          dbs.forEach((d) => {
            if (d.name) indexedDB.deleteDatabase(d.name);
          });
        }
      }
    } catch {
      /* ignore */
    }
    try {
      if (typeof caches !== "undefined") {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      /* ignore */
    }
    setToast("Cache cleared");
  }

  const isGuestSession = Boolean(
    user.isDemo ||
      user.handle.startsWith("demo") ||
      user.name.toLowerCase().includes("guest"),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-8 pt-2">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
            {isGuestSession ? "Guest Athlete" : user.name}
          </h1>
          <p className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">
            {isGuestSession ? "Demo" : `@${user.handle}`}
          </p>
        </div>

        {user.streak > 0 && (
          <div className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-[length:var(--font-caption-size)] font-semibold tabular-nums text-fg">
            <Flame className="size-4 text-fg-secondary" aria-hidden="true" />
            <span>{user.streak}d</span>
          </div>
        )}
      </header>

      {/* Profile */}
      <ListGroup title="Profile">
        <ListRow
          title={user.name}
          subtitle={`${user.weightKg} kg · ${user.heightCm} cm`}
          leading={<User className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          onClick={() => setActiveSheet("profile")}
        />
        <ListRow
          title="Equipment"
          trailing={`${equipment.length} selected`}
          leading={<Dumbbell className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          onClick={() => setActiveSheet("equipment")}
        />
        <ListRow
          title="Macro Targets"
          trailing={`${targets.calories} kcal`}
          leading={<Utensils className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          onClick={() => setActiveSheet("targets")}
        />
      </ListGroup>

      {/* Appearance */}
      <ListGroup title="Appearance">
        <ListRow
          title="Theme"
          trailing={
            <SegmentedControl
              label="Theme preference"
              value={themePref}
              onChange={handleThemeChange}
              options={[
                { value: "system", label: "Auto" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          }
        />
        <div className="space-y-2 px-4 py-3">
          <p className="text-[length:var(--font-body-size)] font-normal text-fg">Text size</p>
          <SegmentedControl
            label="Text size"
            value={textSize}
            onChange={handleTextSize}
            options={[
              { value: "100", label: "100%" },
              { value: "125", label: "125%" },
              { value: "150", label: "150%" },
              { value: "200", label: "200%" },
            ]}
            className="w-full"
          />
        </div>
      </ListGroup>

      {/* Accessibility */}
      <ListGroup title="Accessibility">
        <div className="px-4 py-3">
          <Toggle label="Reduce Motion" checked={reduceMotion} onChange={handleReduceMotion} />
        </div>
        <div className="px-4 py-3">
          <Toggle label="Haptics" checked={haptics} onChange={handleHaptics} />
        </div>
      </ListGroup>

      {/* Coach, Friends, Gym pass, Plans */}
      <ListGroup title="Coach">
        <ListRow
          title="Coach"
          leading={<MessageCircle className="size-5 text-accent-text" aria-hidden="true" />}
          chevron
          href="/app/chat"
        />
      </ListGroup>

      {!user.isDemo && (
        <ListGroup title="Security">
          <ListRow title="Authenticator" href="/app/security" chevron />
        </ListGroup>
      )}

      <ListGroup title="Friends">
        <ListRow
          title="Friends"
          leading={<Users className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          href="/app/social"
        />
      </ListGroup>

      <ListGroup title="Gyms">
        <ListRow title="Find a gym" href="/gyms" chevron />
        {!user.isDemo && <ListRow title="Gym bookings" href="/app/gym/bookings" chevron />}
      </ListGroup>
      <ListGroup title="Gym pass">
        <ListRow
          title="Gym pass"
          leading={<QrCode className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          onClick={() => setActiveSheet("qr")}
        />
        {!isStandalone && (
          <ListRow
            title="Install App"
            leading={<Smartphone className="size-5 text-fg-secondary" aria-hidden="true" />}
            chevron
            onClick={async () => {
              if (installPrompt) {
                await installPrompt.prompt();
                setInstallPrompt(null);
              } else {
                setActiveSheet("install");
              }
            }}
          />
        )}
      </ListGroup>

      <ListGroup title="Plans">
        <ListRow
          title="Plans"
          trailing={PLANS[activePlan]?.name ?? "Pro"}
          leading={<CreditCard className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          onClick={() => setActiveSheet("plan")}
        />
      </ListGroup>

      <ListGroup
        title="Data and privacy"
        footer="General guidance, not medical advice."
      >
        <ListRow
          title="Data and privacy"
          trailing={visibility}
          leading={<Shield className="size-5 text-fg-secondary" aria-hidden="true" />}
          chevron
          onClick={() => setActiveSheet("privacy")}
        />
      </ListGroup>

      {/* Sign out */}
      <form action={signOut}>
        <Button type="submit" variant="danger" size="lg" fullWidth>
          <LogOut className="size-4" aria-hidden="true" />
          <span>Sign out</span>
        </Button>
      </form>

      {/* Install App Sheet */}
      <Sheet open={activeSheet === "install"} onClose={() => setActiveSheet(null)} title="Install FORGE">
        <div className="space-y-4">
          <p className="text-[length:var(--font-body-size)] text-fg-secondary">
            Add FORGE to your home screen for instant launch and offline workout logging.
          </p>
          <ListGroup>
            <ListRow
              title="1. Tap Share"
              subtitle="In Safari, tap the Share button at the bottom bar"
              leading={<Share className="size-5" aria-hidden="true" />}
            />
            <ListRow
              title="2. Add to Home Screen"
              subtitle="Scroll down and tap Add to Home Screen"
              leading={<Smartphone className="size-5" aria-hidden="true" />}
            />
          </ListGroup>
          <Button variant="primary" size="lg" fullWidth onClick={() => setActiveSheet(null)}>
            Done
          </Button>
        </div>
      </Sheet>

      {/* Profile Sheet */}
      <Sheet open={activeSheet === "profile"} onClose={() => setActiveSheet(null)} title="Profile">
        <div className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Optional bio" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Weight (kg)" type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
            <Input label="Height (cm)" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
          </div>
          <SegmentedControl
            label="Goal"
            value={goal}
            onChange={setGoal}
            options={GOALS.slice(0, 3).map((g) => ({ value: g.value, label: g.label }))}
            className="w-full"
          />
          <SegmentedControl
            label="Units"
            value={unitPref === "lb" ? "lb" : "kg"}
            onChange={setUnitPref}
            options={[
              { value: "kg", label: "Kilograms (kg)" },
              { value: "lb", label: "Pounds (lb)" },
            ]}
            className="w-full"
          />
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={pending}
            onClick={() => {
              const fd = new FormData();
              fd.set("name", name);
              fd.set("bio", bio);
              fd.set("goal", goal);
              fd.set("experience", user.experience);
              fd.set("unitPref", unitPref);
              fd.set("weightKg", weightKg);
              fd.set("heightCm", heightCm);
              startTransition(async () => {
                await updateProfile(fd);
                setActiveSheet(null);
                setToast("Profile saved");
                router.refresh();
              });
            }}
          >
            Save
          </Button>
        </div>
      </Sheet>

      {/* Equipment Sheet */}
      <Sheet open={activeSheet === "equipment"} onClose={() => setActiveSheet(null)} title="Equipment">
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2">
            {EQUIPMENT_LIST.map((item) => {
              const selected = equipment.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setEquipment((prev) =>
                      prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id],
                    )
                  }
                  className={cn(
                    "flex min-h-11 items-center justify-between rounded-[var(--radius-card)] px-4 text-[length:var(--font-caption-size)] font-semibold transition-colors",
                    selected ? "bg-accent-fill text-accent-on-fill" : "bg-surface-raised text-fg",
                  )}
                >
                  <span>{item.label}</span>
                  {selected && <Check className="size-4" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={pending}
            onClick={() => {
              startTransition(async () => {
                await updateEquipment(equipment);
                setActiveSheet(null);
                setToast("Equipment saved");
                router.refresh();
              });
            }}
          >
            Save
          </Button>
        </div>
      </Sheet>

      {/* Targets Sheet */}
      <Sheet open={activeSheet === "targets"} onClose={() => setActiveSheet(null)} title="Targets">
        <div className="space-y-4">
          <Input label="Calories" type="number" value={calories} onChange={(e) => setCalories(e.target.value)} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Protein" type="number" value={protein} onChange={(e) => setProtein(e.target.value)} />
            <Input label="Carbs" type="number" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
            <Input label="Fat" type="number" value={fat} onChange={(e) => setFat(e.target.value)} />
          </div>
          <Input label="Water (ml)" type="number" value={waterMl} onChange={(e) => setWaterMl(e.target.value)} />
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={pending}
            onClick={() => {
              const fd = new FormData();
              fd.set("calories", calories);
              fd.set("protein", protein);
              fd.set("carbs", carbs);
              fd.set("fat", fat);
              fd.set("waterMl", waterMl);
              startTransition(async () => {
                await updateTargets(fd);
                setActiveSheet(null);
                setToast("Targets saved");
                router.refresh();
              });
            }}
          >
            Save
          </Button>
        </div>
      </Sheet>

      {/* QR Pass Sheet */}
      <Sheet open={activeSheet === "qr"} onClose={() => setActiveSheet(null)} title="Gym Pass">
        <div className="flex flex-col items-center space-y-4 py-2">
          <div className="flex size-52 items-center justify-center rounded-[var(--radius-card)] bg-surface-raised p-4">
            {qrPass?.svg ? (
              <img
                src={`data:image/svg+xml;utf8,${encodeURIComponent(qrPass.svg)}`}
                alt={`Check-in code ${qrPass.membershipCode}`}
                className="size-44 rounded-lg"
              />
            ) : (
              <QrCode className="size-24 text-fg-secondary" aria-hidden="true" />
            )}
          </div>
          <p className="tabular-nums text-[length:var(--font-body-size)] font-semibold text-fg">
            {qrPass?.membershipCode ?? "Loading pass..."}
          </p>
          <p className="text-[length:var(--font-caption-size)] text-fg-secondary">
            Rotates every 60 seconds
          </p>
        </div>
      </Sheet>

      {/* Plan Sheet */}
      <Sheet open={activeSheet === "plan"} onClose={() => setActiveSheet(null)} title="Plan">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-[length:var(--font-caption-size)] text-fg-secondary">
              Test Mode — Simulated Checkout
            </span>
            <SegmentedControl
              label="Currency"
              value={currency}
              onChange={setCurrency}
              options={[
                { value: "INR", label: "INR" },
                { value: "USD", label: "USD" },
              ]}
            />
          </div>

          <ListGroup>
            {(Object.keys(PLANS) as PlanTier[]).map((tierKey) => {
              const p = PLANS[tierKey];
              const price =
                currency === "INR"
                  ? p.priceMonthlyInr === 0
                    ? "Free"
                    : `₹${p.priceMonthlyInr}`
                  : p.priceMonthlyUsd === 0
                    ? "Free"
                    : `$${p.priceMonthlyUsd}`;
              return (
                <ListRow
                  key={tierKey}
                  title={p.name}
                  subtitle={p.description}
                  trailing={
                    activePlan === tierKey ? (
                      <span className="text-accent-text font-semibold">Active</span>
                    ) : (
                      <Button
                        variant="secondary"
                        disabled={pending}
                        onClick={async () => {
                          if (currency === "INR") await mockRazorpayCheckout(tierKey);
                          else await mockStripeCheckout(tierKey);
                          startTransition(async () => {
                            await selectSubscriptionTierAction({ tier: tierKey, currency });
                            setActivePlan(tierKey);
                            setToast(`Selected ${p.name} (Test Mode)`);
                            router.refresh();
                          });
                        }}
                      >
                        {price}
                      </Button>
                    )
                  }
                />
              );
            })}
          </ListGroup>
        </div>
      </Sheet>

      {/* Privacy & Data Sheet */}
      <Sheet open={activeSheet === "privacy"} onClose={() => setActiveSheet(null)} title="Privacy &amp; Data">
        <div className="space-y-5">
          <nav aria-label="Policies" className="flex flex-wrap gap-4">
            <Link href="/policy/privacy" className="inline-flex min-h-11 items-center text-accent-text">Privacy policy</Link>
            <Link href="/policy/terms" className="inline-flex min-h-11 items-center text-accent-text">Terms of use</Link>
          </nav>
          <SegmentedControl
            label="Profile visibility"
            value={visibility}
            onChange={(next) => {
              setVisibility(next);
              startTransition(async () => {
                await updateAccountPreferences({ privacyVisibility: next });
                setToast("Visibility saved");
              });
            }}
            options={[
              { value: "public", label: "Public" },
              { value: "friends", label: "Friends" },
              { value: "private", label: "Private" },
            ]}
            className="w-full"
          />

          <Toggle
            label="Anonymous telemetry"
            description="Performance diagnostics without personal data"
            checked={telemetryOptIn}
            onChange={(next) => {
              setTelemetryOptIn(next);
              startTransition(async () => {
                await updateAccountPreferences({ telemetryOptIn: next });
              });
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <a
              href="/api/export?format=json"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-surface-raised px-4 text-[length:var(--font-caption-size)] font-semibold text-fg"
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Export JSON</span>
            </a>
            <a
              href="/api/export?format=csv"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-surface-raised px-4 text-[length:var(--font-caption-size)] font-semibold text-fg"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </div>

          <Button variant="secondary" fullWidth onClick={() => void clearLocalCache()}>
            Clear Local Cache
          </Button>

          <Button
            variant="danger"
            fullWidth
            onClick={() => {
              setPurgeConfirm("");
              setPurgeError(null);
              setPurgeDialogOpen(true);
            }}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            <span>Delete Account</span>
          </Button>
        </div>
      </Sheet>

      <Dialog
        open={purgeDialogOpen}
        onClose={() => setPurgeDialogOpen(false)}
        title="Delete account?"
        description="This permanently erases your workouts, sets, and nutrition history. Type DELETE to confirm."
        tone="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        loading={pending}
        onConfirm={() => {
          setPurgeError(null);
          startTransition(async () => {
            const res = await purgeAccountDataAction(purgeConfirm);
            if (res && !res.ok) setPurgeError(res.error);
          });
        }}
      >
        <Input
          label="Type DELETE"
          value={purgeConfirm}
          onChange={(e) => setPurgeConfirm(e.target.value)}
          error={purgeError ?? undefined}
        />
      </Dialog>

      <Toast message={toast} tone="success" onDismiss={() => setToast(null)} />
    </div>
  );
}
