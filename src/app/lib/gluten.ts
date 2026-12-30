// A backstop for when a dish's own words contradict its rating. Not a full list.
const GLUTEN_WORDS =
  /\b(gluten|glutine|(whole)?wheat\w*|wholemeal|barley|rye|oat(s|meal|cakes?)?|malt(ed)?|flour(ed)?|(bread)?crumbed|crumb[ -]coated|(flat|corn|short|ginger)?bread(s|ed|ing|crumbs?|sticks?)?|batter(ed)?|panko|tempura|croutons?|semolina|cous ?cous|seitan|bulgh?ur|spelt|farro|durum|pastas?|macaroni|egg noodles?|spaghetti|udon|ramen|sourdough|brioche)\b/i;
// Foods and sauces normally made with wheat or barley, though their names don't say so.
const USUALLY_WHEAT =
  /\b(toasts?|toasties?|buns?|bagels?|baguettes?|croissants?|ciabatta|focaccia|pitas?|naan|roti|chapatis?|parathas?|muffins?|crumpets?|scones?|biscuits?|pretzels?|matzoh?|crackers?|stuffing|(egg|bread|dinner|lobster|cinnamon) rolls?|sandwich(es)?|paninis?|bruschetta|crostini|wraps?|(cheese|ham)?burgers?|hot ?dogs?|burritos?(?! bowl)|quesadillas?|chimichangas?|pizzas?|calzones?|noodles?|lasagn[ae]|penne|fettuccin[ei]|linguin[ei]|rigatoni|ravioli|tortellini|tagliatelle|pappardelle|cannelloni|bucatini|orecchiette|farfalle|fusilli|ziti|orzo|gnocchi|carbonara|mac (and|&|n|'n') cheese|(lo|chow) mein|yakisoba|soba|wontons?|gyozas?|dumplings?|pot ?stickers?|bao|pancakes?|waffles?|crepes?|cakes?|cheesecakes?|cupcakes?|brownies?|cookies?|pies?|pastr(y|ies)|cobbler|do(ugh)?nuts?|churros?|tiramisu|cannoli|eclairs?|strudel|baklava|ph?[iy]llo|filo|schnitzel|(ton)?katsu|milanese|fritters?|nuggets?|chicken (tenders?|fingers?|strips)|fried chicken|onion rings?|(fish|cod|haddock) (and|&|n) chips)\b/i;
// The same in the app's other languages. No \b around Japanese, which has no spaces.
const MORE_WHEAT =
  /\b(mozzarella sticks|(fried )?calamari (fritti|rings)|fried calamari|corn ?dogs?|grilled cheese|blt|reuben|patty melt|quiche|empanadas?|samosas?|spring rolls?|chicken parm(esan|igiana)?|meatballs?|tabb?ouleh?|toffee pudding|tagliolini|paccheri|cotolett[ae]|fritt[oi]( misto)?|panin[oi]|cacio e pepe|farina di grano|impanat[aoie]|croquetas?|bocadillos?|hamburguesas?|fideua|rebozad[oa]s?|empanad[oa]s?|harina de trigo|croque[ -](monsieur|madame)|pates (fraiches|au|aux|a la)|tartines?|pane|banh mi|okonomiyaki|takoyaki|katsudon)\b|天ぷら|天婦羅|ラーメン|うどん|餃子|かつ(?!お)|カツ(?!オ)|(?<!シャン|フライ|ジャ)パン(?!ナ|プキン|チ)|小麦|そば|焜きそば|お好み焼き|たこ焼き|パスタ|ピザ/i;
const USUALLY_WHEAT_SAUCE = /\b(soy (sauce|glaze)|shoyu|teriyaki|hoisin|gravy|roux|b[eé]chamel|beers?(?!-can)|lagers?|ales?|stouts?|pilsners?)\b/i;
const OTHER_SAUCE = /\b(tamari|coconut aminos|(root|ginger) (beer|ale))\b/i;
// Removed before the first check, so almond flour isn't mistaken for wheat flour.
// One word may sit between the label and the food: "gluten-free penne pasta".
const GLUTEN_FREE_KINDS =
  /\b((gluten\W?free|gf)( (penne|fusilli|rigatoni|linguine|fettuccine|corn|rice|garlic|white|brown|seeded|artisan|toasted|house|homemade|all-purpose|sandwich|burger|pizza|banana|beer|tempura|egg))? (flour(ed)?|(flat|corn|short|ginger)?bread(s|sticks?|crumbs?|ed|ing)?|batter(ed)?|panko|pastas?|spaghetti|macaroni|noodles?|ramen|udon|croutons?|tempura|(sourdough|brioche)( (bread|toast|buns?|rolls?))?)|(bread|pasta|spaghetti)(?= (\((gluten\W?free|gf)\)|with no gluten|without gluten))|gluten\W?free|(no|without|free (of|from)) gluten|(rice|lentil|gram|chickpea)( flour)? batter|(rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil) (flour|pasta)|spaghetti squash|wheat[ -]free)\b/gi;
// "Gluten-free bread available" means the dish normally comes with ordinary bread.
const GLUTEN_FREE_LABEL = /\b((gluten|wheat)\W?free|gf)\b/i;
const OFFERED = /\b(avail|opt(ions?)?\b|request|sub(stitut|\b)|swap|can be|ask for|make it|upgrade|or (gluten|gf)|dispon|opcion|pos+ibi?le\b|pedido|consult|richiesta|demande)|[+$£€]\W*\d/i;
const NOT_GLUTEN_FREE =
  /\b(not|isn.?t|no|non)[ -](\w+ )?((gluten|wheat)\W?free|gf)\b|\b(not|isn.?t|un)\W?(\w+\W+)?(safe|suitable|recommended) for (\w+ ){0,3}(co?eliac|gluten)/i;
// The same phrase says the label doesn't hold, holds only on request, or leaves something out.
const GLUTEN_FREE_CLAIM = /\b(gluten|wheat)\W?free\b|\bgf\b|\b(no|without|free (of|from))[ -]gluten\b|\bco?eliacs?\b/gi;
const QUALIFIED =
  /\b(not|never|unable|avoid|un(safe|suitable)|cannot|\w+n['\u2019]t|guarantee\w*|can|could|may|ask|if|when|unless|upon|ahead|except|excluding|excl|without|minus|sans|but|regular|normal|standard|add|choose|choice|specify|replace|possible|offered|version|w\/o|mod(s|if\w*)?|hold|demand|preferred|charge|easily|mostly|nearly)\b|\bextra( for\b|\s*$)|\d\W*[$\u00a3\u20ac]|\b\d{1,2}\.\d\d\b/i;
// Gluten-free option, gluten-free available, or a mark that points to a footnote.
const GF_CODE = /\bgf([-/.]?[oa]{1,2}\b| ?\([oa]{1,2}\))|(?<!\*)\b(gluten\W?free|gf) ?[*\u2020\u2021]/i;
// "GF, no bun" holds only once the bun is left off. "GF, no dairy" is a full claim.
const LEFT_OFF =
  /\b(no|w\/o|without|minus|sans|hold|omit|skip|remove)( the| any)? (\w+ )?(buns?|bread|toast|pitas?|naan|rolls?|muffins?|croutons?|crackers?|crust|wraps?|tortillas?|noodles?|pasta|breading|batter|flour|crumbs?|breadcrumbs?|wontons?|(soy )?sauce|gravy)\b/i;
const isQualified = (text: string) =>
  GF_CODE.test(text) ||
  (GLUTEN_FREE_LABEL.test(text) && LEFT_OFF.test(text)) ||
  text.split(/[,;()|]|\.(?!\d)|\s[-\u2013\u2014]\s/).some((phrase) => {
    const rest = phrase.replace(GLUTEN_FREE_CLAIM, " ");
    return rest !== phrase && (QUALIFIED.test(rest) || OFFERED.test(phrase));
  });

// A name can end in the label ("Paella sin gluten"), unless the words before it make it an offer.
const NAMED_WITHOUT =
  /(?<!\b(options?|opzion[ei]|version\w*|tambien|aussi|anche|no|non|pas|o|ou|oppure|puede|peut|puo)\b[\w ']*)(?<=\w\s+|\s[-\u2013\u2014]\s+)(senza glutine|sin gluten|sans gluten)(?=\s*$)/gi;

/** Other spellings: "croûtons" is croutons, "G.F." is gf, "gluten & dairy free" is gluten-free. */
const plain = (text: string, isName = false) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bg[./] ?f\b/gi, "gf")
    .replace(/\bzero[ -]gluten\b/gi, "no gluten")
    .replace(/(\b(contains?|has|with)\W+)?\bgluten-?(( (and|or|&) |[/&+])(dairy|lactose|nut|soy|egg|sugar|wheat|grain)-?)+[ -]free\b/gi, (all, contains) => (contains ? all : "gluten-free"))
    // Only as a label of its own or right after the food, since "opción sin gluten" is an offer.
    .replace(/(?<=(^|[,.;|([]|\b(pizza|pan|pain|pane|pasta|pates|spaghetti|pancakes|torta|tarta|cerveza|birra|biere))\s*)(senza glutine|sin gluten|sans gluten)(?=\s*($|[,.;|)\]]))/gi, "gluten-free")
    .replace(isName ? NAMED_WITHOUT : /(?!)/g, "gluten-free")
    .normalize("NFC"); // Japanese letters come apart above

/** True when the text names a gluten food, or says a gluten-free label doesn't fully hold. */
export const namesGluten = (raw: string, isName = false) => {
  const text = plain(raw, isName);
  return (
    (GLUTEN_FREE_LABEL.test(text) && OFFERED.test(text)) ||
    NOT_GLUTEN_FREE.test(text) ||
    isQualified(text) ||
    GLUTEN_WORDS.test(text.replace(GLUTEN_FREE_KINDS, ""))
  );
};

// Foods made from another grain. They don't answer for the rest of the plate: wonton soup with
// rice noodles still has wontons, and a cauliflower-crust pizza is worth asking about.
const OTHER_GRAIN =
  /\b((rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil|zucchini|courgette|glass|kelp|shirataki) (flour|pasta|noodles?|tortillas?|paper|batter)|rice (cakes?|crackers?|buns?|paper|vermicelli( noodles?)?)|(rice|lentil|chickpea)( (and|&) (rice|lentil))? (crepes?|pancakes?)|lettuce[ -](wraps?|cups?))\b/gi;

const WHEAT_FOOD = [USUALLY_WHEAT, MORE_WHEAT, USUALLY_WHEAT_SAUCE].map((list) => list.source.match(/^\\b(\(.*\))\\b/)![1]).join("|");
const PART = "(buns?|crust|base|dough|batter|breading|sauce|dressing|filling|patty|fries|rice|pan|pains?|pane|pate|masa|salsa)";
const AND = "(&|\\b(and|y|et|e)\\b)";

const LABEL = "(gluten\\W?free|gf|(no|without|free (of|from)) gluten)";
const SURE = "((naturally|certified|completely|totally|100%|all|dedicated) )*";
const CODE = "(v|vg|ve|df|nf)";
const TAG = `(${SURE}${LABEL}|${CODE}|vegan|vegetarian|(dairy|nut)\\W?free)`;
const TAGS = `${TAG}((\\s*[/&+,]\\s*|\\s+(and\\s+)?)${TAG})*`;
const HAS_LABEL = new RegExp(`\\b${LABEL}\\b`, "i");
const ONLY_TAGS = new RegExp(`^[\\s([]*${TAGS}[\\s)\\].!]*$`, "i");
const STARTS_WITH_LABEL = new RegExp(`^${SURE}${LABEL}[\\s:]+(?!${PART} )\\w[^,+]*$`, "i");
// The rest of the name, what sets the label apart from it, and the label.
const ENDS_IN_TAGS = new RegExp(`^(.+?)(\\s*,\\s*|\\s+[-\\u2013\\u2014]\\s+|\\s+)(${TAGS})[\\s.!]*$`, "i");
// Menu codes at the end of a description, unless they're about a part: "bun is V, GF".
const ENDS_IN_CODES = new RegExp(`(?<!\\b(is|are) \\S+),\\s*(${CODE}[\\s,/&]+)*gf([\\s,/&]+${CODE})*[\\s.]*$`, "i");
// "Vegetarian, Vegan & Gluten Free" heads a list of dishes that may be only one of them.
const HEADING = new RegExp(`^((the|our) )?(vegan (&|and) )?${SURE}${LABEL}( (&|and) vegan)?( (?!(or|${CODE})\\b)\\w+){0,2}$`, "i");
const NOT_QUITE = /\b(friendly|inspired|style|conscious|aware|sensitive)\b/i;

// The label is on the first food, and the name adds a wheat one: "GF Hummus with Pita", "GF Soup & Half Sandwich".
const ADDS_WHEAT = new RegExp(
  `\\b${LABEL}\\b.*(` +
    `(\\b(with|w|con|avec|on|over|in|plus)\\b|[+,/]|\\s[-\\u2013\\u2014]\\s).*` +
    `|\\b(soup|salad|curry|chill?i|stew|hummus|dip)s?\\b.*${AND}.*` +
    `|${AND} ((warm|hot|fresh|toasted|grilled|garlic|butter|plain|mini|half|side|of|a) )*` +
    `)\\b(${WHEAT_FOOD})\\b`,
  "i",
);
// The last words before the label are only part of the dish: "Burger with Fries GF", "Pizza Crust GF".
const ENDS_IN_PART = new RegExp(
  `[,(/:+]|\\s[-\\u2013\\u2014]\\s|\\b(with|w|con|avec|on|over|sur|su|is|are|only|aux? (pains?|frites))\\b` +
    `|\\b(${WHEAT_FOOD})\\b.*(\\b${PART}|${AND} (\\w+ ){0,2}(${WHEAT_FOOD}|fries|chips|rings|salad|slaw|rice|patatas|papas|frites|patatine|ensalada|salade|insalata|arroz|riz|riso))$`,
  "i",
);

/** Nothing but the claim, alone or with others like it: "GF", "gluten-free & vegan". */
const isClaim = (text: string) => HAS_LABEL.test(text) && ONLY_TAGS.test(text);

/** True when the label at the end of a name is set apart, or the name before it is one dish. */
function endsInLabel(name: string): boolean {
  const [, dish = "", gap = "", tags = ""] = name.match(ENDS_IN_TAGS) ?? [];
  return HAS_LABEL.test(tags) && (/\S/.test(gap) || !ENDS_IN_PART.test(dish));
}

/**
 * True when the menu calls the whole dish gluten-free, in its name or as a remark
 * of its own. "Fries (GF)" or "gluten-free bun" in a description is about that part.
 */
function isLabelled(name: string, desc: string): boolean {
  const inName =
    name.length <= 200 && // longer than any dish name, and slow to check
    !/\bor\b/i.test(name) &&
    !NOT_QUITE.test(name) &&
    !ADDS_WHEAT.test(name) &&
    (STARTS_WITH_LABEL.test(name) || endsInLabel(name) || (name.match(/[([][^()[\]]*[)\]]/g) ?? []).some(isClaim));
  return (
    inName ||
    desc.split(/[.;|\n]|\s[-\u2013\u2014]\s/).some(isClaim) ||
    isClaim(desc.split(",")[0]) ||
    ENDS_IN_CODES.test(desc)
  );
}

/** A heading or name that is only the claim: "Gluten-Free Menu", not "Burgers (gluten-free buns available)". */
const allGlutenFree = (raw: string) => {
  const place = plain(raw).trim();
  const inBrackets = place.match(/^[\w ]+\(([^()]+)\)$/)?.[1] ?? "";
  return !namesGluten(raw) && !NOT_QUITE.test(place) && [place, inBrackets].some((text) => HEADING.test(text));
};

/** "Gluten-free crackers" or "crackers (GF)". They aren't wheat, but they don't answer for the soup. */
const LABELLED_FOOD = new RegExp(
  `\\b${LABEL} ((?!(with|w|or|and|on|over|in|for|plus|con|avec|y|et|e|${PART})\\b)\\w+ ){0,2}?(${WHEAT_FOOD})\\b|\\b(${WHEAT_FOOD}) \\(${LABEL}\\)`,
  "gi",
);

/**
 * True for a dish that normally has gluten when neither it nor the menu around
 * it (its heading, the restaurant's name) says this one is different.
 */
export const isUsuallyGluten = (rawName: string, rawDesc: string, around: string[]) => {
  // "Rôti" is roast and "bún" is rice noodles. Without their accents they are breads.
  const [name, desc] = [rawName, rawDesc].map((text, i) =>
    plain(text.normalize("NFC").replace(/rôti(e?s?)\b|\bbún\b/gi, " "), i === 0).trim(),
  );
  if (isLabelled(name, desc) || around.some(allGlutenFree)) return false;
  const text = `${name}, ${desc}`.replace(LABELLED_FOOD, " ");
  return USUALLY_WHEAT.test(text.replace(OTHER_GRAIN, " ")) || MORE_WHEAT.test(text) || (USUALLY_WHEAT_SAUCE.test(text) && !OTHER_SAUCE.test(text));
};

/** The menu itself says gluten may reach the dish. */
export const SHARED_COOKING = /\b(shared|same|common) (deep )?(kitchen|facility|fryers?|frying oil|oil|pasta water|grill|griddle|toaster|equipment|surfaces?)\b|\bcross.?conta/i;
