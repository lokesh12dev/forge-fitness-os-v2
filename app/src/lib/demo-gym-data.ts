import type { DemoGymId } from "@/components/demo-gym/layouts";

export type DemoGym = {
  id: DemoGymId;
  name: string;
  area: string;
  region: "OMR" | "ECR";
  lat: number;
  lng: number;
  description: string;
  hours: string;
  womenHours: string | null;
  amenities: string[];
  ambience: string[];
  crowd: [number, number, number];
  staff: [string, string, string, string][];
  classes: [string, string, string][];
  memberships: [number, number, number];
  capacity: number;
};

export const demoPlans = [
  { name: "Day pass", total: 299, time: "One visit" },
  { name: "1:1 trial", total: 499, time: "One session" },
  { name: "Trainer pack", total: 7500, time: "12 sessions" },
  { name: "Trainer pack", total: 13500, time: "24 sessions" },
  { name: "Couple pack", total: 12000, time: "12 sessions" },
  { name: "Lean Cut", total: 11999, time: "8 weeks · 3 sessions a week" },
  { name: "Strength & Recomp", total: 16999, time: "12 weeks · 3 sessions a week" },
  { name: "Complete Athlete", total: 22999, time: "16 weeks · 4 sessions a week" },
] as const;

export function demoMarketplaceEnabled() {
  return process.env.DEMO_MODE === "true" && process.env.VERCEL_ENV !== "production";
}

export const demoGymPath = (id: DemoGymId) => `/gyms/chennai/${id}`;
