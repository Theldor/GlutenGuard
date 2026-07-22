# Claude Code Prompt — Sterling Design System Remediation

> Paste this entire file into Claude Code, or run `claude --resume` inside the repo and point it at this file. Work is ordered — do not jump phases. Each phase ends with a checkpoint for the human reviewer.

---

## Context

You are working in the Sterling React/Tailwind/shadcn app. The repo is named `GlutenGuard` for legacy reasons (the app was renamed to Sterling); do not attempt to rename the repo itself. Read `DESIGN_SYSTEM_AUDIT.md` at the project root before starting — it describes the concrete problems you are fixing.

**Stack:** Vite + React 18 + TypeScript + React Router + Tailwind v4 (`@import 'tailwindcss'` in `src/styles/tailwind.css`) + shadcn/ui primitives in `src/app/components/ui/`.

**Theme entry point:** `src/styles/theme.css`. Custom variants and `@theme inline` token wiring already live here.

## Rules of engagement

1. **Do not touch `src/app/components/ui/`** unless a phase explicitly says so. Those are shadcn primitives and should stay canonical.
2. **Do not change behavior.** No new features, no routing changes, no logic edits. Visual and token-level refactor only.
3. **Commit after every phase** with the message `design-system: phase N — <title>`. If the user isn't using git, still pause at the end of each phase and summarize the diff.
4. **Do not introduce new hex literals in feature files.** Every new color must be a token.
5. **Preserve the existing look** — pixel-for-pixel where possible. This is a refactor, not a visual redesign. If a consolidation changes rendered appearance (e.g., two near-duplicate greens collapsed to one), flag it at the phase checkpoint.
6. Before each phase, read the files it touches. After each phase, run `pnpm build` (or `pnpm typecheck` if build is slow) and fix any errors introduced.

## Inventory you need before starting

Run these once and keep the results in memory for the whole session:

- Feature components directory: `src/app/components/*.tsx` (exclude `components/ui/` and `components/figma/`).
- The eighteen feature files, listed for convenience: `AllergyCard`, `Bookmarks`, `BottomTabs`, `ContactRestaurant`, `EditCardPage`, `ExploreMap`, `HelpAndSupport`, `ItemDetail`, `OnboardingCard`, `OnboardingQuestion`, `OnboardingWelcome`, `Profile`, `RestaurantDetail`, `ScanCamera`, `ScanHistory`, `ScanResults`, `ScanReview`, `TravelGuide`.

---

## Phase 1 — Install Sterling's real tokens in `theme.css`

**Goal:** Make the shadcn token layer reflect the colors the app actually uses, so any future `<Button>` / `<Badge>` / `<Card>` drops in correctly.

Edit `src/styles/theme.css`. In `:root`, overwrite these values and add the new Sterling-specific ones:

```css
:root {
  /* --- Overwrite shadcn defaults with Sterling values --- */
  --primary: #525a3f;                 /* was #030213 */
  --primary-foreground: #ffffff;
  --secondary: #6d7854;               /* gf-safe green */
  --secondary-foreground: #ffffff;
  --muted: #fcf5e9;                   /* cream surface */
  --muted-foreground: #846848;        /* muted brown text */
  --accent: #f3f5f0;                  /* selected-green tint */
  --accent-foreground: #525a3f;
  --destructive: #da1e28;             /* was #d4183d */
  --destructive-foreground: #ffffff;
  --border: #dbcdbd;                  /* was rgba(0,0,0,0.1) */
  --input-background: #ffffff;

  /* --- New Sterling-specific tokens --- */
  --color-surface-cream: #fcf5e9;     /* primary card/hover cream */
  --color-surface-warning: #fef4cd;   /* ask-first yellow surface */
  --color-surface-danger: #fff1f1;    /* high-risk red surface */
  --color-text-primary: #100d09;      /* near-black brown */
  --color-text-secondary: #423424;
  --color-text-muted: #846848;
  --color-warning: #fac905;
  --color-warning-foreground: #967903;
  --color-success: #6d7854;
  --color-success-surface: #e7eae1;
}
```

Then extend the `@theme inline` block so Tailwind exposes the new tokens as utility classes:

```css
@theme inline {
  /* ... existing lines ... */
  --color-surface-cream: var(--color-surface-cream);
  --color-surface-warning: var(--color-surface-warning);
  --color-surface-danger: var(--color-surface-danger);
  --color-text-primary: var(--color-text-primary);
  --color-text-secondary: var(--color-text-secondary);
  --color-text-muted: var(--color-text-muted);
  --color-warning: var(--color-warning);
  --color-warning-foreground: var(--color-warning-foreground);
  --color-success: var(--color-success);
  --color-success-surface: var(--color-success-surface);
}
```

Mirror relevant overrides into `.dark {}` if a dark theme is in use. If the dark map is untested, leave it alone and add a TODO comment.

**Checkpoint 1:** `pnpm build` succeeds. Show the user a diff of `theme.css`. Do not edit any feature components yet.

---

## Phase 2 — Collapse the cream duplicate

**Goal:** Eliminate `#FCF5E8` / `#fcf5e9` split.

Run a repo-wide case-sensitive find-and-replace in feature files only:

- Replace `#FCF5E8` → `bg-surface-cream` utility *if* the occurrence is `bg-[#FCF5E8]` or `hover:bg-[#FCF5E8]`.
- Replace `#fcf5e9` → `bg-surface-cream` utility under the same rule.
- For any `#FCF5E8` / `#fcf5e9` that appears inside an inline `style={{ background: ... }}` expression, convert to `className="bg-surface-cream"` and remove the inline style.

Do **not** touch `src/app/components/ui/` or the `theme.css` definition. After this phase, `rg -i '#fcf5e[89]' src/app/components -g '!ui/**'` should return zero hits.

**Checkpoint 2:** Run the grep to confirm zero hits. Open the Allergy Card, Profile, and Bookmarks screens in the browser and confirm pixel-identical rendering.

---

## Phase 3 — Build the type ramp and replace arbitrary text sizes

**Goal:** Replace 13 arbitrary pixel sizes with 6 semantic tokens.

Add to `theme.css` inside `@layer base`:

```css
@layer base {
  .text-caption   { font-size: 0.6875rem; line-height: 1.4; }  /* 11px */
  .text-body-sm   { font-size: 0.8125rem; line-height: 1.5; }  /* 13px */
  .text-body      { font-size: 0.875rem;  line-height: 1.5; }  /* 14px */
  .text-lead      { font-size: 1rem;      line-height: 1.5; }  /* 16px */
  .text-title     { font-size: 1.25rem;   line-height: 1.3; }  /* 20px */
  .text-display   { font-size: 1.5rem;    line-height: 1.2; }  /* 24px */
}
```

Then map every arbitrary pixel utility in feature files as follows:

| Old | New |
|---|---|
| `text-[10px]` | `text-caption` (shrink once) |
| `text-[11px]` | `text-caption` |
| `text-[12px]` | `text-caption` |
| `text-[13px]` | `text-body-sm` |
| `text-[14px]` | `text-body` |
| `text-[15px]` | `text-body` |
| `text-[16px]` | `text-lead` |
| `text-[17px]` | `text-lead` |
| `text-[18px]` | `text-lead` |
| `text-[20px]` | `text-title` |
| `text-[22px]` | `text-title` |
| `text-[24px]` | `text-display` |
| `text-[28px]` | `text-display` |

For emoji sizing in `<span className="text-[20px]">{flag}</span>` style usage in `AllergyCard.tsx`, use `text-title` equivalently.

After this phase, `rg 'text-\[[0-9]+px\]' src/app/components -g '!ui/**'` should return zero hits.

**Checkpoint 3:** Ask the human reviewer to eyeball `AllergyCard`, `ScanResults`, and `Profile`. Flag any headings that now look noticeably different.

---

## Phase 4 — Normalize font weight to Tailwind utilities

**Goal:** One system for font weight: Tailwind utility classes.

In every feature file:

- Replace `style={{ fontWeight: 400 }}` → `className="font-normal"` (or delete; that's the default).
- Replace `style={{ fontWeight: 500 }}` → `className="font-medium"`.
- Replace `style={{ fontWeight: 600 }}` → `className="font-semibold"`.
- Replace `style={{ fontWeight: 700 }}` → `className="font-bold"`.

When an element already has a `className`, merge — do not add a second `className` prop.

When an element has other inline style props (e.g., `style={{ background: '#xxx', color: '#yyy', fontWeight: 600 }}`), move only `fontWeight` out to Tailwind and leave the others for Phase 6.

After this phase, `rg 'fontWeight' src/app/components -g '!ui/**'` should return zero hits.

**Checkpoint 4:** `pnpm typecheck` passes.

---

## Phase 5 — Extract shared layout components

**Goal:** Turn eight header-padding variants into one component.

Create `src/app/components/layout/ScreenShell.tsx`:

```tsx
import type { ReactNode } from "react";

export function ScreenShell({ children }: { children: ReactNode }) {
  return <div className="flex flex-col h-full bg-white">{children}</div>;
}

export function ScreenHeader({
  variant = "default",
  children,
}: {
  variant?: "default" | "onboarding";
  children: ReactNode;
}) {
  const base =
    variant === "onboarding"
      ? "px-6 pt-[max(1.5rem,env(safe-area-inset-top))]"
      : "px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-4 border-b border-border";
  return <div className={base}>{children}</div>;
}

export function ScreenBody({ children }: { children: ReactNode }) {
  return <div className="flex-1 overflow-auto px-4 pt-4 pb-6">{children}</div>;
}

export function ScreenFooter({ children }: { children: ReactNode }) {
  return (
    <div className="px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border bg-white shrink-0">
      {children}
    </div>
  );
}
```

Then migrate these files to use the new components (in this order, so you can verify each):

1. `Profile.tsx`
2. `Bookmarks.tsx`
3. `ScanHistory.tsx`
4. `HelpAndSupport.tsx`
5. `ContactRestaurant.tsx`
6. `EditCardPage.tsx` (note: had `pt-10` — revert to shell default)
7. `ScanReview.tsx` (note: had `pt-12` — revert to shell default)
8. `ScanResults.tsx`
9. `ItemDetail.tsx`
10. `RestaurantDetail.tsx`
11. `TravelGuide.tsx`
12. `ExploreMap.tsx`
13. `OnboardingQuestion.tsx` → `variant="onboarding"`
14. `OnboardingCard.tsx` → `variant="onboarding"`
15. `OnboardingWelcome.tsx` → `variant="onboarding"`
16. `AllergyCard.tsx`

`ScanCamera.tsx` is a fullscreen camera overlay — leave its custom safe-area handling in place.

**Also create** `src/app/components/ui-shared/PrimaryButton.tsx` and `SecondaryButton.tsx`:

```tsx
// PrimaryButton
export function PrimaryButton({
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium text-body disabled:opacity-40 ${className}`}
    />
  );
}

// SecondaryButton
export function SecondaryButton({
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`w-full py-3 border border-border rounded-lg text-[color:var(--color-text-primary)] font-medium text-body ${className}`}
    />
  );
}
```

Replace every inline `bg-[#525a3f] rounded-lg text-white` primary button across feature files with `<PrimaryButton>`. Same for outline buttons → `<SecondaryButton>`.

**Checkpoint 5:** The user should see every screen render with consistent header spacing and notch clearance. Flag any screen that regresses visually.

---

## Phase 6 — Consolidate remaining color literals

**Goal:** Get feature files to zero hex literals (except in tiny helper data like the Tag severity map that gets rewritten below).

In order of impact:

### 6a. `ScanResults.tsx` — `Tag` helper

Replace the inline `Tag` function with a shadcn-style variant component:

```tsx
const tagClasses = {
  "Low Risk":  "bg-success-surface text-success",
  "Ask First": "bg-surface-warning text-warning-foreground",
  "High Risk": "bg-surface-danger text-destructive",
};

function Tag({ tag, label }: { tag: keyof typeof tagClasses; label?: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded text-caption shrink-0 ${tagClasses[tag]}`}>
      {label ?? (tag === "High Risk" ? "Avoid" : tag)}
    </span>
  );
}
```

### 6b. Body-text browns

- `#100d09` → `text-[color:var(--color-text-primary)]` or add a Tailwind utility class `text-ink` via `@theme inline`.
- `#423424` → `text-[color:var(--color-text-secondary)]`.
- `#846848` → `text-muted-foreground`.
- Delete any use of `#211a12`, `#a4825b`, `#b79b7b`, `#6b5530`, `#6b6358` in favor of the three tokens above. If `#b79b7b` is being used as a radio-border color, switch to `border-border`.

### 6c. Selected-green tints

Replace `#e7eae1` with `#f3f5f0` (the more common token) everywhere, then switch all occurrences to the `bg-accent` utility.

### 6d. Destructive red

Replace both `#d4183d` and `#9b1c1c` with `bg-destructive` / `text-destructive`. Keep `#da1e28` references only until they are also switched to the destructive token.

### 6e. Warning yellows

`#fac905`, `#c8a104`, `#92700c` are all usages of the warning family. Map:
- Icon/fill `#fac905` → `text-warning` or `bg-warning`.
- Text on yellow `#967903`, `#c8a104`, `#92700c` → `text-warning-foreground`.

### 6f. Orphan blue

`#2563eb` in `ExploreMap.tsx` — replace with `text-primary` unless the user clarifies it's a link. If it's a hyperlink, add `--color-link` as a new token in Phase 1 and re-run the lookup.

### 6g. Greys

`#A6A6A6`, `#F9F9F9`, `#E5E5E5`, `#f2f2f2`, `#e8e8e8`, `#fcfcfc` — each is used 1–10 times. Map:
- `#A6A6A6` → `text-muted-foreground` (ok as a visual approximation).
- `#F9F9F9`, `#fcfcfc`, `#f2f2f2` → `bg-muted`.
- `#E5E5E5`, `#e8e8e8` → `border-border`.

**After this phase, run:** `rg '#[0-9a-fA-F]{3,8}' src/app/components -g '!ui/**' -g '!figma/**'` and confirm only unavoidable literals remain (e.g., the severity color array in `AllergyCard.tsx` that maps profile strictness levels to on-brand colors — acceptable since it's purpose-built data, not styling).

**Checkpoint 6:** Full visual regression pass. Flag any color that doesn't match pre-refactor for the reviewer.

---

## Phase 7 — Replace bespoke radio/checkbox in onboarding

**Goal:** Restore accessibility on onboarding forms.

`OnboardingQuestion.tsx` hand-rolls radio and checkbox cards as `<div>`s. These lack ARIA roles and keyboard support. Migrate to the shadcn `RadioGroup` and `Checkbox` primitives in `src/app/components/ui/`.

Keep the visual "card" treatment — wrap each option in a `<label>` that contains the shadcn `<RadioGroupItem>` or `<Checkbox>` plus the existing title/subtitle text, and apply the selected-state background via the `data-[state=checked]:` variant.

Keyboard behavior must be: Tab to enter the group, Arrow keys to move between options, Space to toggle. Add a keyboard-focus ring via `focus-visible:ring-2 focus-visible:ring-ring`.

**Checkpoint 7:** Tab through the onboarding flow using only the keyboard. Confirm every option is reachable and activatable.

---

## Phase 8 — Icon sizes, radii, and tap targets

**Goal:** Clean up the remaining sizing dimensions.

### Icons

Standardize Lucide icon sizes in feature files to three stops: 16 / 20 / 24.

- `size={14}` → `size={16}`.
- `size={18}` → `size={20}`.
- `size={22}` in `BottomTabs.tsx` → `size={24}`.

### Border radius

Collapse five radii to three:

- `rounded-md` → `rounded-lg`.
- `rounded-xl` → `rounded-2xl` (keep for photos/larger surfaces).
- `rounded-2xl` (accordion) → keep.
- `rounded-lg` → keep.
- `rounded-full` → keep.

Before committing, `rg 'rounded-(md|xl)\b' src/app/components -g '!ui/**'` should return zero hits (only `rounded-lg`, `rounded-2xl`, `rounded-full`).

### Tap targets

Audit every `<button>` in feature files. Minimum height must be 44 px. The usual offenders:

- Bottom-tab icons — currently ~38 px total. Increase `py-1` to `py-2` and add `min-h-[44px]`.
- "Edit my card" and language picker chips in `AllergyCard.tsx` — add `min-h-[44px]`.

**Checkpoint 8:** Run through the app on an iPhone simulator or responsive Chrome devtools at 390×844. Every interactive element should meet 44 px.

---

## Final verification

1. `pnpm build` passes.
2. `pnpm typecheck` passes.
3. `rg '#[0-9a-fA-F]{3,8}' src/app/components -g '!ui/**' -g '!figma/**'` returns only the intentional severity-color array in `AllergyCard.tsx`.
4. `rg 'text-\[[0-9]+px\]' src/app/components -g '!ui/**'` returns zero hits.
5. `rg 'fontWeight' src/app/components -g '!ui/**'` returns zero hits.
6. Visual diff: deploy a preview build and walk through Onboarding → Scan → Scan Results → Allergy Card → Profile → Bookmarks. Flag any regressions for the human reviewer before merging.
7. Update `DESIGN_SYSTEM_AUDIT.md` with a "Remediation completed" section at the top, dated, linking to the final commit.

## Deliverables

- A single PR titled `design-system: Sterling token consolidation` with one commit per phase.
- An updated `theme.css` containing the Sterling semantic tokens.
- New files: `src/app/components/layout/ScreenShell.tsx`, `src/app/components/ui-shared/PrimaryButton.tsx`, `src/app/components/ui-shared/SecondaryButton.tsx`.
- Eighteen migrated feature files.
- A short `DESIGN_SYSTEM.md` at the project root documenting the token set, type ramp, and layout components. Keep it under one screen.

## If you get stuck

- If collapsing near-duplicate colors changes the visual, stop and ask the human which one to keep.
- If a shadcn primitive doesn't exist for a pattern, don't invent one — document the gap and continue.
- If a feature file has complex inline styles mixed with logic (e.g., the severity color array in `AllergyCard.tsx`), leave the logic intact and only replace the *styling* hex values with tokens.
