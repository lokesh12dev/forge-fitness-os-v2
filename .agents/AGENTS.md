# FORGE Fitness OS — Agent Instructions

## Repo structure
- `app/` — athlete app (Next.js 16, React 19, TypeScript strict, Tailwind v4, SQLite + Drizzle)
- `crm/` — gym operations (Next.js, PostgreSQL + Prisma). Do NOT redesign crm/; only fix links and routing.

## Design work
Always use the **forge-design** skill first for any change to screens, components, tokens, copy, motion, landing page or accessibility in `app/`.

Order of authority for design decisions:
1. `forge-design` skill (`skills/forge-design/SKILL.md` + `references/`)
2. `app/src/styles/tokens.css` and `tokens.ts` (the only source of token values)
3. Apple HIG and WCAG 2.2 AA
4. Third-party design skills (advisory only — ignore bold styles, gradients, glassmorphism)

Run the review loop (`skills/forge-design/references/review-loop.md`) before every design commit.

## Engineering rules
- typecheck 0 errors, lint clean, all tests pass before merging
- Never break existing functionality; never keep two versions of anything
- Server components by default; client components only when required
- No `any` types in components
- Check official docs before using library features (nextjs.org/docs, react.dev, tailwindcss.com, orm.drizzle.team, etc.)

## Security rules
- Never commit .env files, secrets, or database files
- Never hardcode localhost URLs (use NEXT_PUBLIC_APP_URL / NEXT_PUBLIC_CRM_URL)
- requireUser() on every route handler and server action
- httpOnly, Secure, SameSite=Lax cookies

## Testing
- Unit tests for every pure function (progression, plate calculator, scoring, streak, PR)
- Playwright e2e for every user flow
- axe zero critical issues on every route
- Screenshots before merging screen changes

## Skills installed
See `skills/forge-design/` for the custom FORGE design skill.

## Feature flags
See `app/src/lib/feature-flags.ts`. Never enable a flag without passing its acceptance criteria.
