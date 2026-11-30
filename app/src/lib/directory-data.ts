export const directoryTypes = {
  gym: "Gym",
  studio: "Studio",
  womens_only: "Women-only gym",
  coached_outdoor: "Outdoor turf",
  coached_group: "Group training",
  equipment_store: "Equipment showroom",
  historical: "Historic listing",
} as const;

export const localities = [
  "Thoraipakkam", "Sholinganallur", "Palavakkam", "Kottivakkam", "Thiruvanmiyur",
  "Adyar", "Besant Nagar", "Anna Nagar", "T. Nagar", "Velachery", "Nungambakkam", "OMR", "ECR",
] as const;

export const chennaiCenter = { lat: 13.0674, lng: 80.2376 };

export type Coordinates = { lat: number; lng: number };
export type DirectoryGeocode = Coordinates & {
  source: "nominatim";
  date: string;
  precision: "address" | "approximate";
  osmType: string;
  osmId: number;
};

export type DirectoryRecord = {
  id: string;
  slug: string;
  name: string;
  listingType: keyof typeof directoryTypes;
  area: string;
  region: "OMR" | "ECR" | null;
  address: string;
  hours: {
    text: string;
    source: string;
    reliableSchedule: { days: "daily" | "weekday" | "sun"; opens: string; closes: string }[];
    conflict: boolean;
  };
  phone: string | null;
  status: "directory" | "historical_listing" | "unverified";
  locationStatus: "pending" | "unconfirmed";
  pricing: { basis: "BRANCH" | "3P" | "EDITORIAL" | "SNAPSHOT"; source: string; label: string; inr: number }[];
  pricingNote: string | null;
  facilities: string | null;
  caveat: string | null;
  asOf: string;
};

export const priceSources = {
  BRANCH: "Branch rate",
  "3P": "Advertised rate",
  EDITORIAL: "Editorial rate",
  SNAPSHOT: "Pass snapshot",
};

export const directoryPath = (slug: string) => `/gyms/chennai/${slug}`;

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", weekday: "short", hourCycle: "h23", hour: "2-digit", minute: "2-digit",
});
const asOf = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
});

export function directoryAsOf(record: DirectoryRecord) {
  return `as of ${asOf.format(new Date(record.asOf))}`;
}

export function isOpenNow(record: DirectoryRecord, now = new Date()) {
  if (record.status !== "directory" || record.listingType === "equipment_store" || record.hours.conflict) return false;
  const parts = clock.formatToParts(now);
  const value = (type: "weekday" | "hour" | "minute") => parts.find((part) => part.type === type)?.value;
  const sunday = value("weekday") === "Sun";
  const local = `${value("hour")}:${value("minute")}`;
  return record.hours.reliableSchedule.some(({ days, opens, closes }) =>
    (days === "daily" || (days === "sun" ? sunday : !sunday)) && opens <= local && local < closes,
  );
}

export function directoryPrices(record: DirectoryRecord) {
  if (!record.hours.reliableSchedule.length || record.hours.conflict || record.status !== "directory") return [];
  return record.pricing.filter(({ basis, label }) => basis !== "SNAPSHOT" && label !== "Registration");
}

export function directions({ lat, lng }: Coordinates) {
  return {
    osm: `https://www.openstreetmap.org/directions?to=${lat},${lng}`,
    google: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
  };
}

export function distanceKm(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  const halfChord = Math.sin((a.lat - b.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lng - b.lng) * rad / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(halfChord)));
}
