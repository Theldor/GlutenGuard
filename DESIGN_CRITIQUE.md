# Design Critique: GlutenGuard (Sterling)

**Focus:** Consistency  
**Stage:** Implementation review (codebase audit)  
**Date:** April 20, 2026

---

## Overall Impression

Sterling has a strong, warm visual identity — the earthy olive/gold/red palette communicates food safety risk levels intuitively, and the Lora + Geist type pairing gives it a refined but approachable personality. The biggest opportunity is closing the gap between the **design tokens defined in `theme.css`** and the **actual values hardcoded across components**, which creates a "two systems" problem that will compound as the project grows.

---

## Consistency Audit

### 1. Color System: Two Palettes in Conflict

This is the most significant consistency issue in the project. `theme.css` defines a full set of CSS custom properties (shadcn/ui defaults: `--primary: #030213`, `--destructive: #d4183d`, etc.), but **almost no component actually uses them**. Instead, components hardcode a completely separate palette inline:

| Token in theme.css | Actual value used in components | Gap |
|---|---|---|
| `--primary: #030213` (near-black) | `bg-[#525a3f]` (olive green) used as primary action color | These are two different colors serving the "primary" role |
| `--destructive: #d4183d` | `#DA1E28` used for High Risk tags | Similar but not identical reds |
| `--border: rgba(0,0,0,0.1)` | `border-[#dbcdbd]` used everywhere | Warm beige vs. transparent black — completely different |
| `--input-background: #f3f3f5` | `bg-[#F2F2F2]` in chat, `bg-[#F9F9F9]` in forms | Three different "subtle gray" values |
| `--muted: #ececf0` | `bg-[#f3f5f0]` as neutral badge bg | Cool gray vs. warm sage |

**Impact:** If anyone updates `theme.css` expecting it to propagate, nothing will change. The shadcn/ui components (`button.tsx`, `card.tsx`, etc.) reference the CSS variables, but your custom feature components bypass them entirely. This means the 47 shadcn/ui primitives live in a different visual universe from your actual screens.

**Recommendation:** Define your real palette as CSS custom properties (e.g. `--sterling-olive`, `--sterling-gold`, `--sterling-red`, `--sterling-border`) and reference them via Tailwind's theme config. Or update the existing shadcn variables to match your actual values. Either way, one source of truth.

### 2. Typography: Inline Overrides Undermine the Type Scale

You've defined a thoughtful type scale in `theme.css` — Lora at 700 for h1–h5 with a clear progression (3.366rem → 1.066rem). But components frequently override it:

| Location | What happens |
|---|---|
| `ScanResults.tsx` line 200 | `<h2>` is forced to `text-[22px]` with inline `fontWeight: 700` — but h2 in theme.css is already 2.525rem (40px) at 700. The inline override shrinks it to roughly half its defined size. |
| `AISupportScreen` line 569 | `<h1>` forced to `text-[28px]` — theme h1 is 3.366rem (54px). Another significant shrink. |
| `Profile.tsx` line 86 | Labels use `text-[15px]` with inline `fontWeight: 600` — but 600 isn't defined anywhere in the type system (Lora uses 700, Geist uses 400/500). |
| Across multiple files | `text-[13px]`, `text-[14px]`, `text-[12px]` used freely — none of these are in the type scale. |

**Impact:** The carefully defined type hierarchy in `theme.css` is essentially decorative. Every component defines its own sizing, creating a situation where "h2" means different things on different screens.

**Recommendation:** Either update `theme.css` to reflect the sizes you're actually using (the mobile-appropriate 22px/28px values make sense at 430px width), or define a set of named text utility classes (e.g. `.text-page-title`, `.text-section-header`, `.text-body-sm`) and use those consistently. The current scale was designed for desktop — recalibrate it for your mobile viewport.

### 3. Font Weight: The 600 Ghost

The type system defines two weights: 400 (normal) and 500 (medium). But `fontWeight: 600` appears throughout the codebase as an inline style — in section headers, labels, and subheadings. This weight exists in neither Lora nor in the declared Geist weights.

Instances found in: `ScanResults.tsx` (menu headings), `Profile.tsx` (button labels, section headers), `ExploreMap.tsx` (restaurant names). Sometimes it's `fontWeight: 500`, sometimes `600`, for elements that serve the same role.

**Recommendation:** Pick one. If 600 is the weight you want for "emphasis labels," formalize it in the type system and load the appropriate font file for Geist 600.

### 4. Border Radius: Three Schools of Thought

| Pattern | Where | Radius |
|---|---|---|
| `rounded-lg` | Primary CTA buttons (OnboardingWelcome), form inputs | 0.5rem (8px) |
| `rounded-2xl` | Cards, accordions, profile action buttons, modals | 1rem (16px) |
| `rounded-full` | Pill buttons (chat suggestions, icon buttons) | 9999px |
| `rounded-xl` | Some form inputs in Profile | 0.75rem (12px) |
| `rounded-t-3xl` | AllergyCard modal wrapper | 1.5rem (24px) |

The main CTA buttons use `rounded-lg` while the containers they sit in use `rounded-2xl`. This isn't wrong per se, but there's no clear rule for when to use which. The form inputs are the most inconsistent — some are `rounded-xl`, others `rounded-lg`.

**Recommendation:** Establish three tiers: small (inputs, tags), medium (cards, sections), large (modals, sheets). Map each to a single radius value and stick to it.

### 5. Border Colors: Warm vs. Neutral

The dominant border color is `#dbcdbd` (warm beige) — used on cards, dividers, the bottom tab bar, form inputs, and accordions. This is good. However, several components break from it:

- AI Support chat uses `border-[#E5E5E5]` (cool neutral gray) for its header and input dividers
- The scan results banner uses `border-[#b8c0a5]` (sage green)
- Profile banner uses `border-[#E8D5B0]` (deeper tan)
- The pending image preview uses `border-[#E5E5E5]`

**Impact:** The AI Support screen feels like it belongs to a different app because of the cooler gray borders. It's subtle but noticeable when moving between ScanResults → AI chat.

**Recommendation:** Use `#dbcdbd` as the universal border, or define two intentional variants (warm for content, neutral for overlays/modals) rather than having five similar-but-different border grays.

### 6. Background Colors: Close But Not Standardized

At least five "subtle background" values appear across the project:

| Hex | Usage | Context |
|---|---|---|
| `#FCFCFC` | Accordion content, card surfaces | Very light gray |
| `#F9F9F9` | Form input backgrounds | Slightly different light gray |
| `#F2F2F2` | Chat input background | Yet another light gray |
| `#f3f5f0` | Neutral badges, chat bubbles | Warm sage tint |
| `#fcf5e9` / `#FCF5E8` | Hover states, feature highlights | Warm cream (also appears in two nearly-identical variants) |

The warm sage (`#f3f5f0`) and warm cream (`#fcf5e9`) are intentional brand colors — those are fine. The issue is the three competing "neutral light gray" values that serve the same purpose.

**Recommendation:** Consolidate `#FCFCFC`, `#F9F9F9`, and `#F2F2F2` into a single `--surface-subtle` token.

### 7. Spacing Patterns: Generally Good, With Outliers

Spacing is one of the stronger aspects of consistency. Most components follow a `px-4` horizontal rhythm with `gap-2` / `gap-3` for element spacing. Page-level vertical padding is typically `pt-4` or `pt-8`.

Minor inconsistencies: the OnboardingWelcome uses `px-6` while every other page uses `px-4`. The bottom action bar in ScanResults uses `py-3` while the BottomTabs use `py-2`.

### 8. Button Patterns: Three Variants, Loosely Defined

The app uses three button styles that are recognizable but not formalized:

- **Primary:** `bg-[#525a3f] text-white` with varying padding (`py-3`, `py-3.5`)
- **Secondary/Outline:** `border border-[#dbcdbd] text-[#100d09]` with varying padding
- **Ghost/Text:** `text-[#525a3f] bg-transparent`

The padding inconsistency is the main issue. Primary buttons are `py-3.5` in onboarding but `py-3` in scan results. The secondary button in OnboardingWelcome has no border at all (just transparent bg), while secondary buttons elsewhere have borders.

**Recommendation:** Standardize button heights. A `py-3` / `h-12` standard for primary and secondary, `py-2` for compact variants.

### 9. Icon Sizing: No Clear System

Icon sizes across the project: 12, 14, 16, 18, 20, 22, 24, 40. There's no clear mapping of icon size to context. Navigation icons are 22px in BottomTabs but 20px in Profile sections. Action button icons are 16px in ScanResults but 18px in the chat input.

**Recommendation:** Define three icon sizes: 16px (inline/small), 20px (standard), 24px (featured/hero). Map them to usage contexts.

---

## What Works Well

- **Risk color language** is extremely consistent and immediately legible. The green/gold/red triad with matching background tints (`#e7eae1`, `#fef4cd`, `#FFF1F1`) is used identically across ScanResults, ExploreMap badges, and Profile risk indicators. This is the design system's strongest asset.

- **Accordion/expandable pattern** is well-established. The same visual structure (border + rounded-2xl + header with chevron + content area) appears in ScanResults and Profile, making the app feel cohesive.

- **The warm, earthy aesthetic** reads as intentional and distinctive. In a space dominated by clinical blues and whites (health apps), Sterling's olive-and-cream palette is memorable and calming — appropriate for an app about reducing dining anxiety.

- **Mobile-first constraint** at 430px max-width is enforced consistently and the layout never breaks out of it.

- **Modal animation pattern** (enter/open/closing phase state machine) is reused identically across AISupportScreenModal and AllergyCardModal.

---

## Priority Recommendations

1. **Reconcile `theme.css` with reality.** This is the single highest-impact change. Update your CSS custom properties to reflect your actual palette (`--primary` should be `#525a3f`, `--destructive` should be `#DA1E28`, `--border` should be `#dbcdbd`), then migrate hardcoded hex values to use Tailwind's theme references. This turns 50+ individual color decisions into one centralized system.

2. **Create a mobile type scale.** Your current `theme.css` scale was built for larger viewports. Define a new scale that matches what you're actually using: ~28px for page titles, ~22px for section headers, ~15px for body emphasis, ~13px for captions. Formalize these as classes or updated heading styles so components stop needing inline overrides.

3. **Consolidate the neutral grays.** Pick one value for "subtle surface background" and one for "input background." Three nearly-identical light grays is cognitive overhead for anyone maintaining this code, and it creates subtle visual inconsistencies during navigation transitions.

4. **Standardize border radius into three tiers.** Small (8px for inputs and tags), medium (16px for cards and sections), large (24px for modals). Document which tier applies where.

5. **Formalize button specs.** Define explicit height, padding, and font-weight for primary, secondary, and ghost variants. This is close to done already — it just needs the last 10% of standardization to eliminate the `py-3` vs `py-3.5` drift.

---

*Critique prepared from codebase audit of the GlutenGuard/Sterling React project. No Figma source was reviewed — findings are based entirely on implemented code.*
