# Sterling (GlutenGuard) — Project Audit & To-Do List

**Date:** July 22, 2026
**Method:** Full codebase review (all 18 feature components + store, routes, AI layer), TypeScript typecheck, production build, and a live click-through of every major flow in the running app at mobile viewport. Cross-referenced against the intended design in `README.md`, `DESIGN_CRITIQUE.md`, `DESIGN_SYSTEM_AUDIT.md`, `DESIGN_SYSTEM_FIX_PROMPT.md`, and the original prototype brief in `src/imports/pasted_text/gluten-guard-prototype.md`.

---

## Verdict

**Request changes before any user testing.** The prototype is far more real than most class projects — a genuine Leaflet map, real GPT-4o menu analysis conditioned on the user's profile, working trip CRUD with persistence, and 9 complete card translations. But the app's two core trust artifacts currently do the *opposite* of what the design promises:

1. **The allergy card inverts the user's cross-contamination severity** — the strictest users get the most permissive card text.
2. **The scanner can present fabricated data as real results** — and with an empty profile it's instructed to mark *everything* safe.

For a product whose entire thesis is closing the trust gap between "gluten-free" labeling and celiac-safe reality, these are the exact failures the design exists to prevent. Both are small fixes.

---

## 🔴 Safety-critical (fix first — these invert the product's promise)

- [ ] **1. Fix the inverted cross-contamination scale on the allergy card.** Onboarding stores 0 = "I'd rather not say" → 4 = "Very strict" (`onboardingData.ts:84-90`), but the card's text variants are ordered 0 = most severe → 4 = most flexible (`AllergyCard.tsx:55-61`). **Verified live:** a "Very strict" profile renders a card saying *"Minor cross-contact is okay for me."* Same inversion in `EditCardPage.tsx:577-592` and the severity tint at `AllergyCard.tsx:233-241`. Profile.tsx reads the scale correctly — use its ordering as the reference.
- [ ] **2. Remove the "classify ALL items as Low Risk" instruction for empty profiles** (`analyzeMenu.ts:65-68`, reinforced at `:83`). A user who skips onboarding scans a menu and sees wheat pasta labeled Safe. Default to the *most cautious* baseline instead (treat as celiac + strict cross-contamination).
- [ ] **3. Stop rendering `MOCK_RESULTS` as real scan output.** Direct/stale navigation to `/scan/results` silently shows a hardcoded "Osteria Francescana" scan with a fabricated "4 celiac reviews available" banner (`ScanResults.tsx:12-51, 129`) — verified live. It then writes itself into `lastScanResults`, so the Scan tab keeps bouncing back to fake results. Replace the fallback with an empty state → redirect to camera.
- [ ] **4. Card always claims "I have celiac disease"** regardless of `profile.condition` (`AllergyCard.tsx:49` + every translation). A wheat-allergy or IBS user presents a false medical claim to staff. Make the title condition-aware.
- [ ] **5. Add an AI disclaimer to scan results.** There is no "verify with the restaurant" caveat anywhere in the results UI — LLM output is presented as definitive Safe/Avoid verdicts. (HelpAndSupport has honest copy; the results screen needs it too.)
- [ ] **6. Use `symptomatic` in the analysis prompt.** It's collected, threaded into `ProfileContext` (`analyzeMenu.ts:36`), and never referenced — the menu analysis is *not* severity-aware, which is the app's headline claim. (The AI chat does use it; the scanner doesn't.)

## 🟠 Broken core features (the design promises these; they don't work)

- [ ] **7. Card editing is cosmetic.** `EditCardPage` saves to `profile.cardSections`, but *nothing ever reads it back* — the card renders stock content and the editor re-initializes from hardcoded defaults every time (`EditCardPage.tsx:21-58`; `AllergyCard.tsx` never references `cardSections`). Edits, hidden sections, and custom sections silently vanish. Also: no font-size control exists despite the `fontSize` field and the README's promise.
- [ ] **8. All three card share actions are dead buttons.** "Add to Apple Wallet," "Share via QR," and "Copy text" have no handlers (`AllergyCard.tsx:415-427`); no QR or clipboard code exists in the repo. Copy text is a five-line fix; QR needs a small library; recommend cutting the Wallet button.
- [ ] **9. Card opens in Japanese every time** — `useState("ja")` at `AllergyCard.tsx:226`; the persisted `cardLanguage` store value is never consumed. Verified live with an English profile.
- [ ] **10. Bookmarks are three disconnected fakes.** ExploreMap keeps local `useState` sets that die on navigation; RestaurantDetail's bookmark button has no onClick; the Bookmarks screen renders a hardcoded list (Perbacco, Nopa) no matter what you saved; the store has no bookmarks field at all. Add store-backed, persisted bookmark state shared by all three screens.
- [ ] **11. Every restaurant opens the same detail page.** All entry points call `nav("/explore/restaurant")` with no id; `RestaurantDetail` hardcodes "Senza Gluten" — a restaurant that isn't even in the mock data. Tapping an unrated restaurant shows a "Verified: dedicated GF kitchen" page — safety misinformation. Pass an id (route param) and render the tapped restaurant.
- [ ] **12. Camera-denied overlay blocks the upload fallback.** The denied overlay is `z-20` full-screen; the gallery-upload button beneath is `z-10` (`ScanCamera.tsx:145-168` vs `:231-257`) — verified live: desktop/denied users cannot upload a photo at all.
- [ ] **13. Profile's three condition-edit buttons are off by one** (`Profile.tsx:135,165,182`) — the languages question was prepended to `onboardingData.ts` without updating indices. "Reaction severity" opens the conditions question, etc.; cross-contact strictness is uneditable anywhere post-onboarding. Same stale index: the card-preview Back button goes to `/onboarding/4`, skipping steps 5–6 (`OnboardingCard.tsx:14-16`).
- [ ] **14. Move the OpenAI key out of the client bundle.** `VITE_OPENAI_API_KEY` compiles into public JS (`analyzeMenu.ts:120`, `ScanResults.tsx:485`); any deployed key is extractable. The committed `dist/` build contains `Authorization: "Bearer undefined"` — **every scan and chat message on the currently deployed site fails with a 401.** Proxy the calls through a serverless function (Vercel/Netlify function fits the existing deploy setup).
- [ ] **15. Validate the model's JSON before rendering** (`analyzeMenu.ts:157`). No schema guard — a malformed response white-screens the results page *after* the user paid for the API call. Also unhandled: truncation (`max_tokens: 4096`, `finish_reason` never checked) is misreported as "No menu detected"; unknown tags like "Moderate Risk" disappear from the By Safety view (`ScanResults.tsx:54-60` vs `:175-176`).
- [ ] **16. Four promised languages are missing.** README/spec promise 11; the card has 9 (en, it, ja, zh, ko, fr, es + unlisted ru, el). **German, Portuguese, Thai, and Arabic don't exist**; Arabic will also need RTL (`dir` handling appears nowhere). Update the card data or the README so they match.

## 🟡 Feature gaps & logic bugs

- [ ] **17. Explore filters are mostly decorative.** Cuisine chips set state that's never read; "Near Me," "Good for Groups," "Top Rated," "Open Now" all `return true`; map markers iterate the unfiltered list, so filters only ever affect list view; both search inputs (Explore + TravelGuide) have no state or handler (`ExploreMap.tsx:254, 296-302, 329, 355-369, 592`).
- [ ] **18. Restaurant data is SF-hardcoded while geolocation is real.** The map flies to the actual user, then shows zero pins for anyone outside San Francisco; "0.4 mi" distances are fixed strings (`ExploreMap.tsx:86-239, 267-275`).
- [ ] **19. Deleted sample trips resurrect.** The Tokyo/Rome seed effect refires whenever `trips.length === 0` (`TravelGuide.tsx:83-87`) — users can never reach zero trips, including after sign-out. Related: add-restaurant suggestions are the same 3 Tokyo spots for every trip (Sushi Zanmai suggested for Rome); no way to remove a restaurant from a trip; `new Date("2025-04-01")` renders a day early in US timezones; 2025 sample dates show under "Upcoming."
- [ ] **20. ContactRestaurant is a silent stub.** "Review & send" and "Save draft" have no onClick (`ContactRestaurant.tsx:206-211`) despite the page promising "We'll help you reach out." It's also hardcoded to Trattoria Vesuvio even when you arrive from Senza Gluten. RestaurantDetail's Call uses placeholder `tel:+1234567890` — users can dial a fake number.
- [ ] **21. Scan history duplicates and the Scan-tab hijack.** Refreshing real results appends a duplicate history entry each time (`savedRef` resets while `location.state` survives, `ScanResults.tsx:142-158`); opening a history entry then tapping Scan re-saves it again and keeps the camera unreachable (`BottomTabs.tsx:18-20`). Add a clear/delete for history; persist the user's analysis note with the entry.
- [ ] **22. Helper-mode personalization half-works.** Onboarding copy correctly says "they," but `isHelpingOther` is set inside a dead branch (radio handler checks `data.key === "reason"`, which is a checkbox step — flagged by `tsc`, `OnboardingQuestion.tsx:184-186`), and the generated card is written in first person for the *helper* ("Name: Alex Tester… I cannot eat…"). Decide what the card should say in helper mode and derive it from `reason` directly.
- [ ] **23. Onboarding edge cases.** Skip leaves `-1` sentinels clamped to 0, so the preview claims "Symptomatic: Rarely" and the card shows the most-severe cross-contact text; `/onboarding/99` renders a blank screen; no route guards (un-onboarded users can deep-link to a canned SEVERE allergy card); completion lands on `/explore` while the root redirect targets `/scan` — pick one home (the brief says camera-first, so `/scan`).
- [ ] **24. ItemDetail is a dead route** (`/scan/item`): fully hardcoded risotto content, fake confidence dots, inert toggle/share, and nothing links to it — the spec's per-item analysis (Screen 8) is effectively unbuilt. Wire result rows to a real detail view fed by scan data, or cut the file.
- [ ] **25. Sign-out leaves the previous user's scan history** (`store.tsx:214-223` never touches `glutenguard_scan_history`) — a privacy leak on shared devices. The card X button also always exits to `/scan/results` even when opened from Profile (`AllergyCard.tsx:262`).

## 🔵 Design system & code health

- [ ] **26. Execute `DESIGN_SYSTEM_FIX_PROMPT.md`.** It was written but never run — still 733 hardcoded hex literals, 275 arbitrary `text-[Npx]` sizes, 87 inline `fontWeight` styles across feature files, and `theme.css` still ships default shadcn tokens (`--primary: #030213`). The 8-phase plan in that file remains accurate; phases 1–2 alone (real tokens + cream-duplicate collapse) are the 80/20.
- [ ] **27. Make TypeScript actually run.** `typescript` isn't even a devDependency, so the project has never been typechecked (`vite build` only strips types). Running `tsc` surfaced three real bugs in one pass (findings 22 above, plus a dead badge branch in `Bookmarks.tsx:82`). Add `typescript` + `@types/react-dom`, fix `ignoreDeprecations: "6.0"` → `"5.0"` in tsconfig, add a `typecheck` script, run it in the deploy workflow.
- [ ] **28. Ship hygiene.** Remove the committed `dist/` from git (it's stale *and* contains the broken `Bearer undefined` build — GitHub Pages builds fresh anyway); pick one deploy story (repo has a GitHub Pages workflow *and* `vercel.json`, and a "netlify fix" commit); code-split the 558 KB bundle (Leaflet, recharts, and ~40 unused shadcn primitives are prime candidates); commit or delete the untracked audit docs and the `.DS_Store` deletions sitting in git status.
- [ ] **29. Accessibility pass.** Onboarding options are buttons but carry no `role`/`aria-checked`/group semantics or arrow-key nav; icon-only buttons (card X, language dropdown, edit pencils, delete) lack `aria-label`s; modals lack `role="dialog"`/focus traps; several tap targets are ~32 px (min 44); only ScanCamera handles the iOS notch safe-area.
- [ ] **30. Settle the name.** UI and README say "Sterling"; the repo, localStorage keys, and — notably — the AI system prompt (`profileContext.ts:85`: "You are a celiac dining assistant for the GlutenGuard app") say GlutenGuard. Document the alias or finish the rename.

---

## What's genuinely working well

- **The AI layer is real and profile-conditioned.** Menu analysis sends photos to GPT-4o with the user's conditions, cross-contamination strictness, blocked ingredients, and restrictions in the prompt, classifying "relative to THIS USER" (`analyzeMenu.ts:41-113`). The AI Support chat is real, multimodal, and grounded in profile + menu + note. This is well beyond the mocked "AI" most prototypes ship.
- **The map is done right.** Real Leaflet + OSM tiles, custom color-coded divIcon pins (no default-icon 404s), selected-pin enlargement, user-location dot, `flyTo` recenter, and the gray-tiles bug preemptively handled.
- **State management is defensive.** localStorage load/save wrapped in try/catch, profile shape migration, scan history capped at 50, quota errors guarded.
- **Trip CRUD genuinely persists**, with form validation and duplicate-add guards.
- **The 9 translations that exist are complete** — every section including all five cross-contact variants, with an English gloss under each translated block so both staff and user can read it. Thoughtful touch.
- **The risk color language is the design system's strongest asset** (as the critique noted) — the green/gold/red triad reads identically across Scan, Explore, and Profile.
- **HelpAndSupport copy is honest** ("we can't verify," "not medical advice") — the right instinct for this product; it just needs to reach the results screen.
- **Camera lifecycle is mostly correct** — streams stopped on unmount/restart, sensible crop math, DPR capped.

## Suggested order of attack

1. **Day one (small diffs, huge safety impact):** items 1–5 — the scale inversion, the all-safe empty-profile prompt, the mock-results fallback, the condition-aware title, the disclaimer.
2. **Make the promises true:** items 7–13 — card editing, share buttons, language persistence, bookmarks, restaurant identity, camera fallback, profile edit indices.
3. **Harden the AI path:** items 6, 14, 15 — severity in the prompt, key behind a proxy, response validation.
4. **Then** the feature-gap list, and run the design-system remediation prompt (item 26) last — it's a refactor and will conflict with every fix above if done first.
