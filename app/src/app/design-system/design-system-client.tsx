"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Dumbbell,
  Flame,
  Plus,
  Settings,
  Sun,
  User,
  Utensils,
} from "lucide-react";
import {
  Button,
  ChartFrame,
  Dialog,
  EmptyState,
  IconButton,
  Input,
  ListGroup,
  ListRow,
  Ring,
  SegmentedControl,
  Sheet,
  Sidebar,
  SkeletonRow,
  Stepper,
  TabBar,
  Toast,
  Toggle,
} from "@/components/ui";

export function DesignSystemClient() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [segment, setSegment] = useState<"today" | "add" | "plan">("today");
  const [weightKg, setWeightKg] = useState(142.5);
  const [haptics, setHaptics] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [setNote, setSetNote] = useState("");

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-theme", theme);
    html.style.colorScheme = theme;
    if (highContrast) html.setAttribute("data-contrast", "more");
    else html.removeAttribute("data-contrast");
    if (largeText) html.setAttribute("data-text-scale", "large");
    else html.removeAttribute("data-text-scale");
  }, [theme, highContrast, largeText]);

  const navItems = [
    { id: "today", label: "Today", href: "#typography", icon: Flame, active: true },
    { id: "train", label: "Train", href: "#controls", icon: Dumbbell },
    { id: "eat", label: "Eat", href: "#rings", icon: Utensils },
    { id: "progress", label: "Progress", href: "#lists", icon: BarChart3 },
    { id: "you", label: "You", href: "#overlays", icon: User },
  ] as const;

  return (
    <div className="min-h-screen bg-canvas text-fg md:flex">
      <Sidebar
        header={
          <p className="text-[length:var(--font-heading-size)] font-semibold tracking-[var(--font-heading-tracking)] text-fg">
            FORGE
          </p>
        }
        items={navItems}
        footer={
          <p className="px-3 text-[length:var(--font-caption-size)] text-fg-secondary">
            Apple System Specimen
          </p>
        }
      />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-10 px-5 py-8 pb-28 md:px-6 md:py-10">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
              Design System
            </h1>
            <SegmentedControl
              label="Color Theme"
              value={theme}
              onChange={(next) => setTheme(next)}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark OLED" },
              ]}
            />
          </div>

          <ListGroup title="Display & Accessibility">
            <ListRow
              title="High Contrast"
              subtitle="Stronger dividers and AA+ enhanced accents"
              leading={<Sun className="size-5" aria-hidden="true" />}
              trailing={
                <Toggle
                  label="Enable high contrast"
                  checked={highContrast}
                  onChange={setHighContrast}
                  className="gap-0 [&>div:first-child]:sr-only"
                />
              }
            />
            <ListRow
              title="Large Text"
              subtitle="Scales rem root for enhanced readability"
              leading={<Activity className="size-5" aria-hidden="true" />}
              trailing={
                <Toggle
                  label="Enable large text"
                  checked={largeText}
                  onChange={setLargeText}
                  className="gap-0 [&>div:first-child]:sr-only"
                />
              }
            />
          </ListGroup>
        </header>

        <section id="typography" className="space-y-4">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
            Typography
          </h2>
          <div className="space-y-5 rounded-[var(--radius-card)] bg-surface p-6">
            <p className="tabular-nums text-[length:var(--font-display-size)] font-bold leading-[var(--font-display-leading)] tracking-[var(--font-display-tracking)] text-fg">
              142.5 kg
            </p>
            <p className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
              Title 34 · Back Squat
            </p>
            <p className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
              Heading 22 · Push Hypertrophy
            </p>
            <p className="text-[length:var(--font-body-size)] leading-[var(--font-body-leading)] text-fg">
              Body 17 · Primary text reads crisp in both bright gyms and OLED dark sessions.
            </p>
            <p className="text-[length:var(--font-caption-size)] leading-[var(--font-caption-leading)] text-fg-secondary">
              Caption 13 · Secondary context · भारत (७२ किग्रा) · தமிழ் (1,850 kcal)
            </p>
          </div>
        </section>

        <section id="controls" className="space-y-4">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
            Controls
          </h2>
          <div className="space-y-6 rounded-[var(--radius-card)] bg-surface p-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" onClick={() => setToastMsg("Set logged")}>
                Start
              </Button>
              <Button variant="secondary" onClick={() => setToastMsg("Saved")}>
                Done
              </Button>
              <Button variant="ghost" onClick={() => setToastMsg("Added")}>
                Add
              </Button>
              <Button variant="danger" onClick={() => setDialogOpen(true)}>
                Delete
              </Button>
              <IconButton aria-label="Quick add item" variant="accent" onClick={() => setToastMsg("Quick added")}>
                <Plus className="size-5" aria-hidden="true" />
              </IconButton>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <Stepper
                label="Working weight"
                value={weightKg}
                step={2.5}
                min={0}
                max={400}
                unit="kg"
                onChange={setWeightKg}
              />

              <SegmentedControl
                label="Nutrition tabs"
                value={segment}
                onChange={setSegment}
                options={[
                  { value: "today", label: "Today" },
                  { value: "add", label: "Add" },
                  { value: "plan", label: "Plan" },
                ]}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Exercise note"
                placeholder="Pause 1s in hole"
                value={setNote}
                onChange={(e) => setSetNote(e.target.value)}
                hint="Stored locally until synced"
              />
              <Input
                label="Validation state"
                defaultValue="999"
                error="Enter weight between 0 and 500 kg"
              />
            </div>

            <Toggle
              label="Haptic feedback"
              description="Subtle tap on Android browsers when supported"
              checked={haptics}
              onChange={setHaptics}
            />
          </div>
        </section>

        <section id="rings" className="space-y-4">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
            Rings & Charts
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex items-center justify-around rounded-[var(--radius-card)] bg-surface p-6">
              <Ring value={1920} max={2400} label="Calories" centerValue="1,920" centerUnit="kcal" tone="accent" />
              <Ring value={148} max={170} label="Protein" centerValue="148" centerUnit="g" tone="success" />
            </div>

            <ChartFrame title="Bench e1RM" value="142" unit="kg" delta="+4.5 kg" deltaTone="success">
              <div className="flex h-20 items-end gap-2">
                {[52, 60, 66, 72, 78, 86].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md bg-accent-fill/85"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </ChartFrame>
          </div>
        </section>

        <section id="lists" className="space-y-4">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
            Grouped Lists & States
          </h2>
          <ListGroup title="Preferences" footer="Changes sync automatically.">
            <ListRow
              title="Notifications"
              subtitle="Rest timer and streak reminders"
              leading={<Bell className="size-5" aria-hidden="true" />}
              chevron
              onClick={() => setSheetOpen(true)}
            />
            <ListRow
              title="Account Settings"
              trailing="Signed in"
              leading={<Settings className="size-5" aria-hidden="true" />}
              chevron
              onClick={() => setToastMsg("Opened settings row")}
            />
          </ListGroup>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-[var(--radius-card)] bg-surface py-2">
              <SkeletonRow />
              <SkeletonRow />
            </div>
            <EmptyState
              icon={<Dumbbell className="size-5" aria-hidden="true" />}
              title="No sessions yet"
              line="Pick a split and log your first set."
              actionLabel="Start"
              onAction={() => setToastMsg("Started workout")}
            />
          </div>
        </section>

        <section id="overlays" className="space-y-4">
          <h2 className="text-[length:var(--font-heading-size)] font-semibold leading-[var(--font-heading-leading)] tracking-[var(--font-heading-tracking)] text-fg">
            Sheets & Dialogs
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => setSheetOpen(true)}>
              Open Sheet
            </Button>
            <Button variant="secondary" onClick={() => setDialogOpen(true)}>
              Open Dialog
            </Button>
          </div>
        </section>
      </main>

      <TabBar items={navItems} />

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Rest Timer">
        <div className="space-y-5">
          <p className="tabular-nums text-[length:var(--font-display-size)] font-bold leading-[var(--font-display-leading)] tracking-[var(--font-display-tracking)] text-fg">
            01:30
          </p>
          <p className="text-[length:var(--font-body-size)] text-fg-secondary">
            Next up: Incline Dumbbell Press · 38 kg
          </p>
          <Button fullWidth variant="primary" onClick={() => setSheetOpen(false)}>
            Skip
          </Button>
        </div>
      </Sheet>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Delete session?"
        description="This removes logged sets and updates your personal records."
        tone="danger"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={() => {
          setDialogOpen(false);
          setToastMsg("Session deleted");
        }}
      />

      <Toast message={toastMsg} tone="success" onDismiss={() => setToastMsg(null)} />
    </div>
  );
}
