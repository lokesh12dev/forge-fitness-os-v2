import { readFile, mkdir, writeFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";

const records = JSON.parse(await readFile(new URL("../docs/data/directory-source.json", import.meta.url), "utf8"));
const output = new URL("../docs/data/directory-geocode-candidates.json", import.meta.url);
const data = {};
try {
  Object.assign(data, JSON.parse(await readFile(output, "utf8")));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const userAgent = process.env.FORGE_GEOCODER_USER_AGENT;
if (!userAgent || !userAgent.startsWith("FORGE Fitness OS/") || !userAgent.includes("https://")) {
  throw new Error("Set FORGE_GEOCODER_USER_AGENT to FORGE Fitness OS/<version> (+https://<maintainer URL>).");
}
const endpoint = new URL(process.env.FORGE_GEOCODER_URL || "https://nominatim.openstreetmap.org/search");
if (endpoint.protocol !== "https:") throw new Error("The Nominatim endpoint must use HTTPS.");
const inChennai = (lat, lng) => lat >= 12.8 && lat <= 13.25 && lng >= 80.1 && lng <= 80.35;

await mkdir(new URL("../docs/data/", import.meta.url), { recursive: true });
async function search(query) {
  if (Object.hasOwn(data, query)) return;
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ q: query, format: "jsonv2", limit: "3", countrycodes: "in" });
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent, "Accept-Language": "en" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Nominatim returned ${response.status}. Retained completed lookups.`);
  const results = await response.json();
  data[query] = {
    date: new Date().toISOString().slice(0, 10),
    source: "nominatim",
    candidates: results.flatMap((result) => {
      const lat = Number(result.lat);
      const lng = Number(result.lon);
      if (!inChennai(lat, lng)) return [];
      return [{ lat, lng, label: result.display_name, category: result.category, type: result.type, osmType: result.osm_type, osmId: result.osm_id }];
    }),
  };
  await writeFile(output, JSON.stringify(data, null, 2) + "\n");
  await setTimeout(1150);
}

for (const record of records.filter(({ locationStatus }) => locationStatus !== "unconfirmed")) {
  await search(`${record.name}, ${record.address}, ${record.area}, Chennai, India`);
}
for (const area of new Set(records.filter(({ locationStatus }) => locationStatus !== "unconfirmed").map(
  ({ area }) => area.replace(/\s+(?:ECR|OMR|Tower Metro)$|\s+\([^)]*\)$/u, ""),
))) {
  await search(`${area}, Chennai, India`);
}
console.log(`Cached ${Object.keys(data).length} address and locality lookups. Review before publishing.`);
