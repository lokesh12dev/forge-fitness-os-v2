# FORGE Copy Rules

## Principles
- Titles: 1–2 words. No taglines, no eyebrows, no helper text.
- Buttons: single verbs only — Start, Done, Add, Save, Share, Resume, Edit, Remove.
- Numbers over sentences: "52 min" not "Session duration is 52 minutes".
- Under ~40 words of text per screen, excluding user data.
- Plain English. No jargon, no emoji in UI chrome (data only), no exclamation marks.

## Formatting
- Units with a thin space: "52 min", "142 kg", "2,400 kcal".
- Numbers with `Intl.NumberFormat('en-IN')` for Indian locale grouping.
- Dates: "3 Nov" (short), "Mon 3 Nov" (with day), never "11/03/2026".

## States
- **Empty state:** one friendly line + one button. Example: "No workouts yet · Start"
- **Error:** what happened + what to do, one sentence. Example: "Could not save · Try again"
- **Loading:** skeleton only, no spinner text
- **Success:** brief, disappears after 2s. Example: "Set logged"

## Trust copy (nutrition & form check)
- Source labels: "(IFCT)", "(IOM)", "(estimated)", "(you entered)"  
- Photo logging: "Does this look right?" before anything saves
- Form check: "Runs on this device. Nothing leaves your phone." — once, in small text.
- Guidance: "General guidance, not medical advice." — in Data and privacy only.

## Localisation
- Externalise ALL strings (even "Today", "Start", "kg") for Hindi and Tamil.
- Indian portion names first: katori, roti, cup, piece, tbsp — with grams in parentheses.
- Regional food names take priority over generic English names.
- Never show "g" alone for Indian portions — always "1 katori (150g)".

## Prohibited words
"Amazing", "Powerful", "Unlock", "Journey", "Crush", "Beast", "Level up", "Boost", "Supercharge", "Revolutionary", "Seamlessly", "Effortlessly", emoji in nav/buttons.
