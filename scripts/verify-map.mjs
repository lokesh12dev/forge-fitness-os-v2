import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) => JSON.parse(readFileSync(new URL(`../docs/data/${name}.json`, import.meta.url), "utf8"));
const directory = read("directory-source");
const points = read("directory-geocodes");
const candidates = Object.values(read("directory-geocode-candidates"));
const inChennai = ({ lat, lng }) => typeof lat === "number" && typeof lng === "number"
  && lat >= 12.8 && lat <= 13.25 && lng >= 80.1 && lng <= 80.35;

assert.equal(directory.length, 28);
assert.equal(Object.keys(points).length, directory.filter((row) => row.locationStatus !== "unconfirmed").length);
for (const row of directory) {
  const point = points[row.id];
  if (row.locationStatus === "unconfirmed") {
    assert.equal(point, undefined, row.name);
    continue;
  }
  assert.ok(inChennai(point), row.name);
  assert.equal(point.source, "nominatim", row.name);
  assert.equal(point.precision, "approximate", row.name);
  assert.match(point.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(candidates.some(({ date, source, candidates: matches }) => date === point.date && source === point.source
    && matches.some(({ osmId, osmType, lat, lng }) => osmId === point.osmId && osmType === point.osmType
      && lat === point.lat && lng === point.lng)), row.name);
}
console.log(`Verified ${Object.keys(points).length} sourced coordinates and ${directory.length - Object.keys(points).length} unconfirmed records.`);
