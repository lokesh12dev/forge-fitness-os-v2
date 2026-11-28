# Review Loop

Run this before every design commit. Output one table at the end.

## Step 1: Lint check
Run: `cd /Users/m.lokesh/gymapp/app && npm run lint 2>&1 | tail -10`
Check for: raw hex values, rgb(), px font sizes, arbitrary Tailwind values outside tokens files.
Expected: 0 errors.

## Step 2: Typecheck
Run: `cd /Users/m.lokesh/gymapp/app && npm run typecheck 2>&1 | tail -10`
Expected: 0 errors.

## Step 3: Contrast check
Run: `cd /Users/m.lokesh/gymapp/app && npm run test:contrast 2>&1`
Verify every text/background pair meets WCAG AA (4.5:1 for body text, 3:1 for large text ≥18px bold).

## Step 4: Structure check (manual)
For each changed screen, verify:
- [ ] Exactly ONE h1 on the page (not counting modal/sheet titles)
- [ ] Exactly ONE primary button (variant="primary")
- [ ] Under ~40 words of text excluding user data
- [ ] No card inside a card (no nested bg-surface inside bg-surface)
- [ ] No borders on cards (`border border-*` grep)
- [ ] No hardcoded colour values

## Step 5: Accessibility check
- [ ] Every icon button has `aria-label`
- [ ] Every form input has a `<label>` or `aria-label`
- [ ] Focus ring visible at 2px, 2px offset, never covered by sticky bars
- [ ] All interactive elements ≥ 44×44px
- [ ] Every drag interaction has a tap/keyboard alternative
- [ ] Dialog/Sheet has `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap, Escape handler

## Step 6: Responsive check
- [ ] Works at 320px width (no horizontal scroll)
- [ ] Works at 200% text scale (`html { font-size: 200% }`)
- [ ] Bottom scroll areas have `pb-28` on mobile (tab bar clearance)
- [ ] Safe-area insets honoured (`pb-safe` or `env(safe-area-inset-bottom)`)

## Output Table Format
```
| # | Severity | Location | Finding | Fix |
|---|----------|----------|---------|-----|
| 1 | HIGH | home-client.tsx:142 | Hardcoded #30D158 green | Use --token-success |
| 2 | MED | list-group.tsx | Divider runs edge-to-edge | Add ml-5 inset |
| 3 | LOW | train/page.tsx | Helper subtitle text | Delete it |
```

**Fix all HIGH and MEDIUM before merging. List LOW items for the next pass.**

## Severity Guide
- **HIGH:** TypeScript error, broken accessibility (no label, broken focus trap, contrast < 3:1), data loss risk, localhost URL in code
- **MED:** Wrong token value, missing aria attribute, >44px missing, divider/radius/colour rule violation
- **LOW:** Helper text, minor spacing off-grid, could-be-better copy
