# Sterling — Design System Audit

*Scope: `src/app/components/` (feature components only; `src/app/components/ui/` shadcn primitives excluded). Theme files: `src/styles/theme.css`, `src/styles/fonts.css`.*

## Summary

**Feature components reviewed:** 18  |  **Issues found:** 9 categories  |  **Overall score:** 38 / 100

The single most important finding: **Sterling has two parallel design systems that never meet.** The shadcn token system defined in `theme.css` (`--primary`, `--background`, `--muted-foreground`, the `h1`–`h5` type scale in Lora, `--font-weight-medium`, the `--radius` tree) is fully present but used *only* inside `components/ui/`. Every feature screen bypasses it and reaches for arbitrary `text-[...]`, `bg-[#...]`, and inline `style={{ fontWeight: ... }}` values. As a result, the literal string `#030213` (the defined `--primary`) does not appear in a single feature file, while a green `#525a3f` — which is *not* a token — is reimplemented 109 times across 16 files as the de facto primary.

This is the class of inconsistency that makes a rebrand (like the GlutenGuard → Sterling rename) painful: there's no single place to change it.

---

## Priority Actions

1. **Define Sterling's real tokens in `theme.css`.** The current theme is still the default shadcn slate/ink theme. Overwrite `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, and `--border` with the values the app is actually using (`#525a3f`, `#6d7854`, `#846848`, `#fcf5e9`, `#da1e28`, `#dbcdbd`). Add custom tokens for the warm/cream surfaces that don't map cleanly to shadcn semantics.
2. **Collapse the cream duplicate.** `#fcf5e9` (41 uses) and `#FCF5E8` (21 uses) differ by one hex digit *and* case. They are the same intended color, split accidentally. This alone touches 13 files.
3. **Rip out arbitrary `text-[Npx]` and replace with a 5-stop type ramp.** 13 distinct pixel sizes (10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28) are currently in play.

---

## Inconsistencies in Spacing

### Screen-container padding — six+ variants for the same pattern

Every screen is built as `flex flex-col h-full` with a header strip, a scrollable body, and a footer. The padding on each of those slots varies widely:

| File | Header padding | Body padding | Notes |
|------|----------------|--------------|-------|
| `AllergyCard.tsx` | `px-4 pt-4` + `mb-6 pt-6` | `space-y-4` | Double-stacked `pt` (4 + 6) |
| `Bookmarks.tsx` | `px-4 pt-4 pb-3` | `px-4 pt-4 pb-24` | |
| `Profile.tsx` | `px-4 pt-6 pb-4` | `px-4 pt-8` | Header & body disagree |
| `ScanHistory.tsx` | `px-4 pt-6 pb-4` | `px-4 pb-24` | |
| `HelpAndSupport.tsx` | `px-4 pt-6 pb-4` | `px-4 pb-24` | |
| `EditCardPage.tsx` | `px-4 pt-10 pb-4` | `px-4 pt-6 pb-4` | `pt-10` is an outlier |
| `ScanReview.tsx` | `px-4 pt-4 pb-3 mt-4` | `px-4 pt-12 pb-6` | `pt-12` is a second outlier |
| `ScanResults.tsx` | `px-4 pt-4 pb-2` | `px-4 pb-3` | `pb-2` breaks the rhythm |
| `ContactRestaurant.tsx` | `px-4 pt-4 pb-3` | — | |
| `OnboardingQuestion.tsx` | `px-6 pt-6` | — | **Only screen using `px-6`** |
| `OnboardingCard.tsx` | `px-6 pt-6` | — | Also `px-6` |
| `ScanCamera.tsx` | `px-6 pb-10 pt-[max(1rem,env(safe-area-inset-top,0px))]` | — | The only component correctly handling the iOS safe area |

**Problem:** Roughly eight distinct screen-header paddings exist when there should be two — one for main app screens (`px-4 pt-6 pb-4` reads as the plurality) and one for onboarding modals (`px-6 pt-6`).

**Fix:** Extract a `<ScreenHeader />` and `<ScreenBody />` wrapper. Use `pt-[max(1.5rem,env(safe-area-inset-top))]` at the top of every screen, not just `ScanCamera`. Right now every other screen will have its title collide with the notch on iPhone.

### Bottom-action footer padding

Footer paddings vary between `pb-8 pt-4`, `py-3`, `pb-6 pt-4`, and `px-4 py-3`. These are all "the row of CTAs at the bottom of the screen" — pick one.

### Inline spacing on stacked content

Vertical rhythm between cards and sections uses `space-y-2`, `space-y-3`, `space-y-4`, `mb-2`, `mb-3`, `mb-6`, `mb-8`, `gap-2`, `gap-3` — all valid Tailwind scale values, but applied inconsistently to the same semantic role (the gap between two stacked cards is variably 8 px, 12 px, or 16 px). Settle on a 3-stop rhythm: tight (`space-y-2`), default (`space-y-3`), loose (`space-y-6`).

Arbitrary spacing is otherwise clean — only one `p-[...]` value exists in the codebase (`pt-[max(1rem,env(safe-area-inset-top,0px))]`), so the Tailwind scale is being respected for spacing. The problem is *which scale stop* gets chosen, not ad-hoc values.

---

## Inconsistencies in Sizing — Typography

### Thirteen pixel sizes, zero tokens

| `text-[Npx]` | Uses | Files | Likely semantic role |
|---|---|---|---|
| 10 | 4 | 2 | Micro-label |
| 11 | 20 | 7 | Tab label / caption |
| 12 | 37 | 10 | Caption / metadata |
| 13 | 61 | 14 | Small body |
| 14 | 65 | 15 | **Default body** |
| 15 | 36 | 12 | Body-emphasis |
| 16 | 20 | 8 | Lead |
| 17 | 2 | 1 | *Orphan* — collapse to 16 or 18 |
| 18 | 4 | 4 | Lead-large / Subtitle |
| 20 | 13 | 9 | Section head |
| 22 | 1 | 1 | *Orphan* — collapse to 20 or 24 |
| 24 | 6 | 5 | Page title |
| 28 | 2 | 2 | Display |

**Five consecutive body-copy sizes (12/13/14/15/16) are in active use.** No human designer intended to ship five of them. Recommend collapsing to a five-stop ramp: `caption (11) / body-sm (13) / body (14) / lead (16) / title (20) / display (24)`.

### The h1–h5 ramp is defined and never used

`theme.css` defines an elegant Lora serif type scale (3.366 rem / 2.525 rem / 1.894 rem / 1.421 rem / 1.066 rem). Zero feature components use `<h1>`-`<h5>` with default styling; every heading is overridden with arbitrary pixel sizes and `style={{ fontWeight: 700 }}`. **The serif display font only ever renders through shadcn components** — which is to say, almost never. If Lora is meant to be Sterling's brand font, it's nearly invisible in the shipped UI.

### Two-and-a-half font-weight systems

Feature components mix three ways to set weight:

- Tailwind utilities: `font-medium`, `font-semibold`, `font-bold` — 27 occurrences.
- Inline styles: `style={{ fontWeight: 500 | 600 | 700 }}` — 87 occurrences across 13 files.
- CSS custom properties: `--font-weight-medium: 500`, `--font-weight-normal: 400` are defined in `theme.css` and never referenced anywhere.

`AllergyCard.tsx` alone uses all three techniques within one component. Pick one (Tailwind utilities) and delete the rest.

### Line height

`leading-tight`, `leading-snug`, `leading-relaxed`, and bare (1.5 default) all appear. Only three actual line-heights are needed: tight for headings, normal for body, relaxed for long-form copy. Current usage is roughly random.

---

## Inconsistencies in Sizing — Components

### Border-radius scale has too many stops

| Token | Uses | Apparent role |
|---|---|---|
| `rounded-lg` | 77 | Cards, buttons, inputs |
| `rounded-full` | 60 | Avatars, pills, progress bars |
| `rounded-2xl` | 17 | Accordion shell |
| `rounded-md` | 14 | Small pills, segmented control |
| `rounded-xl` | 8 | Photo thumbnails |

Five radii for what look like three roles: chip/pill, surface, and avatar. `ScanResults.tsx` wraps the same "accordion section" in `rounded-2xl` but the menu items inside use `rounded`/`rounded-lg` — the nesting reads inconsistently. Collapse to `radius-sm` (pills), `radius-md` (cards/buttons/inputs — currently `rounded-lg`), `radius-full` (avatars).

### Icon sizes

Lucide icons are rendered at sizes `14, 16, 18, 20, 22`. The bottom-tab icon is `22` (an odd number) while the header back-arrow is `20`. Pick a 3-stop set: 16 / 20 / 24.

### Tap targets

Buttons range from `py-1` (bottom-tabs, 28 px total target) to `py-3.5` (onboarding CTA, 56 px). Several buttons — the language-chip and the "Edit my card" link in `AllergyCard.tsx` — land around 32 px, which is below the 44 px minimum recommended for touch. Formalize a tap-target token and enforce a minimum.

---

## Inconsistencies in Color

### The `#fcf5e9` / `#FCF5E8` split

The most literal duplicate in the codebase. Same color, two spellings, split across card backgrounds and hover states. 62 total uses across 13 files — concentrate them into one `--color-surface-cream` token.

### Four browns for "muted text"

`#846848` (66 uses) is the plurality muted brown. `#a4825b` is used for placeholders, `#b79b7b` for radio/checkbox borders, `#6b5530` for captions on warning banners. Four shades of tan that do not map to distinct semantic roles. Consolidate to one `--muted-foreground` and one `--color-border-muted`.

### Three destructive reds

`#da1e28` (11 uses) is the primary destructive. `#d4183d` (2 uses — note this is the *shadcn default* destructive, so it's slipping through where someone forgot to swap it) and `#9b1c1c` (1 use) are near-identical duplicates. Delete the latter two.

### Two "selected-state green tints"

`#f3f5f0` (17 uses) and `#e7eae1` (15 uses) fill the exact same role — "light green background for selected chip/card." `Profile.tsx` uses both within a single render tree. Pick one.

### Four golds for warning text

`#fac905`, `#967903`, `#c8a104`, `#92700c`. `#fac905` is the icon fill; the other three are all "text on yellow" variants. One `--color-warning` + one `--color-warning-foreground` covers this.

### Orphan blue

`#2563eb` appears exactly once, in `ExploreMap.tsx`. It's not in Sterling's palette at all — it's Tailwind's default blue-600. Likely a stray link color. Remove it or tokenize it.

### Shadcn semantic tokens are still default

`theme.css` ships with `--primary: #030213` (near-black) and `--destructive: #d4183d` — the default shadcn/ui starter values. Neither matches Sterling's actual green-forward identity. This means any future `<Button>` or `<Badge>` dropped in from the shadcn library will render in the wrong brand colors until these tokens are overwritten.

---

## Naming & Convention

| Issue | Where | Recommendation |
|---|---|---|
| File/repo named `glutenguard`, app string named `Sterling` | Every file path, README | Rename repo or document the alias in README so new contributors aren't confused. |
| Feature components use arbitrary Tailwind values; shadcn components use token names | All feature files vs. `/ui/` | Migrate feature components to token names as tokens are added. |
| `AllergyCard` embeds 90 lines of i18n string data | `AllergyCard.tsx` | Extract to `src/app/locales/allergyCard.ts`. |
| Radio/checkbox re-implemented as bespoke `<div>`s instead of using `ui/radio-group` and `ui/checkbox` | `OnboardingQuestion.tsx` | Use the shadcn primitives — otherwise accessibility (ARIA, keyboard) is missing. |
| Inline badge styling via `style={{ background, color }}` with a hardcoded map | `ScanResults.tsx` (`Tag` function) | Convert `Tag` to use `<Badge>` with `variant="low-risk" / "ask-first" / "high-risk"`. |

---

## Token Coverage

| Category | Defined in theme.css | Actually used in features | Hardcoded occurrences |
|---|---|---|---|
| Colors (semantic) | 18 tokens | 0 feature uses of `primary`/`secondary`/`muted`/`accent` | 515 hex literals across 19 files |
| Typography scale | `h1`–`h5` Lora ramp | 0 feature uses | 271 arbitrary `text-[Npx]` values |
| Spacing | Tailwind defaults | Tailwind defaults | 1 arbitrary `p-[...]` value (safe-area) |
| Border radius | `sm / md / lg / xl` | Used — but 5 stops in play | 0 arbitrary `rounded-[...]` |
| Font weight | `--font-weight-medium: 500`, `--font-weight-normal: 400` | 0 uses (both Tailwind utilities and inline styles used instead) | 87 inline `fontWeight:` assignments |

**Token coverage overall: ~15 %.** Spacing and radius are respected; color, typography, and weight are not.

---

## Component Completeness

| Component | States | Variants | Docs | Score |
|---|---|---|---|---|
| Primary CTA (green) | Default / Disabled only | Single size | None | 4 / 10 |
| Secondary outline button | Default only | 1 | None | 3 / 10 |
| Tag / Badge (safety) | Default only, no hover | 3 (Low Risk / Ask First / Avoid) | Inline map in `ScanResults.tsx` | 3 / 10 |
| Input / Textarea | Default / Focus | 1 | None | 5 / 10 |
| Radio option card | Default / Selected | 1 | None (bespoke) | 4 / 10 |
| Checkbox option card | Default / Selected | 1 | None (bespoke) | 4 / 10 |
| Accordion section | Open / Closed | 1 | None | 5 / 10 |
| Bottom tab | Active / Inactive | — | None | 6 / 10 |
| Allergy card row | Default | 1 | None | 4 / 10 |

No component has a documented loading, error, or pressed state. Disabled is handled with `disabled:opacity-40` on a single button; everywhere else, "disabled" isn't modeled.

---

## What to fix first — the 80 / 20 list

1. Overwrite the shadcn semantic tokens in `theme.css` with Sterling's real values. One edit, affects the entire `/ui/` library retroactively.
2. Find-and-replace `#FCF5E8` → `#fcf5e9` across the codebase. One commit.
3. Extract `<PrimaryButton>`, `<SecondaryButton>`, `<ScreenHeader>`, and `<Tag>` components. These four components account for the majority of the repeated arbitrary-value Tailwind classes.
4. Build a five-stop type ramp in `theme.css` and replace arbitrary `text-[Npx]` with token classes. Collapse 13 sizes to 5.
5. Delete inline `style={{ fontWeight: ... }}` and use `font-medium` / `font-semibold` / `font-bold` everywhere.
6. Add `pt-[max(1.5rem,env(safe-area-inset-top))]` to the shared `<ScreenHeader>` — fixes notch collisions on every main screen at once.

Fixing #1, #2, and #3 alone would eliminate roughly 60 % of the hardcoded values flagged in this audit.
