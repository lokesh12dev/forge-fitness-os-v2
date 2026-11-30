export function MapAttribution() {
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-4 bg-canvas px-3 text-[length:var(--font-caption-size)] text-fg-secondary">
      <a href="https://www.openstreetmap.org/copyright" className="inline-flex min-h-11 items-center underline underline-offset-2">
        © OpenStreetMap contributors · ODbL
      </a>
      <a href="https://www.openstreetmap.org/fixthemap" className="inline-flex min-h-11 items-center underline underline-offset-2">
        Report map issue
      </a>
    </div>
  );
}
