import type { CardSection, UserProfile } from "../store";
import { written } from "../utils/answers";
import { crossContactSeverity } from "../utils/crossContact";
import { parseFoods, translations } from "./cardTranslations";
import {
  avoidsOtherVegetable, avoidsUnlistedFood, blockedFoods, checkFoods, dietaryNotes, foodChoices, foodListBasis, isBroadFood, suggestedFoods,
} from "./safeFoods";

export { foodChoices, parseFoods, translations };

// Everything the allergy card says, in one place, so the full card, the
// onboarding summary, and the editor can't drift apart.

const CUSTOM_PREFIX = "custom-";
export const isCustomSection = (id: string) => id.startsWith(CUSTOM_PREFIX);
export const newCustomSectionId = () => `${CUSTOM_PREFIX}${Date.now()}`;

/** Only claim a celiac diagnosis for people who told us they have one. */
function primaryText(profile: UserProfile, lang: string): string {
  const { title, cant } = translations[lang].content;
  return profile.condition.some((c) => /celiac/i.test(c)) ? `${title} ${cant}` : cant;
}

/** Our own content for each standard section, based on their latest answers. */
const DEFAULT_CONTENT: Record<string, (profile: UserProfile) => string> = {
  languages: (profile) => profile.spokenLanguages ?? "",
  primary: (profile) => primaryText(profile, "en"),
  "cross-contamination": (profile) => translations.en.crossContamination[crossContactSeverity(profile)],
  "safe-foods": suggestedFoods,
};
const defaultContent = (id: string, profile: UserProfile) => DEFAULT_CONTENT[id]?.(profile);

export const defaultCardSections = (profile: UserProfile): CardSection[] =>
  Object.entries({
    languages: "Languages I speak",
    primary: "Primary restriction",
    "cross-contamination": "Cross-contamination warning",
    "safe-foods": "Safe ingredients I CAN eat",
  }).map(([id, label]) => ({
    id,
    label,
    content: DEFAULT_CONTENT[id](profile),
    isBold: false,
    isVisible: true,
    isEditable: id !== "languages",
  }));

/** Which of our wordings an edit stands in for. For the food list, what they had written by then. */
const basisOf = (id: string, profile: UserProfile) =>
  id === "safe-foods" ? foodListBasis(profile) : defaultContent(id, profile);

/** Which foods in a food list the card can show, and which it leaves off. */
export const checkSection = (section: CardSection, profile: UserProfile) =>
  checkFoods(section.content, profile, section.editedFrom);

/** True when the card is waiting for them to say which foods they can eat. */
export const needsFoodCheck = (section: CardSection, profile: UserProfile): boolean => {
  const { unsure, reasons } = checkSection(section, profile);
  return section.id === "safe-foods" && (unsure.length > 0 || (!section.content && reasons.length > 0));
};
export const needsFoodChoice = (profile: UserProfile): boolean =>
  getCardSections(profile).some((s) => s.isVisible && needsFoodCheck(s, profile));

/**
 * Broad foods a translated card leaves off. Staff reading it can't read the
 * user's own list of exceptions, so don't promise "vegetables" when one of
 * those exceptions may be one.
 */
export function foodsLeftOffTranslation(profile: UserProfile, lang: string): string[] {
  if (lang === "en") return [];
  const mayInclude = avoidsUnlistedFood(profile)
    ? isBroadFood
    : (food: string) => /^vegetables$/i.test(food) && avoidsOtherVegetable(profile);
  return getCardSections(profile)
    .filter((s) => s.id === "safe-foods" && s.isVisible)
    .flatMap((s) => checkSection(s, profile).shown.filter(mayInclude));
}

/**
 * True when our wording `a` is a stricter warning than our wording `b`. Wording
 * we don't recognize counts as the least strict, so ours is shown over it.
 */
function isStricter(id: string, a: string | undefined, b: string | undefined): boolean {
  const { content, crossContamination } = translations.en;
  const strictestFirst =
    id === "primary" ? [`${content.title} ${content.cant}`, content.cant]
    : id === "cross-contamination" ? crossContamination
    : [];
  const rank = (wording: string | undefined) => {
    const index = strictestFirst.findIndex((w) => w === wording);
    return index < 0 ? strictestFirst.length : index;
  };
  return rank(a) < rank(b);
}

/**
 * The user's saved card settings on top of the current defaults. Sections they
 * haven't edited always follow their latest answers, never an old copy.
 */
export function getCardSections(profile: UserProfile): CardSection[] {
  const saved = profile.cardSettings ?? [];
  const standard = defaultCardSections(profile).map((section) => {
    const match = saved.find((s) => s.id === section.id);
    if (!match) return section;
    // Hiding a mild warning isn't a decision to hide the stricter one that replaces it.
    const hidden = !match.isVisible && !isStricter(section.id, section.content, match.hiddenFrom);
    return {
      ...section,
      isBold: match.isBold,
      isVisible: !hidden,
      ...(match.editedFrom !== undefined ? { content: match.content, editedFrom: match.editedFrom } : {}),
      ...(hidden ? { hiddenFrom: match.hiddenFrom } : {}),
    };
  });
  return [...standard, ...saved.filter((s) => isCustomSection(s.id))];
}

/** Applies an edit, remembering which of our wordings it stands in for. */
export function editCardSection(section: CardSection, content: string, profile: UserProfile): CardSection {
  const text = content.trim();
  const original = defaultContent(section.id, profile);
  if (original === undefined) return { ...section, content: text };
  // Finishing with a food list unchanged says it's still right.
  const confirmsFoods = section.id === "safe-foods" && text !== "";
  if (text === section.content && !confirmsFoods) return section;
  // Clearing the food list hid it, so picking foods again shows it. The eye button's choice stays.
  const isVisible = section.isVisible || (confirmsFoods && section.hiddenFrom === undefined);
  // A list they picked stays theirs, even when it matches what we'd suggest today.
  const isPicked = confirmsFoods && section.editedFrom !== undefined;
  if (text !== "" && (text !== original || isPicked)) {
    // Text first written for a more relaxed answer keeps that mark, so changing
    // a word can't make it replace a stricter warning.
    const { editedFrom } = section;
    const relaxed = editedFrom !== undefined && isStricter(section.id, original, editedFrom);
    return { ...section, isVisible, content: text, editedFrom: relaxed ? editedFrom : basisOf(section.id, profile) };
  }
  // Clearing a warning restores ours. Clearing the food list means "promise
  // nothing", so that hides the section instead of bringing every food back.
  const cleared = section.id === "safe-foods" && text === "";
  return { ...section, isVisible: isVisible && !cleared, content: original, editedFrom: undefined };
}

export const toggleCardSection = (section: CardSection, profile: UserProfile): CardSection => ({
  ...section,
  isVisible: !section.isVisible,
  hiddenFrom: section.isVisible ? defaultContent(section.id, profile) : undefined,
});

/** True when the user's answers have changed since they wrote their own warning. */
export function isOutOfDate(section: CardSection, profile: UserProfile): boolean {
  return (
    (section.id === "primary" || section.id === "cross-contamination") &&
    section.editedFrom !== undefined &&
    section.editedFrom !== defaultContent(section.id, profile)
  );
}

/** True when their wording was written for a more relaxed answer, so the card uses ours instead. */
export const isTooRelaxed = (section: CardSection, profile: UserProfile): boolean =>
  section.editedFrom !== undefined &&
  isStricter(section.id, defaultContent(section.id, profile), section.editedFrom);

/** The user has checked their wording against their new answers and wants to keep it. */
export const keepOwnWording = (section: CardSection, profile: UserProfile): CardSection => ({
  ...section,
  editedFrom: defaultContent(section.id, profile),
});

export interface CardBlock {
  id: string;
  /** A number is a severity from 0 (most severe) to 4. */
  tint: "plain" | "safe" | number;
  label?: string;
  text: string;
  /** English version, shown under a translation. */
  gloss?: { label?: string; text: string };
  bold: boolean;
  /** The user's own words on a translated card. We can't translate these. */
  untranslated?: boolean;
}

export function buildCardBlocks(profile: UserProfile, lang: string): CardBlock[] {
  const translated = lang !== "en";
  const t = translations[lang];
  const en = translations.en;
  const blocks: CardBlock[] = [];

  for (const section of getCardSections(profile)) {
    const { id, isBold: bold, content } = section;
    // An edit replaces our wording on the English card. On a translated card both
    // are shown, since we can't translate theirs. Wording written for a more
    // relaxed answer is left off, so it can't replace or contradict our warning.
    const edited = section.editedFrom !== undefined;
    const showOwn = edited && !isTooRelaxed(section, profile);
    const showStandard = !showOwn || translated;

    if (section.isVisible && id === "languages") {
      const text = profile.spokenLanguages;
      if (text)
        blocks.push({
          id, bold, tint: "plain", label: t.languagesLabel, text,
          gloss: translated ? { label: en.languagesLabel, text } : undefined,
        });
    }

    if (section.isVisible && id === "primary") {
      if (showStandard)
        blocks.push({
          id, bold, tint: 0, text: primaryText(profile, lang),
          gloss: translated ? { text: primaryText(profile, "en") } : undefined,
        });
      if (showOwn) blocks.push({ id: "primary-own", bold, tint: 0, text: content, untranslated: translated });
    }

    // Always shown, right after the main restriction. Both are managed in Profile.
    if (id === "primary") {
      const blocked = blockedFoods(profile).join(", ");
      const needs = dietaryNotes(profile);
      if (blocked)
        blocks.push({ id: "blocked", bold: false, tint: 0, text: `I also cannot eat: ${blocked}`, untranslated: translated });
      if (needs)
        blocks.push({ id: "needs", bold: false, tint: 1, text: `Other dietary needs: ${needs}`, untranslated: translated });
    }

    if (section.isVisible && id === "cross-contamination") {
      const severity = crossContactSeverity(profile);
      // Their own words may be stricter than the answer they picked, and staff
      // reading the translation can't tell. So the translation errs strict.
      const note = written(profile.crossContaminationNotes);
      const shown = (edited || note) && translated ? Math.min(severity, 1) : severity;
      if (showStandard)
        blocks.push({
          id, bold, tint: shown, text: t.crossContamination[shown],
          gloss: translated ? { text: en.crossContamination[shown] } : undefined,
        });
      if (showOwn)
        blocks.push({ id: "cross-contamination-own", bold, tint: shown, text: content, untranslated: translated });
      if (note)
        blocks.push({ id: "cross-contamination-note", bold: false, tint: shown, text: note, untranslated: translated });
    }

    if (section.isVisible && id === "safe-foods") {
      const english = parseFoods(en.content.canList);
      const local = parseFoods(t.content.canList);
      const leftOff = foodsLeftOffTranslation(profile, lang);
      const foods = checkSection(section, profile).shown.filter((f) => !leftOff.includes(f));
      const inLang = foods.map((f) => local[english.findIndex((e) => e.toLowerCase() === f.toLowerCase())] ?? f);
      if (foods.length)
        blocks.push({
          id, bold, tint: "safe",
          text: `${t.content.can} ${inLang.join(lang === "ja" || lang === "zh" ? "、" : ", ")}`,
          gloss: translated ? { text: `${en.content.can} ${foods.join(", ")}` } : undefined,
        });
    }

    if (section.isVisible && isCustomSection(id) && content.trim())
      blocks.push({ id, bold, tint: "plain", text: content, untranslated: translated });
  }
  return blocks;
}

/** Plain-text card for the Copy button. */
export function cardAsText(profile: UserProfile, lang: string): string {
  const line = (b: { label?: string; text: string }) => (b.label ? `${b.label} ${b.text}` : b.text);
  return buildCardBlocks(profile, lang)
    .map((b) => (b.gloss ? `${line(b)}\n${line(b.gloss)}` : line(b)))
    .join("\n\n");
}
