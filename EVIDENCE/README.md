# Verification evidence

- Build `f543d90`, Vercel Preview in the owner project, checked on
  30 November 2026. Subsequent verification commits only change test code and
  reports. [Protected preview](https://forge-fitness-os-v2-5sj5-k7labsfsl-lokesh-online.vercel.app/gyms)
- [Marketplace Playwright output](marketplace-playwright.txt) and
  [sign-in and image recovery output](surface-playwright.txt) are from real
  Chromium sessions against the protected deployment. The directory content
  is sourced public data. The eight demo listings are synthetic fixtures.
- The deployed-browser folder contains 49 workspace-local screenshots from
  the deployed run, including a screenshot for each directory listing, both
  sign-in screens in four viewport and theme combinations, and selected
  marketplace states. Representative screenshots are committed with this index.
- The blocked-tile, denied-location, disabled-WebGL and blocked-image scenarios
  intentionally inject failures. Some design screenshots substitute a
  transparent OSM tile fixture to avoid repeated external tile requests.
- [Gallery contact sheet](demo-gallery-contact-sheet.webp) shows the exact
  forty delivered stills, five angles per gym. Headless rendering used
  Chromium and SwiftShader. It is a visual asset check. Device FPS, lighting
  fidelity and live context recovery still require separate measurement.
- [Evidence for R-A1](R-A1/playwright.txt),
  [D-MAP4](D-MAP4/playwright.txt),
  [D-DIR1](D-DIR1/playwright.txt),
  [D-DIR2](D-DIR2/playwright.txt) and
  [D-DIR3](D-DIR3/source-validation.txt).

- [Fresh-clone verification](fresh-clone.txt) is from a production-mode local
  build at `1625061` with a fresh npm install and temporary SQLite data. It
  passed 23 Chromium tests, 267 app unit tests and 104 contrast checks.
- [Negative gate fixtures](quality-gate-fixtures.txt) prove that unsupported
  packages, unfinished public copy and dead hash links trip their checks.
