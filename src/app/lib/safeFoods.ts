import type { UserProfile } from "../store";
import { written } from "../utils/answers";
import { parseFoods, translations } from "./cardTranslations";
import { namesGluten } from "./gluten";

// Decides which foods the card may promise the person can eat.
//
// The rule: a food goes on the card only if nothing they wrote could rule it
// out. Any food they name counts as avoided unless the sentence plainly says
// they eat it. If we can't read something they wrote, we promise none of our
// suggested foods until they pick some themselves. The word lists below only
// make the list longer, so a missing word costs convenience, not safety.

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
    "beef pork chicken poultry duck lamb veal turkey bacon ham sausage salami pepperoni prosciutto chorizo steak halal kosher",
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
  "gluten wheat barley rye oat malt spelt semolina couscous bulgur farro seitan bread breadcrumb pasta noodle flour beer cereal cracker celiac coeliac",
);
/** Foods we know aren't on our list. */
const OTHER_FOODS = toWords(
  "sesame tahini mustard lupin lupine sulfite sulphite msg seed honey sugar sweetener sorbitol alcohol wine caffeine coffee tea chocolate cocoa coconut olive oil vinegar yeast spice chili chilli curry cinnamon ginger basil cilantro coriander parsley dill mint cumin paprika turmeric herb salt gelatin additive preservative dye coloring seaweed",
);
/** Words that don't say which food is meant. */
const FILLER_WORDS = toWords(
  "a an the i am my is it to of on in for with without no not non none or nor can cannot t eat free low diet food gluten",
);
/** Everyday English that names no food. One of these also shows a sentence is in English. */
const PLAIN_WORDS = toWords(
  "the my is are am was be been have has had having do does did will would should could this that these those it its if when while because very really also only just please thank thanks sorry hello hi you your we our they and but so all any every some more most much many other else than from after before about at by as up out off me i eat eating ate make makes made give gives get gets getting need needs want like love enjoy prefer try trying avoid avoiding stay away keep use using clean separate shared fresh new wash change glove pan pot fryer grill oil surface utensil board knife kitchen chef cook cooking cooked prepare prepared cross contact contamination careful care safe safely fine ok okay good great bad well better worse sick ill allergic allergy allergies intolerant intolerance sensitive sensitivity reaction react severe severely serious mild strict strictly symptom pain painful cramp cramps bloating bloated fatigue tired headache migraine nausea vomiting rash hive itchy swelling stomach brain fog joint hour day week pregnant doctor medical medicine medication epipen emergency contact call phone name hotel friend child kid son daughter mother father wife husband partner healthy organic spicy spice raw fried plain simple small large meal dish menu restaurant server water ice drink especially sometimes always never usually mostly nothing something anything everything restriction preference dietary religious issue problem trouble trace amount small even too",
);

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
const LOCAL_PARTS = [...LOCAL_NAMES.values()].flat(2);
/** Names in languages written without spaces, longest first. */
const UNSPACED_NAMES = new Set(LOCAL_PARTS.filter((part) => UNSPACED.test(part)).sort((a, b) => b.length - a.length));

/** Needs every word of a name, so "pommes" (apples) isn't "pommes de terre" (potatoes). */
const namesFood = (phrase: string[], food: string) =>
  (LOCAL_NAMES.get(food.toLowerCase()) ?? []).some((name) =>
    name.every((part) => phrase.includes(part) || (UNSPACED_NAMES.has(part) && phrase.some((word) => word.includes(part)))),
  );

/** "Wheat starch" is one product, not every starch, and "ovo-vegetarian" doesn't refuse eggs. */
const specific = (text: string) =>
  text
    .replace(/\b(lacto|ovo)[\s-]?(lacto|ovo)?[\s-]?(?=veg)/gi, "")
    .replace(/\b(wheat|flour|corn|potato|tapioca|rice|modified|food) (starch|tortilla)(e?s)?\b/gi, "$1")
    .replace(/\bwhole[\s-]?grain (?=(bread|pasta|flour|cracker|cereal|toast|bun|roll|tortilla)s?\b)/gi, "");

const phraseWords = cached((text) =>
  [...new Set([...toWords(specific(text)), ...toWords(specific(aliased(text)))])].filter(
    (word) => !FILLER_WORDS.includes(word),
  ),
);

/** Splits a list into entries that each name one food, in any of the card's languages. */
const PHRASE_BREAK =
  /[,;:.!?\n•·・、，。；：/&+()]|(?<!\p{L})(?:and|or|nor|y|e|et|und|oder|ou|o|en|of|ni|né|и|или|και|ή)(?!\p{L})/iu;

export const blockedFoods = (profile: UserProfile) => [
  ...profile.customBlockedIngredients,
  ...profile.additionalRestrictions,
];
/** The "Other dietary preferences" answer, or "" for answers like "None" and "N/A". */
export const dietaryNotes = (profile: UserProfile) => written(profile.otherDietaryPreferences);

/** Lists of things they avoid. */
const avoidedPhrases = (profile: UserProfile) =>
  [...blockedFoods(profile), dietaryNotes(profile)].flatMap((text) => text.split(PHRASE_BREAK)).filter((p) => p.trim());

/** Any hint that a sentence is about something they can't have. */
const REFUSAL =
  /\b(no|not|none|never|without|except|sin|sans|senza|avoid\w*|cannot|can.?t|don.?t|\w+n['’]t|al+[eé]rg\w*|intoleran\w*|sensitiv\w*|react\w*|sick|ill|upsets?|hurts?|problems?|issues?|trouble|severe\w*|anaphyla\w*)\b|アレルギー|알레르기|过敏|過敏|аллерги|αλλεργ/i;
const NO_PROBLEM = /\bno (problem|issue)s?\b/giu;
/** The words a sentence may use, besides foods, and still only say what they do eat. */
const ALLOWING_WORDS = toWords(
  "i we love like enjoy can do eat have am is are fine ok okay good great with and or also really all safely me for to bread gluten",
);
const DIET_WORDS = toWords("vegan vegetarian pescatarian plant animal halal kosher carb starch nightshade allium");
const FOOD_WORDS = FOOD_GROUPS.flatMap(({ words }) => words);

/** "I love rice and eggs" and "No problem with dairy", but not "Anything but eggs is fine". */
const onlyAllows = (sentence: string) =>
  /\b(love|like|enjoy|eat|can have|fine|ok|okay|good|great|no (problem|issue)s?)\b/i.test(sentence) &&
  toWords(
    sentence
      .replace(NO_PROBLEM, " ")
      // "Dairy and gluten free" is a refusal of both. "Gluten-free bread" isn't.
      .replace(/(\b(?:and|or)\s+|[,/&+]\s*)?\bgluten[\s-]free\b/giu, (match, joined) => (joined ? match : " ")),
  ).every((word) => ALLOWING_WORDS.includes(word) || (FOOD_WORDS.includes(word) && !DIET_WORDS.includes(word)));

/** "Don't fry my potatoes in the same oil" is about the oil. */
const HOW_TO_COOK =
  /\b(cook|fry|grill|bake|prepare|serve) my \p{L}+((, and |, | and | or )\p{L}+)*(?= (in|on|with|near|next|alongside|separately|together|using)\b)/giu;
/** "But rice, corn and potatoes are fine", at the end of a sentence and with nothing else in it. */
const EXCEPTION =
  /\bbut \p{L}+( \p{L}+)?((, and |, | and | or | & )\p{L}+( \p{L}+)?)* (is|are) (fine|ok|okay)( for me| to eat)?\W*$/iu;

/** Drops the parts of a sentence about food they do eat. */
function withoutAllowances(sentence: string): string {
  const rest = sentence.replace(NO_PROBLEM, " ").replace(HOW_TO_COOK, " ");
  const found = EXCEPTION.exec(rest);
  if (!found || REFUSAL.test(found[0])) return rest;
  // "I can't eat wheat, but rice is fine" allows rice. "Anything but eggs is fine" doesn't allow eggs.
  const before = rest.slice(0, found.index);
  const lastClause = before.replace(/[\s,]+$/, "").split(",").pop() ?? "";
  const allows = REFUSAL.test(before) && (REFUSAL.test(lastClause) || !/\b(any|every|all|most)/i.test(lastClause));
  return allows ? before : rest;
}

/**
 * Everything else they wrote, one sentence at a time, without the ones that only
 * say what they do eat. A hidden section still counts: it says what they avoid.
 */
const ownSentences = (profile: UserProfile) =>
  (profile.cardSettings ?? [])
    .filter((s) => s.id.startsWith("custom-") || ((s.id === "primary" || s.id === "cross-contamination") && s.editedFrom !== undefined))
    .map((s) => s.content)
    .concat(written(profile.crossContaminationNotes))
    .flatMap((text) => text.split(/[.!?;\n。！？；]/))
    .filter((sentence) => sentence.trim() && !onlyAllows(sentence))
    .map(withoutAllowances);

const symptomSentences = (profile: UserProfile) =>
  written(profile.symptomNotes)
    .split(/[.!?;\n。！？；]/)
    .filter((sentence) => sentence.trim() && !onlyAllows(sentence))
    .map(withoutAllowances);

const namesOurs = (words: string[]) =>
  OUR_FOODS.some((food) => foodWords(food).some((word) => words.includes(word)) || namesFood(words, food));

/** What's left of Japanese, Chinese or Korean text once the foods and common endings are gone. */
const UNSPACED_FILLER =
  /アレルギー|알레르기|过敏|過敏|不耐症?|불내증|食べ(られ|れ)?ません|食べない|入れないで(ください)?|抜き(で)?|お?願いします|なし|ダメ|だめ|です|ます|不能吃|不吃|我|못 ?먹어요|안 ?먹어요|없이|빼고|주세요|[はがをにもとのや和与跟]|[은는이가을를도와과]/gu;

const KNOWN_WORDS = new Set([...FOOD_WORDS, ...GLUTEN_FOODS, ...OTHER_FOODS, ...PLAIN_WORDS, ...LOCAL_PARTS]);
const isKnown = cached((word): boolean => {
  if (UNSPACED.test(word))
    return [...UNSPACED_NAMES].reduce((left, part) => left.split(part).join(""), word).replace(UNSPACED_FILLER, "") === "";
  return KNOWN_WORDS.has(word) || /^\d+$/.test(word);
});
const namesKnownFood = (words: string[]) =>
  namesOurs(words) || words.some((word) => FOOD_WORDS.includes(word) || OTHER_FOODS.includes(word));

/** A described food is readable if we know the food: "aged goat cheese". Otherwise we need every word. */
const isReadable = cached((phrase): boolean => {
  const words = toWords(aliased(phrase)).filter((word) => !FILLER_WORDS.includes(word));
  const unknown = words.filter((word) => !isKnown(word));
  if (unknown.some((word) => /[^\p{Script=Latin}\p{N}]/u.test(word))) return false;
  return unknown.length === 0 || (unknown.length <= 2 && namesKnownFood(words));
});
const isEnglish = (sentence: string) => toWords(sentence).some((word) => PLAIN_WORDS.includes(word));

/** Things they wrote that might rule out a food without our knowing which. */
export const unreadable = (profile: UserProfile): string[] => [
  ...new Set(
    [
      ...avoidedPhrases(profile),
      ...ownSentences(profile).filter((sentence) => !isEnglish(sentence)).flatMap((s) => s.split(PHRASE_BREAK)),
    ]
      .filter((phrase) => !isReadable(phrase))
      .map((phrase) => phrase.trim()),
  ),
];

/** True when they avoid a food that may belong to one of our broader ones, like "vegetables". */
export const avoidsUnlistedFood = (profile: UserProfile) =>
  avoidedPhrases(profile).some((phrase) => {
    const words = phraseWords(phrase);
    return words.some((word) => !GLUTEN_FOODS.includes(word) && !PLAIN_WORDS.includes(word)) && !namesOurs(words);
  });

export const isBroadFood = (food: string) => BROAD_FOODS.includes(food.toLowerCase());

/** What to remember when they write their own list, so we can tell if their answers change later. */
export const foodListBasis = (profile: UserProfile) => {
  const unread = unreadable(profile);
  return suggestedFoods(profile) + (unread.length ? `\n${unread.join("\n")}` : "");
};

/** The words that rule a food out, and which of our foods it is or belongs to. */
const foodMatches = cached((food) => {
  // "Huevos" is also "eggs", so whatever rules out eggs rules it out.
  const named = phraseWords(food.replace(/\p{L}+[\s-]free\b/giu, " "));
  const ruledOutBy = [food, ...OUR_FOODS.filter((ours) => namesFood(named, ours))].flatMap(foodWords);
  // "Cheddar" is a kind of dairy, so "latticini" rules it out too.
  const kinds = OUR_FOODS.filter((ours) => ruledOutBy.includes(toWords(ours)[0]));
  return { ruledOutBy: new Set(ruledOutBy), kinds, hasGluten: namesGluten(food) };
});

/**
 * Sorts a food list into what the card can show and what it can't. `basis` is
 * the one saved with a list they wrote. If it still holds, they picked these
 * foods knowing what we couldn't read.
 */
export function checkFoods(list: string, profile: UserProfile, basis?: string) {
  const phrases = [...avoidedPhrases(profile), ...ownSentences(profile), ...symptomSentences(profile)].map(phraseWords);
  const isLowFodmap = profile.condition.includes("FODMAP Intolerance");
  const isAvoided = (food: string) => {
    const { ruledOutBy, kinds, hasGluten } = foodMatches(food);
    return (
      hasGluten ||
      (isLowFodmap && HIGH_FODMAP.includes(food.toLowerCase())) ||
      phrases.some((phrase) => phrase.some((word) => ruledOutBy.has(word)) || kinds.some((kind) => namesFood(phrase, kind)))
    );
  };
  const foods = parseFoods(list);
  const avoided = foods.filter(isAvoided);
  const unread = unreadable(profile);
  const isUnsure = unread.length > 0 && basis !== foodListBasis(profile);
  const unsure = isUnsure ? foods.filter((food) => isOurs(food) && !avoided.includes(food)) : [];
  return { shown: foods.filter((food) => !avoided.includes(food) && !unsure.includes(food)), avoided, unsure };
}

/** Our starting list, without anything they avoid. Empty if we can't read what they avoid. */
export function suggestedFoods(profile: UserProfile): string {
  if (unreadable(profile).length > 0) return "";
  return checkFoods(translations.en.content.canList, profile).shown.join(", ");
}
