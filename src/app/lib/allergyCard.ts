import type { CardSection, UserProfile } from "../store";
import { crossContactSeverity } from "../utils/crossContact";

// Everything the allergy card says, in one place, so the full card, the
// onboarding summary, and the editor can't drift apart.

interface TranslationEntry {
  flag: string;
  label: string;
  cardTitle: string;
  languagesLabel: string;
  content: {
    title: string;
    cant: string;
    can: string;
    canList: string;
  };
  // Ordered by SEVERITY: 0 (most severe warning) → 4 (most flexible note).
  // Never index with the raw profile value — use crossContactSeverityIndex().
  crossContamination: string[];
}

export const translations: Record<string, TranslationEntry> = {
  en: {
    flag: "🇬🇧",
    label: "English",
    cardTitle: "My Allergy Card",
    languagesLabel: "Languages I speak:",
    content: {
      title: "I have celiac disease.",
      cant: "I cannot eat anything containing wheat, barley, rye, or oats.",
      can: "I CAN safely eat:",
      canList:
        "Rice, corn, potatoes, vegetables, fruit, meat, fish, eggs, dairy, beans",
    },
    crossContamination: [
      "I have SEVERE reactions to gluten. Even trace amounts from shared surfaces, utensils, or airborne flour can make me extremely ill. I need a dedicated gluten-free preparation area, separate cookware, and fresh gloves.",
      "Cross-contact is dangerous for me. Please use clean surfaces, separate utensils, fresh gloves, and avoid shared fryers or cutting boards. Even crumbs can trigger severe symptoms.",
      "Please take care to avoid cross-contact. Use clean utensils and surfaces when preparing my food. Shared fryers should be avoided.",
      "I prefer to avoid cross-contact when possible. Please wipe down surfaces and use clean utensils if convenient.",
      "Minor cross-contact is okay for me, but I still cannot eat foods with gluten as a direct ingredient.",
    ],
  },
  it: {
    flag: "🇮🇹",
    label: "Italiano",
    cardTitle: "La Mia Carta Allergie",
    languagesLabel: "Lingue che parlo:",
    content: {
      title: "Ho la celiachia.",
      cant: "Non posso mangiare nulla che contenga grano, orzo, segale o avena.",
      can: "Posso mangiare in sicurezza:",
      canList:
        "Riso, mais, patate, verdure, frutta, carne, pesce, uova, latticini, fagioli",
    },
    crossContamination: [
      "Ho reazioni GRAVI al glutine. Anche tracce da superfici condivise, utensili o farina nell'aria possono farmi star molto male. Ho bisogno di un'area di preparazione dedicata senza glutine, pentole separate e guanti puliti.",
      "Il contatto incrociato è pericoloso per me. Si prega di usare superfici pulite, utensili separati, guanti puliti ed evitare friggitrici o taglieri condivisi. Anche le briciole possono scatenare sintomi gravi.",
      "Si prega di fare attenzione per evitare il contatto incrociato. Usare utensili e superfici puliti quando si prepara il mio cibo. Evitare friggitrici condivise.",
      "Preferisco evitare il contatto incrociato quando possibile. Si prega di pulire le superfici e usare utensili puliti se conveniente.",
      "Un leggero contatto incrociato va bene per me, ma non posso comunque mangiare cibi con glutine come ingrediente diretto.",
    ],
  },
  ja: {
    flag: "🇯🇵",
    label: "日本語",
    cardTitle: "私のアレルギーカード",
    languagesLabel: "話せる言語：",
    content: {
      title: "私はセリアック病です。",
      cant: "小麦、大麦、ライ麦、オーツ麦を含むものは一切食べられません。",
      can: "安全に食べられるもの：",
      canList:
        "米、とうもろこし、じゃがいも、野菜、果物、肉、魚、卵、乳製品、豆",
    },
    crossContamination: [
      "私はグルテンに対して重篤な反応を起こします。共有された調理面、器具、空気中の小麦粉の微量でも非常に具合が悪くなります。専用のグルテンフリー調理エリア、別の調理器具、清潔な手袋が必要です。",
      "交差汚染は私にとって危険です。清潔な調理面、別々の器具、新しい手袋を使用し、共有のフライヤーやまな板は避けてください。パン粉でも重篤な症状を引き起こします。",
      "交差汚染を避けるようご注意ください。料理を作る際は清潔な器具と調理面を使用してください。共有のフライヤーは避けてください。",
      "可能な限り交差汚染を避けたいと思います。差し支えなければ調理面を拭いて清潔な器具を使用してください。",
      "軽度の交差汚染は問題ありませんが、グルテンを直接材料として含む食品は食べられません。",
    ],
  },
  zh: {
    flag: "🇨🇳",
    label: "中文",
    cardTitle: "我的过敏卡",
    languagesLabel: "我会说的语言：",
    content: {
      title: "我患有乳糜泻。",
      cant: "我不能食用任何含有小麦、大麦、黑麦或燕麦的食物。",
      can: "我可以安全食用：",
      canList: "米饭、玉米、土豆、蔬菜、水果、肉类、鱼类、鸡蛋、乳制品、豆类",
    },
    crossContamination: [
      "我对麸质有严重反应。即使是共用表面、餐具或空气中飘散的面粉微量也会让我非常不适。我需要专用的无麸质准备区域、独立的炊具和干净的手套。",
      "交叉接触对我很危险。请使用清洁的表面、专用餐具和干净的手套，避免共用油炸锅或砧板。即使是碎屑也会引发严重症状。",
      "请注意避免交叉接触。准备我的食物时请使用干净的餐具和表面。应避免使用共用油炸锅。",
      "我希望尽可能避免交叉接触。如果方便的话，请擦拭表面并使用干净的餐具。",
      "轻微的交叉接触对我来说没问题，但我仍然不能食用以麸质作为直接成分的食物。",
    ],
  },
  ko: {
    flag: "🇰🇷",
    label: "한국어",
    cardTitle: "나의 알레르기 카드",
    languagesLabel: "제가 할 수 있는 언어:",
    content: {
      title: "저는 셀리악병이 있습니다.",
      cant: "저는 밀, 보리, 호밀, 귀리가 포함된 어떤 것도 먹을 수 없습니다.",
      can: "저는 안전하게 먹을 수 있습니다:",
      canList: "쌀, 옥수수, 감자, 채소, 과일, 고기, 생선, 계란, 유제품, 콩",
    },
    crossContamination: [
      "저는 글루텐에 심각한 반응을 보입니다. 공용 표면, 조리도구, 공기 중의 밀가루 흔적도 저를 매우 아프게 할 수 있습니다. 전용 글루텐프리 조리 공간, 별도의 조리도구, 새 장갑이 필요합니다.",
      "교차 접촉은 저에게 위험합니다. 깨끗한 표면, 별도의 조리도구, 새 장갑을 사용해 주시고 공용 튀김기나 도마는 피해 주세요. 작은 부스러기도 심각한 증상을 유발할 수 있습니다.",
      "교차 접촉을 피하도록 주의해 주세요. 제 음식을 준비할 때 깨끗한 조리도구와 표면을 사용해 주세요. 공용 튀김기는 피해야 합니다.",
      "가능하면 교차 접촉을 피하고 싶습니다. 편리하시다면 표면을 닦고 깨끗한 조리도구를 사용해 주세요.",
      "약간의 교차 접촉은 괜찮지만, 여전히 글루텐이 직접 재료로 들어간 음식은 먹을 수 없습니다.",
    ],
  },
  fr: {
    flag: "🇫🇷",
    label: "Français",
    cardTitle: "Ma Carte d'Allergies",
    languagesLabel: "Langues que je parle :",
    content: {
      title: "J'ai la maladie cœliaque.",
      cant: "Je ne peux rien manger qui contienne du blé, de l'orge, du seigle ou de l'avoine.",
      can: "Je PEUX manger en toute sécurité :",
      canList:
        "Riz, maïs, pommes de terre, légumes, fruits, viande, poisson, œufs, produits laitiers, haricots",
    },
    crossContamination: [
      "J'ai des réactions GRAVES au gluten. Même des traces provenant de surfaces partagées, d'ustensiles ou de farine en suspension peuvent me rendre extrêmement malade. J'ai besoin d'une zone de préparation sans gluten dédiée, d'ustensiles séparés et de gants neufs.",
      "Le contact croisé est dangereux pour moi. Veuillez utiliser des surfaces propres, des ustensiles séparés, des gants neufs et éviter les friteuses ou planches à découper partagées. Même les miettes peuvent déclencher des symptômes graves.",
      "Veuillez faire attention à éviter le contact croisé. Utilisez des ustensiles et surfaces propres lors de la préparation de mon repas. Les friteuses partagées doivent être évitées.",
      "Je préfère éviter le contact croisé quand c'est possible. Veuillez essuyer les surfaces et utiliser des ustensiles propres si c'est pratique.",
      "Un léger contact croisé est acceptable pour moi, mais je ne peux toujours pas manger d'aliments contenant du gluten comme ingrédient direct.",
    ],
  },
  es: {
    flag: "🇪🇸",
    label: "Español",
    cardTitle: "Mi Tarjeta de Alergias",
    languagesLabel: "Idiomas que hablo:",
    content: {
      title: "Tengo enfermedad celíaca.",
      cant: "No puedo comer nada que contenga trigo, cebada, centeno o avena.",
      can: "PUEDO comer con seguridad:",
      canList:
        "Arroz, maíz, patatas, verduras, fruta, carne, pescado, huevos, lácteos, frijoles",
    },
    crossContamination: [
      "Tengo reacciones GRAVES al gluten. Incluso trazas de superficies compartidas, utensilios o harina en el aire pueden enfermarme mucho. Necesito un área de preparación sin gluten dedicada, utensilios separados y guantes limpios.",
      "El contacto cruzado es peligroso para mí. Por favor use superficies limpias, utensilios separados, guantes nuevos y evite freidoras o tablas de cortar compartidas. Incluso las migas pueden provocar síntomas graves.",
      "Por favor tenga cuidado para evitar el contacto cruzado. Use utensilios y superficies limpias al preparar mi comida. Deben evitarse las freidoras compartidas.",
      "Prefiero evitar el contacto cruzado cuando sea posible. Por favor limpie las superficies y use utensilios limpios si es conveniente.",
      "El contacto cruzado menor está bien para mí, pero aún así no puedo comer alimentos con gluten como ingrediente directo.",
    ],
  },
  ru: {
    flag: "🇷🇺",
    label: "Русский",
    cardTitle: "Моя карточка аллергика",
    languagesLabel: "Языки, на которых я говорю:",
    content: {
      title: "У меня целиакия.",
      cant: "Я не могу есть ничего, содержащего пшеницу, ячмень, рожь или овёс.",
      can: "Я МОГУ безопасно есть:",
      canList:
        "Рис, кукурузу, картофель, овощи, фрукты, мясо, рыбу, яйца, молочные продукты, бобы",
    },
    crossContamination: [
      "У меня ТЯЖЁЛЫЕ реакции на глютен. Даже следы с общих поверхностей, посуды или мучная пыль в воздухе могут сделать меня очень больным. Мне нужна отдельная безглютеновая зона приготовления, отдельная посуда и чистые перчатки.",
      "Перекрёстное загрязнение опасно для меня. Пожалуйста, используйте чистые поверхности, отдельную посуду, чистые перчатки и избегайте общих фритюрниц или разделочных досок. Даже крошки могут вызвать тяжёлые симптомы.",
      "Пожалуйста, будьте осторожны, чтобы избежать перекрёстного загрязнения. Используйте чистую посуду и поверхности при приготовлении моей еды. Следует избегать общих фритюрниц.",
      "Я предпочитаю избегать перекрёстного загрязнения, когда это возможно. Пожалуйста, протрите поверхности и используйте чистую посуду, если это удобно.",
      "Небольшое перекрёстное загрязнение допустимо для меня, но я всё равно не могу есть еду, где глютен является прямым ингредиентом.",
    ],
  },
  el: {
    flag: "🇬🇷",
    label: "Ελληνικά",
    cardTitle: "Η Κάρτα Αλλεργιών Μου",
    languagesLabel: "Γλώσσες που μιλάω:",
    content: {
      title: "Έχω κοιλιοκάκη.",
      cant: "Δεν μπορώ να φάω τίποτα που περιέχει σιτάρι, κριθάρι, σίκαλη ή βρώμη.",
      can: "Μπορώ να φάω με ασφάλεια:",
      canList:
        "Ρύζι, καλαμπόκι, πατάτες, λαχανικά, φρούτα, κρέας, ψάρι, αυγά, γαλακτοκομικά, όσπρια",
    },
    crossContamination: [
      "Έχω ΣΟΒΑΡΕΣ αντιδράσεις στη γλουτένη. Ακόμη και ίχνη από κοινές επιφάνειες, σκεύη ή αιωρούμενο αλεύρι μπορούν να με κάνουν εξαιρετικά άρρωστο. Χρειάζομαι αποκλειστικό χώρο προετοιμασίας χωρίς γλουτένη, ξεχωριστά σκεύη και καθαρά γάντια.",
      "Η διασταυρούμενη επαφή είναι επικίνδυνη για εμένα. Παρακαλώ χρησιμοποιήστε καθαρές επιφάνειες, ξεχωριστά σκεύη, καθαρά γάντια και αποφύγετε κοινές φριτέζες ή σανίδες κοπής. Ακόμη και ψίχουλα μπορούν να προκαλέσουν σοβαρά συμπτώματα.",
      "Παρακαλώ προσέξτε να αποφύγετε τη διασταυρούμενη επαφή. Χρησιμοποιήστε καθαρά σκεύη και επιφάνειες κατά την προετοιμασία του φαγητού μου. Πρέπει να αποφεύγονται κοινές φριτέζες.",
      "Προτιμώ να αποφεύγω τη διασταυρούμενη επαφή όταν είναι δυνατόν. Παρακαλώ σκουπίστε τις επιφάνειες και χρησιμοποιήστε καθαρά σκεύη αν είναι βολικό.",
      "Η μικρή διασταυρούμενη επαφή είναι εντάξει για εμένα, αλλά και πάλι δεν μπορώ να φάω φαγητά με γλουτένη ως άμεσο συστατικό.",
    ],
  },
};

const CUSTOM_PREFIX = "custom-";
export const isCustomSection = (id: string) => id.startsWith(CUSTOM_PREFIX);
export const newCustomSectionId = () => `${CUSTOM_PREFIX}${Date.now()}`;

/** Splits "Rice, corn" or "米、とうもろこし" into items. */
export function parseFoods(list: string): string[] {
  return list.split(/[,、，]/).map((f) => f.trim()).filter(Boolean);
}

/**
 * What makes an "I CAN eat" item untrue. Avoiding a word in the first list rules
 * out everything in the group. Avoiding one in the second rules out that food and
 * the group's general name: no beef means "meat" isn't safe, but chicken is.
 * When unsure, a food is left out: a short list is only inconvenient, a wrong
 * one can make someone ill.
 */
const FOOD_GROUPS = Object.entries({
  rice: ["grain starch carb", ""],
  corn: ["maize grain starch carb", "popcorn polenta cornstarch sweetcorn cornmeal cornflour grits masa tortilla"],
  potatoes: ["nightshade starch carb", "fries"],
  vegetables: [
    "veggies",
    "onion garlic shallot leek tomato pepper mushroom carrot celery broccoli cauliflower cabbage spinach lettuce cucumber zucchini eggplant aubergine asparagus nightshade pea starch",
  ],
  fruit: [
    "",
    "apple banana orange citrus lemon lime strawberry berry blueberry raspberry blackberry cranberry grape kiwi mango peach pear plum cherry pineapple melon avocado carb",
  ],
  meat: [
    "vegetarian vegan pescatarian plant animal",
    "beef pork chicken poultry duck lamb veal turkey bacon ham sausage salami pepperoni steak halal kosher",
  ],
  fish: [
    "seafood vegetarian vegan plant animal",
    "shellfish shrimp prawn crab lobster scallop clam mussel oyster squid tilapia haddock bass salmon tuna cod trout halibut sardine anchovy",
  ],
  eggs: ["vegan plant animal", ""],
  dairy: [
    "milk lactose casein whey vegan plant animal",
    "cheese butter ghee cream yogurt yoghurt cheddar mozzarella parmesan feta carb",
  ],
  beans: ["legume", "lentil chickpea pea soy soya soybean tofu edamame hummus peanut starch carb"],
  // Not on our list, but the user can add foods from these.
  shellfish: ["", "shrimp prawn crab lobster scallop clam mussel oyster squid"],
  nuts: ["", "almond walnut cashew pecan pistachio hazelnut macadamia peanut"],
  grains: ["", "quinoa millet sorghum teff amaranth buckwheat"],
  soy: ["soya soybean", "tofu edamame"],
  poultry: ["", "chicken duck turkey"],
  pork: ["", "bacon ham"],
}).map(([name, [whole, members]]) => ({
  name: toWords(name)[0],
  whole: toWords(`${name} ${whole}`),
  words: toWords(`${name} ${whole} ${members}`),
}));
const ANIMAL_GROUPS = toWords("meat fish eggs dairy shellfish poultry pork");
/** "Almond milk" and "peanut butter" aren't dairy. */
const PLANT_MILK = /\b(almond|coconut|cashew|soy|rice|peanut) (milk|butter|cream|cheese|yogh?urt)\b/g;
const BROAD_FOODS = ["vegetables", "fruit", "meat", "fish", "dairy", "beans"];
/** Already covered by the main restriction, so these don't affect the food list. */
const GLUTEN_WORDS = ["wheat", "barley", "rye", "oat"];
/** Words that don't say which food is meant. */
const FILLER_WORDS = toWords(
  "a an the i am my is it to of on in for with without no not non none or nor can cannot t eat free low diet food gluten",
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
function foodWords(food: string): string[] {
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
}

/** Everyday names that differ from the ones on our cards. */
const OTHER_NAMES: Record<string, string> = {
  corn: "elote кукуруза トウモロコシ コーン",
  potatoes: "papa patata frites картошка πατάτα ジャガイモ ポテト 薯",
  fish: "рыба",
  eggs: "uovo oeuf яйцо αυγό 달걀 たまご タマゴ 玉子 蛋",
  dairy: "leche queso lait fromage latte formaggio молоко сыр γάλα τυρί 牛乳 チーズ 牛奶 奶酪 우유 치즈",
};

/** Our foods in every language, so "huevos" or "卵アレルギー" takes eggs off the list. */
const LOCAL_NAMES = new Map(
  parseFoods(translations.en.content.canList).map((food, i) => [
    food.toLowerCase(),
    [
      ...Object.values(translations).map((t) => toWords(parseFoods(t.content.canList)[i])),
      ...toWords(OTHER_NAMES[food.toLowerCase()] ?? "").map((name) => [name]),
    ],
  ]),
);
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Needs every word of a name, so "pommes" (apples) isn't "pommes de terre" (potatoes). */
const namesFood = (phrase: string[], food: string) =>
  (LOCAL_NAMES.get(food.toLowerCase()) ?? []).some((name) =>
    name.every((part) => (UNSPACED.test(part) ? phrase.some((word) => word.includes(part)) : phrase.includes(part))),
  );

/** The entry is that name and nothing else. "huevos y leche" also names a food we may not know. */
const isLocalName = (phrase: string[], food: string) =>
  (LOCAL_NAMES.get(food.toLowerCase()) ?? []).some((name) => name.join(" ") === phrase.join(" "));

const blockedFoods = (profile: UserProfile) => [
  ...profile.customBlockedIngredients,
  ...profile.additionalRestrictions,
];

/** The "Other dietary preferences" answer, or "" for answers like "None" and "N/A". */
function dietaryNotes(profile: UserProfile): string {
  const text = profile.otherDietaryPreferences.trim();
  return /^[^\p{L}]*(no|none|nothing|nope|nil|n\/?a|(no|none|nothing) (other|else)( (to|add|food|diet|dietary|allerg\w*|intoleranc\w*|restrictions?|preferences?|needs?|requirements?|issues?)){0,3})[^\p{L}]*$/iu.test(text) ? "" : text;
}

/** "Wheat starch" and "whole grain bread" are one product, not every starch or grain. */
const specific = (text: string) =>
  text
    .replace(/\b(wheat|flour|corn|potato|tapioca|rice|modified|food) (starch|tortilla)(e?s)?\b/gi, "$1")
    .replace(/\bwhole[\s-]?grain (?=(bread|pasta|flour|cracker|cereal|toast|bun|roll|tortilla)s?\b)/gi, "");

/** What the user says they avoid, split so each entry names one food, as words. */
const avoidedFoods = (profile: UserProfile) =>
  [...blockedFoods(profile), dietaryNotes(profile)]
    .flatMap((text) => text.split(/[,;.\n/&+()、，。]|\b(?:and|or|nor)\b/i))
    .map((phrase) => toWords(specific(phrase)).filter((word) => !FILLER_WORDS.includes(word)));

/** Any hint that a sentence is about something they can't have. */
const REFUSAL =
  /\b(no|not|none|never|without|except|sin|sans|senza|avoid\w*|cannot|can.?t|don.?t|\w+n['’]t|al+[eé]rg\w*|intoleran\w*|sensitiv\w*|react\w*|sick|ill|upsets?|hurts?|problems?|issues?|trouble|severe\w*|anaphyla\w*)\b|アレルギー|알레르기|过敏|過敏|аллерги|αλλεργ/i;
/** Diets that rule foods out in any sentence: "I'm vegan", "Dairy free please". */
const DIET = /\b(vegan|vegetarian|pescatarian|\p{L}+[\s-]free)\b/giu;
/** Parts of a sentence about food the user does eat: "no problem with", "don't fry my potatoes". */
const ALLOWANCE = /\bno (problem|issue)s?\b|\b(cook|fry|grill|bake|prepare|serve) my \p{L}+/giu;
/** "But rice, corn and potatoes are fine", at the end of a sentence and with nothing else in it. */
const EXCEPTION =
  /\bbut \p{L}+( \p{L}+)?((, and |, | and | or | & )\p{L}+( \p{L}+)?)* (is|are) (fine|ok|okay)( for me| to eat)?\W*$/iu;
const withoutAllowances = (sentence: string) =>
  sentence.replace(ALLOWANCE, " ").replace(EXCEPTION, (clause) => (REFUSAL.test(clause) ? clause : " "));

/** Sentences the user wrote on the card saying they can't have something. */
const ownRefusals = (profile: UserProfile) =>
  (profile.cardSettings ?? [])
    .filter((s) => s.isVisible && (isCustomSection(s.id) || (s.id === "primary" && s.editedFrom !== undefined)))
    .flatMap((s) => s.content.split(/[.!?;\n]/))
    .map(withoutAllowances)
    .flatMap((sentence) => (REFUSAL.test(sentence) ? [sentence] : (sentence.match(DIET) ?? [])))
    .map((sentence) => toWords(specific(sentence)).filter((word) => !FILLER_WORDS.includes(word)));

function isBlocked(food: string, profile: UserProfile): boolean {
  const words = foodWords(food);
  return [...avoidedFoods(profile), ...ownRefusals(profile)].some(
    (phrase) => phrase.some((word) => words.includes(word)) || namesFood(phrase, food),
  );
}

/** Foods in the user's own list that the card leaves off. */
export const foodsLeftOff = (list: string, profile: UserProfile) =>
  parseFoods(list).filter((food) => isBlocked(food, profile));

/** True when the user avoids something we can't match to an item on the food list. */
function avoidsUnlistedFood(profile: UserProfile): boolean {
  const ours = parseFoods(translations.en.content.canList);
  const known = [...ours.flatMap(foodWords), ...GLUTEN_WORDS];
  return avoidedFoods(profile).some(
    (phrase) =>
      phrase.length > 0 &&
      !phrase.some((word) => known.includes(word)) &&
      !ours.some((food) => isLocalName(phrase, food)),
  );
}

/** Only claim a celiac diagnosis for people who told us they have one. */
function primaryText(profile: UserProfile, lang: string): string {
  const { title, cant } = translations[lang].content;
  return profile.condition.some((c) => /celiac/i.test(c)) ? `${title} ${cant}` : cant;
}

export function defaultCardSections(profile: UserProfile): CardSection[] {
  const en = translations.en;
  const base = { isBold: false, isVisible: true, isEditable: true };
  return [
    { ...base, id: "languages", label: "Languages I speak", content: profile.spokenLanguages ?? "", isEditable: false },
    { ...base, id: "primary", label: "Primary restriction", content: primaryText(profile, "en") },
    {
      ...base,
      id: "cross-contamination",
      label: "Cross-contamination warning",
      content: en.crossContamination[crossContactSeverity(profile)],
    },
    {
      ...base,
      id: "safe-foods",
      label: "Safe ingredients I CAN eat",
      content: parseFoods(en.content.canList).filter((f) => !isBlocked(f, profile)).join(", "),
    },
  ];
}

const defaultContent = (id: string, profile: UserProfile) =>
  defaultCardSections(profile).find((s) => s.id === id)?.content;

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
  if (text === section.content) return section;
  if (text !== "" && text !== original) {
    // Text first written for a more relaxed answer keeps that mark, so changing
    // a word can't make it replace a stricter warning.
    const { editedFrom } = section;
    const relaxed = editedFrom !== undefined && isStricter(section.id, original, editedFrom);
    return { ...section, content: text, editedFrom: relaxed ? editedFrom : original };
  }
  // Clearing a warning restores ours. Clearing the food list means "promise
  // nothing", so that hides the section instead of bringing every food back.
  const cleared = section.id === "safe-foods" && text === "";
  return { ...section, content: original, editedFrom: undefined, ...(cleared ? { isVisible: false } : {}) };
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
      const shown = edited && translated ? Math.min(severity, 1) : severity;
      if (showStandard)
        blocks.push({
          id, bold, tint: shown, text: t.crossContamination[shown],
          gloss: translated ? { text: en.crossContamination[shown] } : undefined,
        });
      if (showOwn)
        blocks.push({ id: "cross-contamination-own", bold, tint: shown, text: content, untranslated: translated });
    }

    if (section.isVisible && id === "safe-foods") {
      const english = parseFoods(en.content.canList);
      const local = parseFoods(t.content.canList);
      // Staff reading a translation can't read the user's own list of exceptions,
      // so don't promise "vegetables" when one of those exceptions may be one.
      const skipBroad = translated && avoidsUnlistedFood(profile);
      const foods = parseFoods(content).filter(
        (f) => !isBlocked(f, profile) && !(skipBroad && BROAD_FOODS.includes(f.toLowerCase())),
      );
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
