# FORGE Design Checklist (Part D Enforcement)

Every screen must pass all items below in both Dark (default) and Light modes at `390x844` (mobile) and `1440x900` (desktop):

1. **Copy Budget (D1):** Screen title <= 3 words, buttons <= 2 words (verb-first), helper lines <= 12 words. No filler greetings, no exclamation marks, no UI-chrome emoji.
2. **Few Boxes (D2):** Max 3 grouped blocks per client viewport. No cards inside cards. No borders + shadows combined. Grouped inset lists (`ListGroup`/`ListRow`) for settings/menus.
3. **Spacing & Targets (D3):** 4/8pt grid, 20px mobile / 32px tablet+ page padding, 32px section gap, >= 44x44px touch targets.
4. **Typography (D4):** Inter (`400`, `500`, `600`) only, tabular numerals on metrics, max 2 text colours (`primary`, `secondary`).
5. **No Confusion (D5):** Exactly ONE primary filled button per screen. Clear empty states with one action.
6. **Navigation (D6):** Exactly 5 bottom tabs (`Today`, `Train`, `Eat`, `Progress`, `You`) + persistent top-right Chat icon with unread badge. Core actions <= 3 taps deep.
7. **Tokens Only (D8):** Forge Ember `#FF5A1F` accent; Dark `#000000`/`#0F0F10`/`#1C1C1E`/`#2C2C2E`; Light `#FFFFFF`/`#F5F5F7`/`#FFFFFF`/`#E5E5EA`. WCAG 2.2 AA contrast verified.
