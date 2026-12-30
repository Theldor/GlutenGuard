// A backstop for when a dish's own words contradict its rating. Not a full list.
const GLUTEN_WORDS =
  /\b(gluten|(whole)?wheat\w*|wholemeal|barley|rye|oat(s|meal|cakes?)?|malt(ed)?|flour(ed)?|(bread)?crumbed|crumb[ -]coated|(flat|corn|short|ginger)?bread(s|ed|ing|crumbs?|sticks?)?|batter(ed)?|panko|tempura|croutons?|semolina|cous ?cous|seitan|bulgh?ur|spelt|farro|durum|pastas?|macaroni|egg noodles?|spaghetti|udon|ramen|sourdough|brioche)\b/i;
// Foods and sauces normally made with wheat or barley, though their names don't say so.
const USUALLY_WHEAT =
  /\b(toasts?|toasties?|buns?|bagels?|baguettes?|croissants?|ciabatta|focaccia|pitas?|naan|roti|chapatis?|parathas?|muffins?|crumpets?|scones?|biscuits?|pretzels?|matzoh?|crackers?|stuffing|(egg|bread|dinner|lobster|cinnamon) rolls?|sandwich(es)?|paninis?|bruschetta|crostini|wraps?|(cheese|ham)?burgers?|hot ?dogs?|burritos?(?! bowl)|quesadillas?|chimichangas?|pizzas?|calzones?|noodles?|lasagn[ae]|penne|fettuccin[ei]|linguin[ei]|rigatoni|ravioli|tortellini|tagliatelle|pappardelle|cannelloni|bucatini|orecchiette|farfalle|fusilli|ziti|orzo|gnocchi|carbonara|mac (and|&|n|'n') cheese|(lo|chow) mein|yakisoba|soba|wontons?|gyozas?|dumplings?|pot ?stickers?|bao|pancakes?|waffles?|crepes?|cakes?|cheesecakes?|cupcakes?|brownies?|cookies?|pies?|pastr(y|ies)|cobbler|do(ugh)?nuts?|churros?|tiramisu|cannoli|eclairs?|strudel|baklava|ph?[iy]llo|filo|schnitzel|(ton)?katsu|milanese|fritters?|nuggets?|chicken (tenders?|fingers?|strips)|fried chicken|onion rings?|(fish|cod|haddock) (and|&|n) chips)\b/i;
const OTHER_GRAIN =
  /\b((rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil|cauliflower|zucchini|courgette|glass|kelp|shirataki) (flour|pasta|noodles?|tortillas?|crust|base|paper|batter)|rice (cakes?|crackers?|buns?)|buckwheat|flourless|bunless|no bun|lettuce[ -](wrap(s|ped)?|buns?|cups?))\b/i;
const USUALLY_WHEAT_SAUCE = /\b(soy (sauce|glaze)|shoyu|teriyaki|hoisin|gravy|roux|b[eé]chamel|beers?(?!-can)|lagers?|ales?|stouts?|pilsners?)\b/i;
const OTHER_SAUCE = /\b(tamari|coconut aminos|(root|ginger) (beer|ale))\b/i;
// Removed before the first check, so almond flour isn't mistaken for wheat flour.
// One word may sit between the label and the food: "gluten-free penne pasta".
const GLUTEN_FREE_KINDS =
  /\b((gluten\W?free|gf)( (penne|fusilli|rigatoni|linguine|fettuccine|corn|rice|garlic|white|brown|seeded|artisan|toasted|house|homemade|all-purpose|sandwich|burger|pizza|banana|beer|tempura|egg))? (flour(ed)?|(flat|corn|short|ginger)?bread(s|sticks?|crumbs?|ed|ing)?|batter(ed)?|panko|pastas?|spaghetti|macaroni|noodles?|ramen|udon|croutons?|tempura|(sourdough|brioche)( (bread|toast|buns?|rolls?))?)|(bread|pasta|spaghetti)(?= (\((gluten\W?free|gf)\)|with no gluten|without gluten))|gluten\W?free|(no|without|free (of|from)) gluten|(rice|lentil|gram|chickpea)( flour)? batter|(rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil) (flour|pasta)|spaghetti squash|wheat[ -]free)\b/gi;
// "Gluten-free bread available" means the dish normally comes with ordinary bread.
const GLUTEN_FREE_LABEL = /\b((gluten|wheat)\W?free|gf)\b/i;
const OFFERED = /\b(avail|opt(ions?)?\b|request|sub(stitut|\b)|swap|can be|ask for|make it|upgrade|or (gluten|gf))|[+$£€]\W*\d/i;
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

/** Other spellings: "croûtons" is croutons, "G.F." is gf, "gluten & dairy free" is gluten-free. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bg[./] ?f\b/gi, "gf")
    .replace(/\bzero[ -]gluten\b/gi, "no gluten")
    .replace(/(\b(contains?|has|with)\W+)?\bgluten-?(( (and|or|&) |[/&+])(dairy|lactose|nut|soy|egg|sugar|wheat|grain)-?)+[ -]free\b/gi, (all, contains) => (contains ? all : "gluten-free"));

/** True when the text names a gluten food, or says a gluten-free label doesn't fully hold. */
export const namesGluten = (raw: string) => {
  const text = plain(raw);
  return (
    (GLUTEN_FREE_LABEL.test(text) && OFFERED.test(text)) ||
    NOT_GLUTEN_FREE.test(text) ||
    isQualified(text) ||
    GLUTEN_WORDS.test(text.replace(GLUTEN_FREE_KINDS, ""))
  );
};

/**
 * True for a dish that normally has gluten when neither it nor the menu around
 * it (its heading, the restaurant's name) says this one is different.
 */
export const isUsuallyGluten = (dish: string, around: string) => {
  const text = plain(dish);
  if (text.search(GLUTEN_FREE_CLAIM) >= 0 || (GLUTEN_FREE_LABEL.test(plain(around)) && !NOT_GLUTEN_FREE.test(plain(around)))) return false;
  return (USUALLY_WHEAT.test(text) && !OTHER_GRAIN.test(text)) || (USUALLY_WHEAT_SAUCE.test(text) && !OTHER_SAUCE.test(text));
};

/** The menu itself says gluten may reach the dish. */
export const SHARED_COOKING = /\b(shared|same|common) (deep )?(kitchen|facility|fryers?|frying oil|oil|pasta water|grill|griddle|toaster|equipment|surfaces?)\b|\bcross.?conta/i;
