import type { UserProfile } from "../store";
import { written } from "../utils/answers";
import { parseFoods, translations } from "./cardTranslations";
import { namesGluten } from "./gluten";

// Decides which foods the card may promise the person can eat.
//
// The rule: we don't guess. An entry that is plainly a food, like "eggs" or "no
// dairy", takes that food off the list. Anything else they write means the card
// promises nothing until they've picked the foods themselves. "Plainly" means the
// whole entry matches a name we know: "egg plant" isn't "egg" and "plant". The
// lists below only save people that step, so a missing name costs a tap, not safety.

/** Remembers results, since the same few words are checked every time the card is drawn. */
function cached<T>(work: (text: string) => T): (text: string) => T {
  const results = new Map<string, T>();
  return (text) => {
    if (results.size > 2000) results.clear();
    if (!results.has(text)) results.set(text, work(text));
    return results.get(text)!;
  };
}

/**
 * Avoiding a word in the first list rules out everything in the group. Avoiding
 * one in the second rules out that food and the group's general name: no beef
 * means "meat" isn't safe, but chicken is.
 */
const FOOD_GROUPS = Object.entries({
  rice: ["grain starch carb", ""],
  corn: [
    "maize grain starch carb",
    "popcorn polenta cornstarch sweetcorn cornmeal cornflour hominy choclo mazorca grits masa tortilla",
  ],
  potatoes: ["nightshade starch carb", "fries hash"],
  vegetables: [
    "veggies veg",
    "onion garlic shallot leek tomato pepper mushroom carrot celery broccoli cauliflower cabbage spinach lettuce kale cucumber zucchini courgette squash pumpkin beet radish eggplant aubergine asparagus nightshade allium pea starch",
  ],
  fruit: [
    "fructose",
    "apple banana orange citrus lemon lime strawberry berry blueberry raspberry blackberry cranberry grape kiwi mango peach pear plum cherry pineapple melon avocado carb",
  ],
  meat: [
    "vegetarian vegan pescatarian plant animal",
    "beef pork chicken poultry duck lamb veal turkey bacon ham sausage salami pepperoni prosciutto chorizo steak halal",
  ],
  fish: [
    "seafood vegetarian vegan plant animal",
    "shellfish shrimp prawn crab lobster scallop clam mussel oyster squid crayfish langoustine tilapia haddock bass mackerel eel sushi sashimi caviar roe salmon tuna cod trout halibut sardine anchovy",
  ],
  eggs: ["vegan plant animal", "omelette omelet mayonnaise mayo"],
  dairy: [
    "milk lactose casein whey vegan plant animal",
    "cheese butter buttermilk icecream ghee cream yogurt yoghurt cheddar mozzarella parmesan feta carb",
  ],
  beans: [
    "legume pulse",
    "lentil chickpea pea soy soya soybean soymilk miso tempeh tamari tofu edamame hummus peanut starch carb",
  ],
  // Not on our list, but the user can add foods from these.
  shellfish: ["", "shrimp prawn crab lobster scallop clam mussel oyster squid crayfish langoustine"],
  nuts: ["", "almond walnut cashew pecan pistachio hazelnut macadamia peanut"],
  grains: ["", "quinoa millet sorghum teff amaranth buckwheat"],
  soy: ["soya soybean", "soymilk miso tempeh tamari tofu edamame"],
  poultry: ["", "chicken duck turkey"],
  pork: ["", "bacon ham sausage salami pepperoni prosciutto chorizo"],
}).map(([name, [whole, members]]) => ({
  name: toWords(name)[0],
  whole: toWords(`${name} ${whole}`),
  words: toWords(`${name} ${whole} ${members}`),
}));
const ANIMAL_GROUPS = toWords("meat fish eggs dairy shellfish poultry pork");
/** "Almond milk" and "peanut butter" aren't dairy. */
const PLANT_MILK = /\b(almond|coconut|cashew|soy|rice|peanut) (milk|butter|cream|cheese|yogh?urt)\b/g;
const BROAD_FOODS = ["vegetables", "fruit", "meat", "fish", "dairy", "beans"];
/** Foods most people with a FODMAP intolerance can't have as a whole group. */
const HIGH_FODMAP = ["beans", "dairy", "fruit", "vegetables"];

/** Already covered by the main restriction, so these don't affect the food list. */
const GLUTEN_FOODS = toWords(
  "gluten wheat barley rye oat malt spelt semolina couscous bulgur farro seitan bread breadcrumb pasta noodle flour beer cracker celiac coeliac",
);
/** Foods we know aren't on our list, but that may be a kind of vegetable, fruit or bean. */
const OTHER_FOODS = toWords(
  "mustard lupin lupine sulfite sulphite msg seed sorbitol chocolate cocoa coconut olive oil spice chili chilli curry cinnamon ginger basil cilantro coriander parsley dill mint cumin paprika turmeric herb gelatin additive preservative dye coloring seaweed",
);
/** Foods that aren't on our list and can't be part of anything on it. */
const SEPARATE_FOODS = toWords("sesame tahini honey sugar sweetener alcohol wine caffeine coffee tea vinegar yeast salt");
/** The words around a food, as in "no eggs" and "I'm allergic to eggs". */
const FILLER_WORDS = toWords("and or no any all avoid free low non diet i am m have a an my to allergic allergy intolerant intolerance disease can t cannot don do not eat product");

/** Everyday names, including German, Portuguese and Dutch, that differ from the ones on our cards. */
const OTHER_NAMES: Record<string, string> = {
  rice: "reis rijst",
  corn: "elote milho кукуруза トウモロコシ コーン",
  potatoes: "papa patata frites batata kartoffel kartoffeln aardappel aardappelen картошка πατάτα ジャガイモ ポテト 薯",
  vegetables: "gemüse groente vegetais",
  fruit: "obst frucht",
  meat: "fleisch vlees",
  fish: "fisch peixe vis рыба",
  eggs: "ei eier eieren ovo uovo oeuf яйцо αυγό 달걀 たまご タマゴ 玉子 蛋",
  dairy: "leche leite milch melk käse kaas queijo queso lait fromage latte formaggio молоко сыр γάλα τυρί 牛乳 チーズ 牛奶 奶酪 우유 치즈",
  beans: "bohne bohnen feijão bonen",
};

/** Word forms, spellings, diets and other languages that a list of names can't cover. */
const ALIASES: [RegExp, string][] = [
  [/\btree[\s-]?(?=nuts?\b)|\bred (?=meat\b)|(?<=\bsoya? )sauce\b/giu, " "],
  [/vegan\p{L}+|v[eé]g[eé]tal(ien|ian)\p{L}*|v[eé]gane?|веган\p{L}*|ビーガン|ヴィーガン|純素|纯素|비건|β[ίι]γκαν/giu, " vegan "],
  [/(?<!ovo[\s-]?)\blacto[\s-]?veg\p{L}*/giu, " vegetarian egg "],
  [/(?<!lacto[\s-]?)\bovo[\s-]?veg\p{L}*/giu, " vegetarian dairy "],
  [/\bketo(genic)?\b/giu, " carb "],
  [/\b(paleo|whole ?30)\b/giu, " grain potato dairy bean "],
  [/\bfodmaps?\b/giu, " bean dairy fruit vegetable "],
  [/pes[ck]etarian\p{L}*/giu, " pescatarian "],
  [/\bmeatless\b/giu, " meat "],
  [/veg[ei]t[ae]rian\p{L}*|v[eé]g[eé]tari\p{L}*|\bveggie\b|вегетариан\p{L}*|ベジタリアン|素食|吃素|채식|χορτοφ[άα]γ\p{L}*/giu, " vegetarian "],
  [/l[aá]cte\p{L}*|lactosa|lattosio|laktos\p{L}*|лактоз\p{L}*|λακτ[όο]ζ\p{L}*|乳糖|유당|ミルク|乳製品|乳制品|乳(?!糜)|奶|молок\p{L}*|молочн\p{L}*|сыр\p{L}*/giu, " milk "],
  [/яиц\p{L}*|яйц\p{L}*|α[υβ]γ\p{L}*|エッグ|タマゴ|鶏卵/giu, " egg "],
  [/кукуруз\p{L}*|καλαμποκ\p{L}*|粟米/giu, " corn "],
  [/карто[фш]\p{L}*/giu, " potato "],
  [/(?<!\p{L})рис[ауеом]*(?!\p{L})|ρ[υύ]ζ\p{L}*|ご飯|ごはん|ライス|お米|밥/giu, " rice "],
  [/рыб\p{L}*/giu, " fish "],
  [/мяс\p{L}*/giu, " meat "],
  [/\bnon(?=dairy)/giu, " "],
  [/(\p{L}{3,})(free|less)\b/giu, "$1 "],
];
const aliased = cached((text) =>
  ALIASES.reduce((t, [form, name]) => t.replace(form, name), text.normalize("NFKC")),
);

function singular(word: string): string {
  return word.replace(/ies$/, "y").replace(/(o|ch|sh|x|ss)es$/, "$1").replace(/([^s])s$/, "$1");
}

/** Lowercase words without accents or plural endings, so "Huevos" and "maiz" match "huevo" and "maíz". */
function toWords(text: string): string[] {
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase();
  return plain.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(singular);
}

/** Every word that rules this food out if the user avoids it. */
const foodWords = cached((food): string[] => {
  const isVegan = /\b(vegan|plant[\s-]based)\b/i.test(food);
  const freeOf = [...food.matchAll(/(\p{L}+)[\s-]free\b/giu)].flatMap((match) => toWords(match[1]));
  const own = toWords(food.replace(/\p{L}+[\s-]free\b|\bvegan\b|\bplant[\s-]based\b/giu, " "));
  const groups = FOOD_GROUPS.filter(({ name, words }) => {
    if (!own.some((word) => words.includes(word)) || freeOf.includes(name)) return false;
    if (isVegan && ANIMAL_GROUPS.includes(name)) return false;
    return name !== "dairy" || toWords(own.join(" ").replace(PLANT_MILK, " ")).some((word) => words.includes(word));
  });
  return [...own, ...groups.flatMap(({ name, whole, words }) => (own.includes(name) ? words : whole))]
    .filter((word) => !freeOf.includes(word));
});

const OUR_FOODS = parseFoods(translations.en.content.canList);
const isOurs = (food: string) => OUR_FOODS.some((ours) => ours.toLowerCase() === food.toLowerCase());

/** Our foods in every language, so "huevos" or "卵アレルギー" takes eggs off the list. */
const LOCAL_NAMES = new Map(
  OUR_FOODS.map((food, i) => [
    food.toLowerCase(),
    [
      ...Object.values(translations).map((t) => toWords(parseFoods(t.content.canList)[i])),
      ...toWords(OTHER_NAMES[food.toLowerCase()] ?? "").map((name) => [name]),
    ],
  ]),
);
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
/** Names in languages written without spaces, longest first. */
const UNSPACED_NAMES = new Set([...LOCAL_NAMES.values()].flat(2).filter((part) => UNSPACED.test(part)).sort((a, b) => b.length - a.length));

/** Needs every word of a name, so "pommes" (apples) isn't "pommes de terre" (potatoes). */
const namesFood = (phrase: string[], food: string) =>
  (LOCAL_NAMES.get(food.toLowerCase()) ?? []).some((name) =>
    name.every((part) => phrase.includes(part) || (UNSPACED_NAMES.has(part) && phrase.some((word) => word.includes(part)))),
  );

/** "Wheat starch" is one product, not every starch, and "ovo-vegetarian" doesn't refuse eggs. */
const specific = (text: string) =>
  text
    .replace(/\b(lacto|ovo)[\s-]*(lacto|ovo)?[\s-]*(?=veg)/gi, "")
    .replace(/\b(wheat|flour|corn|potato|tapioca|rice|modified|food) (starch|tortilla)(e?s)?\b/gi, "$1")
    .replace(/\bwhole[\s-]?grain (?=(bread|pasta|flour|cracker|cereal|toast|bun|roll|tortilla)s?\b)/gi, "");

/** The words that could name a food, so "no pork" doesn't rule out "bread with no gluten". */
const wordsIn = cached((text) =>
  [...new Set([...toWords(specific(text)), ...toWords(specific(aliased(text)))])].filter(
    (word) => !FILLER_WORDS.includes(word),
  ),
);

export const blockedFoods = (profile: UserProfile) => [
  ...profile.customBlockedIngredients,
  ...profile.additionalRestrictions,
];
/** The "Other dietary preferences" answer, or "" for answers like "None" and "N/A". */
export const dietaryNotes = (profile: UserProfile) => written(profile.otherDietaryPreferences);

/** What they typed in the block list. There, なし is a pear, not "none". */
const blockedEntries = (profile: UserProfile) =>
  blockedFoods(profile).map((text) => (text.trim() === "なし" ? "なし" : written(text))).filter(Boolean);

/** Everything they typed that might rule out a food. A hidden section still counts. */
const entries = (profile: UserProfile): string[] =>
  [
    ...blockedEntries(profile),
    ...[
      profile.otherDietaryPreferences,
      profile.symptomNotes,
      profile.crossContaminationNotes,
      ...(profile.cardSettings ?? [])
        .filter((s) => s.id.startsWith("custom-") || (s.id !== "safe-foods" && s.editedFrom !== undefined))
        .map((s) => s.content),
    ].map(written).filter(Boolean),
  ];

const FOOD_WORDS = new Set([...FOOD_GROUPS.flatMap(({ words }) => words), ...GLUTEN_FOODS, ...OTHER_FOODS, ...SEPARATE_FOODS]);

const asOneName = (text: string) => toWords(text).join(" ");
const DIETS = new Set(
  `vegan, vegano, vegana, végane, végétalien, végétalienne, veganer, веган, ビーガン, ヴィーガン, 純素, 纯素, 비건,
  vegetarian, vegetariano, vegetariana, végétarien, végétarienne, vegetarier, vegetarisch, вегетарианец, вегетарианка,
  ベジタリアン, 素食, 채식, χορτοφάγος, lacto vegetarian, ovo vegetarian, lacto-ovo vegetarian, ovo-lacto vegetarian,
  pescatarian, pescetarian, plant based, keto, ketogenic, paleo, whole30, whole 30, fodmap, halal, celiac, coeliac, gluten`
    .split(",").map(asOneName),
);
/**
 * Every name an entry can match, whole. "Veg" is left out, since it can also mean
 * vegetarian, and so are things found in foods whose names don't show it.
 * Diets have their own list: "non-dairy" refuses dairy, but "non-vegetarian" eats meat.
 */
const FOOD_NAMES = new Set([
  ...[...FOOD_WORDS].filter((word) => !toWords("veg veggie vegetarian vegan pescatarian halal plant animal fructose sorbitol lupin lupine").includes(word)),
  ...[...LOCAL_NAMES.values()].flat().map((name) => name.join(" ")),
  ...`tree nuts, red meat, soy sauce, soya sauce, peanut butter, cream cheese, ice cream, cow's milk, goat's milk, soy milk, almond milk,
  coconut milk, olive oil, sesame seeds, wheat flour, corn flour, rice flour, wheat starch, corn starch, potato starch, flour tortilla,
  corn tortilla, wheat bread, rye bread, whole grain bread, lactosa, lattosio, laktose, лактоза, λακτόζη, 乳糖, 유당, 乳製品, 乳制品`
    .split(",").map(asOneName),
]);
const PLAIN_FOOD = [
  /^(?:(?:no|avoid|low|non) )?(.+)$/,
  /^i (?:avoid|(?:can t|cannot|don t|do not) (?:eat|have)) (.+)$/,
  /^(?:no )?(.+) product$/,
  /^(?:i (?:a?m) )?(.+) (?:free|intolerant)$/,
  /^(?:i have (?:an? )?)?(.+) (?:allergy|allergic|intolerance)$/,
  /^(?:i (?:a?m) )?(?:allergic|intolerant) to (.+)$/,
  /^(?:i have (?:an? )?)?(?:allergy|intolerance) to (.+)$/,
  /^(?:no|low) (.+) diet$/,
  /^(.+) free diet$/,
];
const PLAIN_DIET = [/^(?:low )?(.+?)(?: diet)?$/, /^i (?:a?m) (?:an? )?(.+)$/, /^(?:i have )?(.+) disease$/, /^i have (.+)$/];

/** "Eggs, no dairy" is two entries in one. */
const partsOf = cached((text) =>
  text
    .normalize("NFKC")
    .replace(/アレルギー|알레르기|过敏|過敏/g, " allergy ")
    .split(/[,;:.()\n\r/&+•·、。・]|(?:^|\s)[-–—]+(?=\s)|\b(?:and|or)\b/iu)
    .filter((part) => part.trim()),
);

/** True when every part of an entry is a name we know, so we can tell exactly what it rules out. */
const isPlain = cached((text): boolean => {
  // Any other symbol, like an emoji or a tick, could change the meaning.
  if (/[^\p{L}\p{M}\p{N}\s,;:.()/&+•·、。・'’"“”–—-]/u.test(text.normalize("NFKC"))) return false;
  const parts = partsOf(text).map(asOneName);
  const matches = (part: string, forms: RegExp[], names: Set<string>) =>
    forms.some((form) => names.has(part.match(form)?.[1] ?? ""));
  return parts.length > 0 && parts.every((part) => matches(part, PLAIN_FOOD, FOOD_NAMES) || matches(part, PLAIN_DIET, DIETS));
});

/** True when they avoid a food that may belong to one of our broader ones, like "vegetables". */
export const avoidsUnlistedFood = (profile: UserProfile) =>
  [...blockedEntries(profile), dietaryNotes(profile)].filter(Boolean).some((text) => !isPlain(text)) ||
  // Elsewhere only a comment that names a food counts, so "please change your gloves" doesn't.
  entries(profile).some((text) =>
    wordsIn(text).some((word) => OTHER_FOODS.includes(word) || (!isPlain(text) && FOOD_WORDS.has(word) && !GLUTEN_FOODS.includes(word))),
  );

export const isBroadFood = (food: string) => BROAD_FOODS.includes(food.toLowerCase());

/** What they had written when they picked their foods, so we can tell what's new since. */
export const foodListBasis = (profile: UserProfile) => JSON.stringify(entries(profile));

/** Entries they hadn't written yet when they picked their foods. */
function newEntries(profile: UserProfile, basis: string | undefined): string[] {
  let seen: unknown;
  try { seen = JSON.parse(basis ?? "[]"); } catch {}
  return entries(profile).filter((text) => !(Array.isArray(seen) && seen.includes(text)));
}

/** The words that rule a food out, and which of our foods it is or belongs to. */
const foodMatches = cached((food) => {
  // "Huevos" is also "eggs", so whatever rules out eggs rules it out.
  const named = wordsIn(food.replace(/\p{L}+[\s-]free\b/giu, " "));
  const ruledOutBy = [food, ...OUR_FOODS.filter((ours) => namesFood(named, ours))].flatMap(foodWords);
  // "Cheddar" is a kind of dairy, so "latticini" rules it out too.
  const kinds = OUR_FOODS.filter((ours) => ruledOutBy.includes(toWords(ours)[0]));
  return { ruledOutBy: new Set(ruledOutBy), kinds, hasGluten: namesGluten(food) };
});

/**
 * Sorts a food list into what the card can show, what they avoid, and what they
 * need to check first. `basis` is the one saved when they picked these foods.
 * `reasons` are the entries that need checking.
 */
export function checkFoods(list: string, profile: UserProfile, basis?: string) {
  const all = entries(profile);
  const plain = all.filter(isPlain).map((text) => partsOf(text).map(asOneName).flatMap(wordsIn));
  const names = new Set(all.map(asOneName));
  const isLowFodmap = profile.condition.includes("FODMAP Intolerance");
  const isAvoided = (food: string) => {
    const { ruledOutBy, kinds, hasGluten } = foodMatches(food);
    return (
      hasGluten ||
      names.has(asOneName(food)) ||
      (isLowFodmap && HIGH_FODMAP.includes(food.toLowerCase())) ||
      plain.some((words) => words.some((word) => ruledOutBy.has(word)) || kinds.some((kind) => namesFood(words, kind)))
    );
  };
  const added = newEntries(profile, basis);
  const unclear = added.filter((text) => !isPlain(text));
  const foods = parseFoods(list);
  const avoided = foods.filter(isAvoided);
  // We know what rules out our own foods. For one they typed, any new entry might.
  const unsure = foods.filter((food) => !avoided.includes(food) && (isOurs(food) ? unclear : added).length > 0);
  return {
    shown: foods.filter((food) => !avoided.includes(food) && !unsure.includes(food)),
    avoided,
    unsure,
    reasons: unsure.some((food) => !isOurs(food)) ? added : unclear,
  };
}

/** Our starting list, without anything they avoid. Empty if they wrote something only they can judge. */
export const suggestedFoods = (profile: UserProfile): string =>
  checkFoods(translations.en.content.canList, profile).shown.join(", ");

/** Foods that are often served as a vegetable, though our list names them separately. */
export const avoidsOtherVegetable = (profile: UserProfile) =>
  checkFoods("corn, potatoes, beans, avocado", profile).avoided.length > 0;

/** The common foods to choose from, without any they plainly avoid. */
export const foodChoices = (profile: UserProfile): string[] => {
  const { avoided } = checkFoods(translations.en.content.canList, profile);
  return OUR_FOODS.filter((food) => !avoided.includes(food));
};
