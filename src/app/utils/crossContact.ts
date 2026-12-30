import type { UserProfile } from "../store";

// The profile stores cross-contact strictness in the order the onboarding
// question presents it (onboardingData.ts):
//   0 = "I'd rather not say", 1 = "Not concerned", 2 = "Avoid if possible",
//   3 = "Pretty strict", 4 = "Very strict", and -1 = unanswered.
//
// The allergy-card text variants and severity tints are ordered by SEVERITY:
//   0 = most severe warning → 4 = most flexible note.
//
// These two scales run in opposite directions, so every card-facing consumer
// must translate through this helper. Indexing a severity-ordered array with
// the raw profile value inverts the card's meaning (a "Very strict" user
// would present the most permissive text — the bug this helper fixes).
function crossContactSeverityIndex(profileLevel: number): number {
  switch (profileLevel) {
    case 4: // Very strict → severe: dedicated prep area, trace amounts unsafe
      return 0;
    case 3: // Pretty strict → strict: no shared fryers/boards, crumbs unsafe
      return 1;
    case 2: // Avoid if possible → moderate: clean utensils, avoid shared fryers
      return 2;
    case 1: // Not concerned → flexible: ingredients matter, minor contact okay
      return 4;
    default: // Unanswered or "I'd rather not say" → cautious standard warning.
      // Never map unknown strictness to a permissive message.
      return 1;
  }
}

export const SEVERE_SYMPTOMS = 3;

/**
 * How seriously to treat cross-contact for this person: 0 = most severe → 4 =
 * most flexible. The card and the scan both use this, so they can't disagree.
 * Someone who reacts severely is never treated as relaxed, whatever they
 * answered about cross-contact.
 */
export function crossContactSeverity(profile: UserProfile): number {
  const index = crossContactSeverityIndex(profile.crossContamination);
  return profile.symptomatic === SEVERE_SYMPTOMS ? Math.min(index, 1) : index;
}
