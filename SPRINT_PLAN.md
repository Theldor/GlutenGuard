# Sprint Plan: "Make the Safety Promise True"

**Dates:** Mon Jul 27 — Fri Aug 7, 2026 (2 weeks) | **Team:** 1 (solo)
**Sprint Goal:** A user who fills out onboarding gets an allergy card and scan results that are *truthful* — correct severity, no fabricated data, no dead buttons in the card share row — and the deployed site's scanner actually works.

Item numbers reference the audit refs (A1–A30) in [PROJECT_AUDIT.md](PROJECT_AUDIT.md).

## Capacity

| Person | Available | Allocation | Notes |
|--------|-----------|------------|-------|
| Solo dev | ~24h over 2 weeks (~12h/week) | 17h committed / ~7h buffer | Buffer absorbs debugging + unknowns in the AI-proxy work |

## Sprint Backlog — Committed

### P0 — the product lies until these ship

| # | Item | Audit ref | Est | Dependencies / notes |
|---|------|-----------|-----|----------------------|
| 1 | Fix inverted cross-contamination scale (variant arrays in AllergyCard + EditCardPage + severity tint; Profile.tsx ordering is the correct reference) | A1 | 1.5h | None — **do this first** |
| 2 | Empty-profile prompt: replace "classify ALL items Low Risk" with most-cautious default | A2 | 0.5h | None |
| 3 | Remove MOCK_RESULTS fallback → empty state + redirect to camera; delete fake reviews banner | A3 | 1.5h | None |
| 4 | Condition-aware card title (stop asserting celiac for wheat-allergy/IBS users) | A4 | 3h | Touches all 9 translations — scope to a translated generic fallback if it balloons |
| 5 | AI disclaimer on scan results ("verify with staff") | A5 | 0.5h | None |
| 6 | Add `symptomatic` to the analysis prompt (already threaded through, just unused) | A6 | 0.5h | None |

### P1 — hardening + quick wins

| # | Item | Audit ref | Est | Dependencies / notes |
|---|------|-----------|-----|----------------------|
| 7 | Add TypeScript devDep + `typecheck` script; fix `ignoreDeprecations`; run in deploy workflow | A27 | 1h | Do early — guards every other fix |
| 8 | Move OpenAI calls behind a serverless function; remove `VITE_OPENAI_API_KEY` from client | A14 | 3h | Pick one deploy target first (A28) |
| 9 | Validate model JSON before render; handle truncation (`finish_reason`) | A15 | 2h | None |
| 10 | "Copy text" handler + remove Apple Wallet button | A8 | 0.75h | None |
| 11 | Card opens in persisted `cardLanguage`, not hardcoded Japanese | A9 | 0.5h | None |
| 12 | Camera-denied overlay z-index (unblock photo upload fallback) | A12 | 0.5h | None |
| 13 | Fix Profile's off-by-one edit indices + OnboardingCard back button | A13 | 1h | None |

**Committed total: ~16.75h (~70% of capacity)**

## Stretch (pull in if ahead — in this order)

| Item | Audit ref | Est |
|------|-----------|-----|
| QR share via a small library | A8 | 2h |
| Card editing actually persists (AllergyCard reads `cardSections`) | A7 | 4h |
| Store-backed bookmarks shared across all three screens | A10 | 3h |
| RestaurantDetail renders the tapped restaurant (route param) | A11 | 2h |

## Explicitly *not* this sprint

- **Sprint 2 candidates:** Explore filters/search (A17), travel reseed + trip bugs (A19), scan-history duplicates + Scan-tab hijack (A21), helper-mode card content (A22), route guards + onboarding edge cases (A23), ItemDetail wire-or-cut (A24), sign-out history leak (A25), missing languages or README correction (A16 — the README fix alone is 15 min), accessibility pass (A29).
- **Sprint 3, as its own sprint:** the design-system remediation (A26). It touches all 18 feature files and conflicts with every fix above — sequencing it last is deliberate. The 8-phase plan in `DESIGN_SYSTEM_FIX_PROMPT.md` is ready to run as-is.
- **Carryover honesty:** the remediation prompt is the one true carryover — authored in April, never executed. The failure wasn't effort; it was that nobody ran it. Scheduling it as a dedicated sprint fixes the actual failure mode.

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Serverless proxy (item 8) drags — env vars, CORS, deploy-target ambiguity | Deployed scanner stays broken | Timebox to 3h; if blown, ship items 1–7 and demo the scanner locally with a `.env` key |
| Condition-aware title (item 4) balloons across 9 languages | P0 slips | Fallback scope: keep celiac title when celiac is selected, translated generic otherwise |
| Fixes collide with the future design-system refactor | Rework | Logic-only diffs this sprint — no styling changes |
| Solo project: no reviewer | Regressions slip | Typecheck lands first (item 7); re-run the audit's live repro steps as the manual test pass |

## Definition of Done

- [ ] `npm run typecheck` and `npm run build` pass
- [ ] Live repro check: "Very strict" profile shows strict card text; direct nav to `/scan/results` shows empty state, not Osteria Francescana; card opens in English
- [ ] A real scan on the deployed site returns results (no 401)
- [ ] PROJECT_AUDIT.md checkboxes ticked for shipped items

## Key Dates

| Date | Event |
|------|-------|
| Mon Jul 27 | Sprint start — items 1–3 + 7 on day one (the scale fix is ~90 min and removes the worst defect) |
| Fri Jul 31 | Mid-sprint check: all P0 done? If not, cut stretch entirely |
| Fri Aug 7 | Sprint end — demo the full onboarding → scan → card flow |
