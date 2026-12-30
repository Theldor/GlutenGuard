// A backstop for when a dish's own words contradict its rating. Not a full list.
const GRAINS =
  /\b(gluten|glutine|(whole)?wheat\w*|wholemeal|barley|rye|oat(s|meal|cakes?)?|malt(ed)?|flour(ed)?|semolina|cous ?cous|seitan|bulgh?ur|spelt|farro|durum)\b/i;
const MADE_WITH_FLOUR =
  /\b((bread)?crumbed|crumb[ -]coated|(flat|corn|short|ginger)?bread(s|ed|ing|crumbs?|sticks?)?|batter(ed)?|panko|tempura|croutons?|pastas?|macaroni|egg noodles?|spaghetti|udon|ramen|sourdough|brioche)\b/i;
// Foods and sauces normally made with wheat or barley, though their names don't say so.
const USUALLY_WHEAT =
  /\b(toasts?|toasties?|buns?|bagels?|baguettes?|croissants?|ciabatta|focaccia|pitt?as?|naans?|rotis?|chapatt?is?|baps?|((with|on) an?|warm|toasted|buttered) rolls?|parathas?|muffins?|crumpets?|scones?|biscuits?|pretzels?|matzoh?|crackers?|stuffing|(egg|bread|dinner|lobster|cinnamon) rolls?|sandwich(es)?|paninis?|bruschetta|crostini|wraps?|(cheese|ham)?burgers?|hot ?dogs?|burritos?(?! bowl)|quesadillas?|chimichangas?|pizzas?|calzones?|noodles?|lasagn[ae]|penne|fettuccin[ei]|linguin[ei]|rigatoni|ravioli|tortellini|tagliatelle|pappardelle|cannelloni|bucatini|orecchiette|farfalle|fusilli|ziti|orzo|gnocchi|carbonara|mac (and|&|n|'n') cheese|(lo|chow) mein|yakisoba|soba|wontons?|gyozas?|dumplings?|pot ?stickers?|bao|pancakes?|waffles?|crepes?|cakes?|cheesecakes?|cupcakes?|brownies?|cookies?|pies?|pastr(y|ies)|cobbler|do(ugh)?nuts?|churros?|tiramisu|cannoli|eclairs?|strudel|baklava|ph?[iy]llo|filo|schnitzel|(ton)?katsu|milanese|fritters?|nuggets?|chicken (tenders?|fingers?|strips)|fried chicken|onion rings?|(fish|cod|haddock) (and|&|n) chips)\b/i;
// The same in the app's other languages. No \b around Japanese, which has no spaces.
const MORE_WHEAT =
  /\b(mozzarella sticks|(fried )?calamari (fritti|rings)|fried calamari|corn ?dogs?|grilled cheese|blt|reuben|patty melt|quiche|empanadas?|samosas?|bhature|gulab jamun|pani puri|arancini|goujons?|yorkshires?|past(y|ies)|profiteroles?|hoagies?|cheesesteaks?|(sausage|crusty) rolls?|(beef|salmon) wellington|dough balls?|pains? au chocolat|tarte tatin|biscotti|grissini|tart(s|es?)?|tartas?|tortas?|crumbles?|victoria sponge|gateaux?|moelleux|scampi|fajitas?|margherita|milanesas?|pan (con|de)|con pan|avec (du )?pain|spring rolls?|chicken parm(esan|igiana)?|meatballs?|tabb?ouleh?|toffee pudding|tagliolini|paccheri|cotolett[ae]|fritt[oi]( misto)?|panin[oi]|cacio e pepe|farina di grano|impanat[aoie]|croquetas?|bocadillos?|hamburguesas?|fideua|rebozad[oa]s?|empanad[oa]s?|harina de trigo|croque[ -](monsieur|madame)|pates (fraiches|au|aux|a la)|tartines?|pane|banh mi|okonomiyaki|takoyaki|katsudon)\b|天ぷら|天婦羅|ラーメン|うどん|餃子|かつ(?!お)|カツ(?!オ)|(?<!シャン|フライ|ジャ)パン(?!ナ|プキン|チ)|小麦|そば|焜きそば|お好み焼き|たこ焼き|パスタ|ピザ/i;
const WHEAT_AROUND_THE_WORLD =
  /\b(challah|crullers?|lamingtons?|blondies?|palmiers?|danish(es)?(?! (blue|feta|bacon|ham))|spotted dick|sponge|trifles?|wafers?|sliders?|po'? ?boys?|hush ?pupp(y|ies)|fish ?(cakes?|fingers?)|scotch eggs?|(chicken )?kievs?|popcorn chicken|chicken fried steak|tuna melts?|agnolotti|casarecce|trofie|strozzapreti|fregola|ditalini|panzanella|piadin[ae]|suppli|crostat[ae]|panettone|zeppol[ae]|sfogliatell[ae]|bomboloni|poori|puris?|kulchas?|bhaturas?|luchis?|parott?as?|pav|jalebis?|youtiao|(siu|shu) ?mai|rangoons?|mandu|jajangmyeon|(haemul )?pajeon|freekeh|fattoush|kibbeh|fatayer|lahmacun|manak(ish|eesh)|moghrabieh|maftoul|k[nu]+[ae]f[ae]h?|maamoul|luqaimat|gyros?|pastitsio|spanakopita|tiropita|loukoumades|galaktoboureko|b[ou]rek|simit|macarrones|tostas?|montaditos?|bizcochos?|galletas?|magdalenas?|milhojas|ensaimadas?|gofres?|gaufres?|gougeres?|vol[ -]au[ -]vents?|en croute|flammekueche|pissaladiere|mille[ -]?feuilles?|paris[ -]brest|clafoutis|madeleines?|financiers?|beignets?|(kase)?spat?zle|spaetzle|pierogi|blintz(es)?|stollen|cordons? bleus?|milanaises?|escalopes? panees?|escalope pane|cachopos?|lasanas?|raviolis|espaguetis?|tallarines|tagliatelles|sachertortes?|linzer ?tortes?|sopapillas?)\b/i;
const USUALLY_WHEAT_SAUCE = /\b(soy (sauce|glaze)|shoyu|teriyaki|hoisin|oyster sauce|gravy|roux|b[eé]chamel|beers?(?!-can)|lagers?|ales?|stouts?|pilsners?)\b/i;
const OTHER_SAUCE = /\b(tamari|coconut aminos|(root|ginger) (beer|ale))\b/i;
// Removed before the first check, so almond flour isn't mistaken for wheat flour.
// One word may sit between the label and the food: "gluten-free penne pasta".
const GLUTEN_FREE_KINDS =
  /\b((gluten\W?free|gf)( (penne|fusilli|rigatoni|linguine|fettuccine|corn|rice|garlic|white|brown|seeded|artisan|toasted|house|homemade|all-purpose|sandwich|burger|pizza|banana|beer|tempura|egg))? (flour(ed)?|(flat|corn|short|ginger)?bread(s|sticks?|crumbs?|ed|ing)?|batter(ed)?|panko|pastas?|spaghetti|macaroni|noodles?|ramen|udon|croutons?|tempura|(sourdough|brioche)( (bread|toast|buns?|rolls?))?)|(bread|pasta|spaghetti)(?= (\((gluten\W?free|gf)\)|with no gluten|without gluten))|gluten\W?free|(no|without|free (of|from)) gluten|(rice|lentil|gram|chickpea)( flour)? batter|(rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil) (flour|pasta)|spaghetti squash|wheat[ -]free)\b/gi;
// "Gluten-free bread available" means the dish normally comes with ordinary bread.
const GLUTEN_FREE_LABEL = /\b((gluten|wheat)\W?free|gf)\b/i;
const OFFERED = /\b(avail|opt(ions?)?\b|request|sub(stitut|\b)|swap|can be|ask for|make it|upgrade|or (gluten|gf)|dispon|opcion|pos+ib(i|le)|adaptable|faisable|realisable|fattibile|pedido|petici|consult|richiesta|demand[ea]|hacemos|(with|con|avec)( (and|or|y|e|et)\b| ?\/))|[+$£€]\W*\d/i;
const NOT_GLUTEN_FREE =
  /\b(not|isn.?t|no|non)[ -](\w+ )?((gluten|wheat)\W?free|gf)\b|\b(not|isn.?t|un)\W?(\w+\W+)?(safe|suitable|recommended) for (\w+ ){0,3}(co?eliac|gluten)/i;
// The same phrase says the label doesn't hold, holds only on request, or leaves something out.
const GLUTEN_FREE_CLAIM = /\b(gluten|wheat)\W?free\b|\bgf\b|\b(no|without|free (of|from))[ -]gluten\b|\bco?eliacs?\b/gi;
const QUALIFIED =
  /\b(not|never|unable|avoid|un(safe|suitable)|cannot|\w+n['\u2019]t|guarantee\w*|can|could|may|ask|if|when|unless|upon|ahead|except|excluding|excl|ex|without|minus|sans|but|regular|normal|standard|add|choose|choice|specify|replace|possible|offered|version|w\/o|mod(s|if\w*)?|hold|demand|preferred|charge|easily|mostly|nearly)\b|\bextra( for\b|\s*$)|\d\W*[$\u00a3\u20ac]|\b\d{1,2}\.\d\d\b/i;
// Gluten-free option, gluten-free available, or a mark that points to a footnote.
const GF_CODE = /\bgf([-/.]?[oa]{1,2}\b| ?\([oa]{1,2}\))|(?<!\*)\b(gluten\W?free|gf)[)\]]? ?[*\u2020\u2021]|\bgf\+/i;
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

// A name can end in the label ("Paella sin gluten"), unless the words before it make it an offer or name a second food.
const NAMED_WITHOUT =
  /(?<!(\b(options?|opzion[ei]|version\w*|tambien|aussi|anche|no|non|pas|o|ou|oppure|puede|peut|puo|y|e|et|con|avec)\b|[&,+/])[\w ']*)(?<=\w\s+|\s[-\u2013\u2014]\s+)(senza glutine|sin gluten|sans gluten)(?=\s*$)/gi;

/** Other spellings: "croûtons" is croutons, "G.F." is gf, "gluten & dairy free" is gluten-free. */
const plain = (text: string, isName = false) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bg[./] ?f\b\.?/gi, "gf")
    .replace(/\bzero[ -]gluten\b/gi, "no gluten")
    .replace(/(\b(contains?|has|with)\W+)?\bgluten-?(( (and|or|&) |[/&+])(dairy|lactose|nut|soy|egg|sugar|wheat|grain)-?)+[ -]free\b/gi, (all, contains) => (contains ? all : "gluten-free"))
    // Only as a label of its own or right after the food, since "opción sin gluten" is an offer.
    .replace(/(?<=(^|[,.;|([]|\b(pizza|pan|pain|pane|pasta|pates|spaghetti|pancakes|torta|tarta|cerveza|birra|biere))\s*)(senza glutine|sin gluten|sans gluten)(?=\s*($|[,.;|)\]]))/gi, "gluten-free")
    .replace(isName ? NAMED_WITHOUT : /(?!)/g, "gluten-free")
    .normalize("NFC"); // Japanese letters come apart above

/** True when the text names a grain with gluten, or says a gluten-free label doesn't fully hold. */
export const namesGrain = (raw: string, isName = false) => {
  const text = plain(raw, isName);
  return (
    (GLUTEN_FREE_LABEL.test(text) && OFFERED.test(text)) ||
    NOT_GLUTEN_FREE.test(text) ||
    isQualified(text) ||
    GRAINS.test(text.replace(GLUTEN_FREE_KINDS, ""))
  );
};

/** The same, or a food that is made with flour. */
export const namesGluten = (raw: string) => namesGrain(raw) || MADE_WITH_FLOUR.test(plain(raw).replace(GLUTEN_FREE_KINDS, ""));

// Foods made from another grain. They don't answer for the rest of the plate: wonton soup with
// rice noodles still has wontons, and a cauliflower-crust pizza is worth asking about.
const OTHER_GRAIN =
  /\b((rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil|zucchini|courgette|glass|kelp|shirataki) (flour|pasta|noodles?|tortillas?|paper|batter)|rice (cakes?|crackers?|buns?|paper|vermicelli( noodles?)?)|(rice|lentil|chickpea)( (and|&) (rice|lentil))? (crepes?|pancakes?)|lettuce[ -](wraps?|cups?))\b/gi;

const [WHEAT_NAMES, MORE_NAMES, WORLD_NAMES, FLOUR_NAMES] = [USUALLY_WHEAT, MORE_WHEAT, WHEAT_AROUND_THE_WORLD, MADE_WITH_FLOUR].map((list) => new RegExp(list.source, "gi"));
/** Breads, pasta and batters, unless the label is on the word itself: "gluten-free bread". */
const flourFoods = (text: string): string[] => text.replace(GLUTEN_FREE_KINDS, "").match(FLOUR_NAMES) ?? [];
/** Every food in the text that is normally made with wheat. */
const wheatFoods = (text: string): string[] => [
  ...(text.replace(OTHER_GRAIN, " ").match(WHEAT_NAMES) ?? []),
  ...(text.match(MORE_NAMES) ?? []),
  ...(text.match(WORLD_NAMES) ?? []),
  ...flourFoods(text),
];
const isWheat = (text: string) => wheatFoods(text).length > 0 || (USUALLY_WHEAT_SAUCE.test(text) && !OTHER_SAUCE.test(text));

// How a menu writes the claim, and what it prints beside it.
const LABEL = "((naturally|certified|completely|totally|100%|all|dedicated) )*(gluten\\W?free|gf|(no|without|free (of|from)) gluten)";
const CODE = "(v|vg|ve|vgn|df|nf|sf|ef)";
const TAG = `(${CODE}|vegan|vegetarian|(dairy|nut|soy|egg|sugar|lactose)\\W?free)`;
const NEXT = "(\\s*[/&+,]\\s*|\\s+(and\\s+)?)";
const TAGS = `\\b(${TAG}${NEXT})*${LABEL}(${NEXT}(${TAG}|${LABEL}))*\\b`;
const MARK = "\uE000"; // a character no menu prints
// Not "*GF", which points to a footnote. "*GF*" is only decoration.
const FOOTNOTE = `(?<![*\u2020\u2021](?=(gluten\\W?free|gf)\\b(?!([\\s/&+,]+${TAG})*\\*)))`;
const CLAIM = new RegExp(`${FOOTNOTE}(\\(\\s*${TAGS}\\s*\\)|\\[\\s*${TAGS}\\s*\\]|${TAGS})`, "gi");
const OTHER_TAGS = new RegExp(`[([]\\s*${TAG}([\\s,/&|]+${TAG})*\\s*[)\\]]`, "gi");
/** Puts one mark in place of each claim: "Pizza (V, GF)" and "Pizza (V) (GF)" are "Pizza" and the mark. */
const markClaims = (text: string) =>
  text.replace(CLAIM, ` ${MARK} `).replace(OTHER_TAGS, " ").replace(/[*\u00b7\u2022]/g, ", ").replace(/\s+/g, " ").trim();

// Where one part of a dish ends and the next begins. "Fish & chips" and "mac & cheese" are one part.
const JOINER =
  /([,+/;:|()[\]]|\.(?=\s)|\s[-\u2013\u2014]\s|(?<!\b(?:fish|cod|haddock|mac) )(?:&|\band\b)|(?:&|\band\b)(?! (?:chips|cheese)\b)|(?<!\bcacio )\be\b|\b(?:with|w|or|on|over|in|plus|served|topped|atop|alongside|inside|between|under|accompanied|y|et|o|ou|con|avec|sur|su|en|sobre|is|are)\b|\baux?(?= pains?\b))/i;
// "Pizza crust GF" and "burger GF fries" are about the crust and the fries.
const PART =
  /\b(buns?|bread|crust|base|dough|batter|breading|filling|patty|patties|sauce|dressing|fries|rice|pan|pains?|pane|pate|masa|salsa|impasto|farina|harina|farine|rebozado|frites|patatas|helado|glace|gelato|salade|ensalada|insalata)\b/gi;

// One of several versions: "Toast GF or White", 'Pizza 10" GF / 14"', "Burger - GF: lettuce wrap".
const CHOICE_IN_NAME = new RegExp(`\\S ?${MARK} ?[/:,] ?\\w|${MARK}.*\\bor\\b|(&|\\band) ${MARK}$`, "i");
const CHOICE_IN_DESC = new RegExp(`\\w ${MARK} ?(/ ?\\w|or\\b|, \\w+ or\\b)`, "i");

/**
 * What the menu's gluten-free labels leave out. A label covers only the part of the
 * text it is next to, so "GF hummus with pita" leaves "with pita".
 */
function withoutLabelled(text: string, isName: boolean): string {
  const marked = markClaims(text);
  if ((isName ? CHOICE_IN_NAME : CHOICE_IN_DESC).test(marked)) return text;
  const pieces = marked.split(JOINER);
  const isInBrackets = new RegExp(`[([]\\s*${TAGS}\\s*[)\\]]`, "i").test(text);
  // In a name, a label on its own belongs to what comes before it: "Pizza, GF", "Pizza - GF". Not in
  // "Toast white/GF" (a choice), "Burger (GF: no bun)" (another version) or after a full stop.
  for (let i = 2; isName && i < pieces.length; i += 2) {
    if (pieces[i].trim() !== MARK || /[/([.]/.test(pieces[i - 1]) || /\w/.test(pieces[i + 1] ?? "")) continue;
    let to = i - 2;
    while (to >= 0 && !pieces[to].trim()) to -= 2;
    if (to >= 0) pieces[to] += ` ${MARK}`;
  }
  return pieces
    .map((piece, i) => {
      if (i % 2) return piece;
      // Sizes and prices don't count as words: '10" GF Pizza', "Pizza GF $14".
      const isLabelled = new RegExp(`^${MARK}|${MARK}$`).test(piece.replace(/[\d.$£€"”]+(\s?(inch|in|cm)\b)?/g, " ").trim());
      const isAboutPart = piece.search(PART) >= 0 && isWheat(piece.replace(PART, " "));
      // What follows a label without brackets may limit it: 'Pizza GF (10" only)', "Burger GF - ask server".
      const isLimited = isName && !isInBrackets && !piece.trim().startsWith(MARK) && pieces.slice(i + 1).some((next) => /[a-z0-9]/i.test(next));
      return isLabelled && !isAboutPart && !isLimited && pieces[i - 1] !== "/" ? " " : piece;
    })
    .join("");
}

const NOT_QUITE = /\b(friendly|inspired|style|conscious|aware|sensitive)\b/i;
const CHOICE = /\b(choice|choose|pick|select|is|are)\b|:/i;
// Two or more menu codes after a comma. One could be a choice ("plain, sesame, GF"), and
// without the comma they are about the last ingredient ("fries, salad GF/DF").
const CODES_AT_END = new RegExp(`^(.*),\\s*((gf|${CODE})([\\s,/&|]+(gf|${CODE}))+)[\\s.]*$`, "i");

/** True when the description labels the dish itself: a sentence of its own, or the menu's codes after it. */
function describesGlutenFree(desc: string): boolean {
  if (CHOICE.test(desc) || NOT_QUITE.test(desc)) return false;
  return desc.split(/[.\n]/).some((remark) => markClaims(remark) === MARK) || /\bgf\b/i.test(`, ${desc}`.match(CODES_AT_END)?.[2] ?? "");
}

// What a heading may add to the claim. "Gluten-Free Sauces" and "Gluten-Free Options" don't cover a dish.
const SECTION = new RegExp(
  `^((the|our|100%|certified|dedicated|menus?|dishes|items|meals?|selection|section|bakery|bakehouse|kitchen|cafe|restaurant|mains?|main courses|entrees?|starters?|appeti[sz]ers?|small plates|desserts?|sweets|treats|bakes|baked goods|breakfasts?|brunch|lunch|dinner|carta|carte|trattoria|ristorante|entrantes|hamburguesas|platos|postres|plats|piatti|primi|secondi|dolci|pizz(as?|e|eria)|burgers?|pastas?|sandwich(es)?|breads?|cakes?|cupcakes|pancakes|waffles|pies|pastries|cookies|brownies|noodles|${MARK})(\\s+|$))+$`,
  "i",
);
/** A heading or restaurant name that makes only this claim: "Gluten-Free Menu", not "Vegan / Gluten Free". */
function allGlutenFree(raw: string): boolean {
  if (namesGrain(raw, true)) return false;
  const marked = plain(raw, true).replace(new RegExp(`[([]\\s*${LABEL}\\s*[)\\]]|\\b${LABEL}\\b`, "gi"), ` ${MARK} `).replace(/[-!:.\s]+/g, " ").trim();
  return marked.split(MARK).length === 2 && SECTION.test(marked);
}

/**
 * True for a dish that normally has gluten when neither it nor the menu around
 * it (its heading, the restaurant's name) says this one is different.
 */
export const isUsuallyGluten = (rawName: string, rawDesc: string, around: string[]) => {
  // "Rôti" is roast and "bún" is rice noodles. Without their accents they are breads.
  const [name, desc] = [rawName, rawDesc].map((text, i) =>
    plain(text.normalize("NFC").replace(/rôti(e?s?)\b|\bbún\b/gi, " "), i === 0).trim(),
  );
  if (!isWheat(`${name}, ${desc}`)) return false;
  const headings = around.filter(allGlutenFree);
  if (headings.length) {
    // "Gluten-Free Pasta" is about the pasta, not the garlic bread or breaded chicken with it.
    const isOneFood = headings.every((text) => /\b(pastas?|pizz(as?|e))\b/i.test(text));
    const side = desc.replace(GLUTEN_FREE_KINDS, "").match(/\b(bread(ed|crumbs?|sticks?)?|crumbed|batter(ed)?|panko|tempura|croutons?)\b/i)?.[0];
    return isOneFood && !!side && !name.toLowerCase().includes(side.toLowerCase());
  }
  const left = describesGlutenFree(desc) ? "" : NOT_QUITE.test(name) ? name : withoutLabelled(name, true);
  if (isWheat(left)) return true;
  const rest = withoutLabelled(desc, false);
  if (left.trim() || !name) return isWheat(rest) || flourFoods(desc).length > 0;
  // The whole dish is labelled. That covers its sauces and its own name, but not "served with naan".
  // Whole words, so "Breaded Cod (GF)" doesn't cover "crusty bread".
  const isNamed = (word: string) => new RegExp(`(?<![a-z])${word.replace(/s$/, "")}(e?s)?(?![a-z])`, "i").test(name);
  return [...wheatFoods(rest), ...flourFoods(desc)].some((food) => !food.toLowerCase().split(/[\s-]+/).every(isNamed));
};

/** The menu itself says gluten may reach the dish. */
export const SHARED_COOKING = /\b(shared|same|common) (deep )?(kitchen|facility|fryers?|frying oil|oil|pasta water|grill|griddle|toaster|equipment|surfaces?)\b|\bcross.?conta/i;
