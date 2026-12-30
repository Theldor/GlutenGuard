import type { UserProfile } from "../store";
import { crossContactSeverity, SEVERE_SYMPTOMS } from "../utils/crossContact";
import { written } from "../utils/answers";
import { isUsuallyGluten, namesGluten, SHARED_COOKING } from "./gluten";
import { chatCompletion } from "./openai";

export interface AnalyzedMenuItem {
  id: number;
  name: string;
  price: string | null;
  desc: string;
  tag: "Low Risk" | "Ask First" | "High Risk";
  ask: string | null;
}

export interface MenuOrderEntry {
  type: "heading" | "item";
  text?: string;
  id?: number;
}

export interface AnalysisResult {
  restaurant: string;
  cuisine: string;
  banner: string;
  safe: AnalyzedMenuItem[];
  caution: AnalyzedMenuItem[];
  menuOrder?: MenuOrderEntry[];
  /** What the user typed on the review screen. */
  note?: string;
  /** The profile this scan was checked against. Empty if there wasn't one. */
  checkedFor?: string;
}

const toDataURL = (file: File): Promise<string | null> =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });

/** Reads the photos that can be read, and counts the ones that can't. */
export async function readPhotos(files: File[]) {
  const read = await Promise.all(files.map(toDataURL));
  const photos = read.filter((url): url is string => url !== null);
  return { photos, failed: read.length - photos.length };
}
export const unreadMessage = (n: number) =>
  `${n === 1 ? "1 photo" : `${n} photos`} couldn't be opened. Try adding ${n === 1 ? "it" : "them"} again.`;

const CROSS_CONTACT = [
  "", // I'd rather not say
  "not concerned about minor cross-contact",
  "avoids cross-contact if possible",
  "pretty strict",
  "very strict",
];
const SYMPTOMATIC = ["rarely", "sometimes", "always", "severely"];

/** Conditions that tell the scan something. "Other" and "rather not say" don't. */
const namedConditions = (profile: UserProfile) =>
  profile.condition.filter((c) => c !== "I'd rather not say" && c !== "Other");

/** Summarizes the answers a scan relies on. Empty means we know nothing yet. */
export function describeProfile(profile: UserProfile): string {
  const conditions = namedConditions(profile);
  const blocked = [...profile.customBlockedIngredients, ...profile.additionalRestrictions];
  return [
    conditions.length && `Reason: ${conditions.join(", ")}.`,
    CROSS_CONTACT[profile.crossContamination] && `Cross-contact: ${CROSS_CONTACT[profile.crossContamination]}.`,
    profile.crossContaminationNotes && `Cross-contact notes: ${profile.crossContaminationNotes}.`,
    SYMPTOMATIC[profile.symptomatic] && `Symptomatic: ${SYMPTOMATIC[profile.symptomatic]}.`,
    profile.symptomNotes && `Symptom notes: ${profile.symptomNotes}.`,
    blocked.length && `Also cannot eat: ${blocked.join(", ")}.`,
    profile.otherDietaryPreferences && `Other preferences: ${profile.otherDietaryPreferences}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Whether we know why this person avoids gluten. If not, a scan assumes celiac disease. */
export const hasKnownCondition = (profile: UserProfile) => namedConditions(profile).length > 0;

/** What the AI should assume where the profile is silent. Always the cautious reading. */
export function profileAssumptions(profile: UserProfile): string[] {
  return [
    ...(hasKnownCondition(profile) ? [] : ["They have not said why they avoid gluten. Assume celiac disease."]),
    ...(profile.crossContamination > 0
      ? []
      : ["They have not said how strict they are about cross-contact. Assume very strict."]),
    ...(profile.symptomatic === SEVERE_SYMPTOMS && (profile.crossContamination === 1 || profile.crossContamination === 2)
      ? ["They gave a relaxed answer about cross-contact but react severely. Treat them as very strict about it."]
      : []),
  ];
}

function buildAnalysisPrompt(note: string, profile: UserProfile): string {
  const severity = crossContactSeverity(profile);
  const crossContactRule = severity <= 1
    ? "Cross-contact matters for this user. If a dish is likely to share a fryer, grill, pasta water, cutting board, or toaster with gluten, it is Ask First even when its ingredients are gluten-free."
    : severity === 2
      ? "If a dish is likely to share a fryer or pasta water with gluten, it is Ask First."
      : "Do not mark a dish Ask First for minor cross-contact alone.";

  return `You are a dietary safety assistant. Analyze this restaurant menu and classify every item for this user.

USER PROFILE:
This user avoids gluten: wheat, barley, rye, oats, and anything made from them.
${[describeProfile(profile), ...profileAssumptions(profile)].filter(Boolean).join("\n")}
${note ? `\nExtra context from the user: "${note}"\n` : ""}
RULES:
1. Include every single item visible — food AND drinks. No section may be skipped.
2. Be concise per item: desc in 5 words or fewer, ask in 6 words or fewer.
3. Work section by section in menu order.
4. Classify each item as exactly one of: "Low Risk", "Ask First", or "High Risk".
   - High Risk: contains gluten or something else this user avoids, or is traditionally made with it. Goes in caution[].
   - Ask First: might contain it, or the preparation is unknown and matters. Goes in caution[].
   - Low Risk: nothing on the menu suggests a problem ingredient or a cross-contact risk that matters to this user. Goes in safe[]. It never means guaranteed safe.
   - If you are unsure between two, choose the more cautious one.
   - Gluten as an ingredient is always High Risk, even if the user has few symptoms or is relaxed about cross-contact.
   - ${crossContactRule}
   - If the user's notes or extra context are stricter than these rules, follow the notes.
   - A "gluten-free" label on the menu describes ingredients, not preparation. Apply the cross-contact rule to labeled dishes too.
5. For every item:
   - desc: shortest possible ingredient list or menu description.
   - ask: Low Risk → null. Ask First → one specific question. High Risk → the trigger ingredient only.
6. IDs must be unique integers starting from 1.
7. If the photos do not show a menu, return empty "safe" and "caution" arrays.

SECTION HEADINGS:
- If the menu has visible section headings, include a "menuOrder" array that lists items in exact menu order with heading entries.
- If no section headings are visible, omit "menuOrder" entirely.

Return ONLY valid JSON — no markdown fences, no extra text:
{
  "restaurant": "name from menu, or 'Unknown Restaurant'",
  "cuisine": "cuisine type in 1–2 words",
  "banner": "one sentence on what this user should check first here. Never call a dish or the restaurant safe",
  "safe": [
    { "id": 1, "name": "exact name from menu", "price": "$XX or null", "desc": "description or key ingredients", "tag": "Low Risk", "ask": null }
  ],
  "caution": [
    { "id": 2, "name": "exact name from menu", "price": "$XX or null", "desc": "description or key ingredients", "tag": "Ask First", "ask": "specific question for the server" },
    { "id": 3, "name": "exact name from menu", "price": "$XX or null", "desc": "description or key ingredients", "tag": "High Risk", "ask": "specific trigger ingredient" }
  ],
  "menuOrder": [
    { "type": "heading", "text": "Appetizers" },
    { "type": "item", "id": 2 },
    { "type": "item", "id": 1 },
    { "type": "heading", "text": "Mains" },
    { "type": "item", "id": 3 }
  ]
}`;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" && v !== "null" ? v.trim() : "");

const UNREADABLE = "Unreadable item";
const DEFAULT_QUESTION = "How is this prepared, and does it contain gluten?";

/** The question as text, and whether there was one at all, whatever its format. */
function readAsk(raw: unknown): { ask: string; asked: boolean } {
  const list = (Array.isArray(raw) ? raw : [raw]).filter(
    (v) => v != null && !(typeof v === "string" && /^(null|none|n\/a|-)?$/i.test(v.trim())),
  );
  return { ask: list.map(str).filter(Boolean).join(" "), asked: list.length > 0 };
}

function normalizeItem(raw: unknown, listedAsSafe: boolean, id: number, avoidsContact: boolean, around: string): AnalyzedMenuItem {
  const row = isRecord(raw) ? raw : { name: raw };
  const name = str(row.name);
  const { ask, asked } = readAsk(row.ask);
  const claimed = str(row.tag);
  const desc = (Array.isArray(row.desc) ? row.desc : [row.desc]).map(str).filter(Boolean).join(", ");
  const isSuspect =
    isUsuallyGluten(`${name}, ${desc}`, around) ||
    [name, desc].some((text) => namesGluten(text) || (avoidsContact && SHARED_COOKING.test(text)));
  // When the answer contradicts itself, the more cautious reading wins. A dish
  // is Low Risk only if it has a name and is listed and tagged that way with
  // nothing to ask and no gluten in its description.
  const tag: AnalyzedMenuItem["tag"] =
    /^(high[\s_-]*risk|avoid)$/i.test(claimed)
      ? "High Risk"
      : name && listedAsSafe && claimed === "Low Risk" && !asked && !isSuspect
        ? "Low Risk"
        : "Ask First";
  return {
    id,
    name: name || UNREADABLE,
    price: typeof row.price === "number" ? String(row.price) : str(row.price) || null,
    desc,
    tag,
    ask: ask || (tag === "Ask First" ? DEFAULT_QUESTION : null),
  };
}

const RISK = { "Low Risk": 0, "Ask First": 1, "High Risk": 2 };

const withoutAccents = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/**
 * True when two letters could be one letter typed two ways. A missing accent may
 * be a typo, but two different accents aren't: "dừa" is coconut, "dứa" pineapple.
 */
const sameLetter = (a: string, b: string) =>
  a === b || (withoutAccents(a) === withoutAccents(b) && (a === withoutAccents(a) || b === withoutAccents(b)));

/** When a dish is listed twice with different ratings, every copy gets the most cautious one. */
function matchDuplicates(items: AnalyzedMenuItem[]): AnalyzedMenuItem[] {
  // Ignores punctuation, spacing and missing accents: "Shepherd's Pie" is "Shepherd’s pie".
  const letters = items.map(({ name }) => {
    const plain = name.normalize("NFKC").toLowerCase().replace(/&/g, "and").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
    return [...(plain || name)];
  });
  return items.map((item, i) => {
    if (item.name === UNREADABLE) return item;
    const copies = items.filter(
      (_, j) => letters[i].length === letters[j].length && letters[i].every((letter, k) => sameLetter(letter, letters[j][k])),
    );
    const worst = copies.reduce((a, b) => (RISK[b.tag] > RISK[a.tag] ? b : a));
    return RISK[worst.tag] === RISK[item.tag] ? item : { ...item, tag: worst.tag, ask: worst.ask };
  });
}

/**
 * Turns a model reply into something the results screen can
 * trust. Returns null when it isn't a usable answer.
 */
export function normalizeAnalysis(raw: unknown, avoidsContact = false): AnalysisResult | null {
  if (!isRecord(raw) || !Array.isArray(raw.safe) || !Array.isArray(raw.caution)) return null;

  const rows = [
    ...raw.safe.map((row) => ({ row, listedAsSafe: true })),
    ...raw.caution.map((row) => ({ row, listedAsSafe: false })),
  ];
  // What the menu says above each dish, such as a "Gluten-Free" heading.
  const place = [str(raw.restaurant), str(raw.cuisine)].join(", ");
  const headings = new Map<string, string>();
  let heading = "";
  for (const entry of Array.isArray(raw.menuOrder) ? raw.menuOrder.filter(isRecord) : [])
    if (entry.type === "heading") heading = str(entry.text);
    else headings.set(String(entry.id), heading);
  const around = (row: unknown) => `${place}, ${(isRecord(row) && headings.get(String(row.id))) || ""}`;
  const items = matchDuplicates(rows.map(({ row, listedAsSafe }, i) => normalizeItem(row, listedAsSafe, i + 1, avoidsContact, around(row))));

  // Items are renumbered, so menuOrder has to be translated. If the original
  // ids are missing or repeated we can't tell which dish it means, so drop it.
  const newIds = new Map(rows.map(({ row }, i) => [String(isRecord(row) ? row.id : undefined), i + 1]));
  let menuOrder: MenuOrderEntry[] | undefined;
  if (Array.isArray(raw.menuOrder) && newIds.size === items.length) {
    const unplaced = new Set(items.map((i) => i.id));
    menuOrder = [];
    for (const entry of raw.menuOrder) {
      if (!isRecord(entry)) continue;
      const id = newIds.get(String(entry.id));
      if (entry.type === "heading" && str(entry.text)) menuOrder.push({ type: "heading", text: str(entry.text) });
      else if (entry.type === "item" && id !== undefined && unplaced.delete(id)) menuOrder.push({ type: "item", id });
    }
    if (unplaced.size)
      menuOrder.push({ type: "heading", text: "Other items" }, ...[...unplaced].map((id) => ({ type: "item" as const, id })));
  }

  return {
    restaurant: str(raw.restaurant) || "Unknown Restaurant",
    cuisine: str(raw.cuisine),
    banner: str(raw.banner),
    safe: items.filter((i) => i.tag === "Low Risk"),
    caution: items.filter((i) => i.tag !== "Low Risk"),
    menuOrder,
    note: str(raw.note),
    checkedFor: typeof raw.checkedFor === "string" ? raw.checkedFor : undefined,
  };
}

// Older versions could save this invented sample as if it were a real scan.
const SAMPLE_BANNER = "This restaurant has a gluten-free menu. 4 celiac reviews available.";
export const isSampleScan = (raw: unknown) => isRecord(raw) && raw.banner === SAMPLE_BANNER;

/**
 * Opens a scan saved in history or browser state. Scans from older versions
 * don't record what they were checked for, and some told the AI to mark
 * everything safe, so none of their dishes keep a Low Risk rating.
 */
export function openSavedScan(raw: unknown): AnalysisResult | null {
  const scan = isSampleScan(raw) ? null : normalizeAnalysis(raw);
  if (!scan || scan.checkedFor !== undefined) return scan;
  const unrated = scan.safe.map((i) => ({ ...i, tag: "Ask First" as const, ask: DEFAULT_QUESTION }));
  return { ...scan, banner: "", safe: [], caution: [...unrated, ...scan.caution] };
}

/** A reason not to rely on this scan's ratings, or null if they still apply. */
export function outdatedReason(scan: AnalysisResult, profile: UserProfile): string | null {
  if (scan.checkedFor === undefined)
    return "This is an older scan, and it may not have been checked for gluten. Scan the menu again.";
  if (scan.checkedFor !== describeProfile(profile))
    return "Your dietary profile has changed since this scan. Scan the menu again.";
  return null;
}

export const analyzeMenuPhotos = async (
  photos: string[],
  note: string,
  profile: UserProfile,
): Promise<AnalysisResult> => {
  const { text, truncated } = await chatCompletion(
    [
      {
        role: "user",
        content: [
          { type: "text", text: buildAnalysisPrompt(note, profile) },
          ...photos.map((url) => ({ type: "image_url", image_url: { url, detail: "high" } })),
        ],
      },
    ],
    4096,
  );
  if (truncated)
    throw new Error("This menu is too long to read in one go. Scan fewer pages at a time so nothing is left out.");

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    // Handled below: null is not a usable answer.
  }
  const results = normalizeAnalysis(parsed, crossContactSeverity(profile) <= 2 || written(profile.crossContaminationNotes) !== "");
  if (!results) throw new Error("We couldn't read that menu properly. Try again, or take a clearer photo.");
  if (!results.safe.length && !results.caution.length)
    throw new Error("We couldn't find a menu in that photo. Make sure the menu is clear and fills the frame.");
  // A menu order that lists more dishes than were rated means some were left out.
  const order = isRecord(parsed) && Array.isArray(parsed.menuOrder) ? parsed.menuOrder.filter(isRecord) : [];
  const listed = new Set(order.filter((entry) => entry.type === "item").map((entry) => String(entry.id)));
  const rated = isRecord(parsed) ? [parsed.safe, parsed.caution].flat().map((row) => (isRecord(row) ? row.id : undefined)) : [];
  const ids = new Set(rated.map(String));
  const missing = rated.every((id) => id != null) ? [...listed].some((id) => !ids.has(id)) : listed.size > rated.length;
  if (missing)
    throw new Error("Some dishes on this menu weren't rated. Try again, or scan fewer pages at a time.");
  return { ...results, note, checkedFor: describeProfile(profile) };
};
