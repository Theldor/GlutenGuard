// A backstop for when a dish's own words contradict its rating. Not a full list.
const GLUTEN_WORDS =
  /\b(gluten|(whole)?wheat\w*|wholemeal|barley|rye|oat(s|meal|cakes?)?|malt(ed)?|flour(ed)?|crumbed|(flat|corn|short|ginger)?bread(s|ed|ing|crumbs?|sticks?)?|batter(ed)?|panko|tempura|croutons?|semolina|cous ?cous|seitan|bulgh?ur|spelt|farro|durum|pastas?|macaroni|egg noodles?|spaghetti|udon|ramen|sourdough|brioche)\b/i;
// Removed before that check, so almond flour isn't mistaken for wheat flour.
// One word may sit between the label and the food: "gluten-free penne pasta".
const GLUTEN_FREE_KINDS =
  /\b((gluten\W?free|gf)( (penne|fusilli|rigatoni|linguine|fettuccine|corn|rice|garlic|white|brown|seeded|artisan|toasted|house|homemade|all-purpose|sandwich|burger|pizza|banana|beer|tempura))? (flour|bread(sticks?|crumbs)?|batter|pastas?|spaghetti)|(bread|pasta|spaghetti)(?= (\((gluten\W?free|gf)\)|with no gluten|without gluten))|gluten\W?free|(no|without|free (of|from)) gluten|(rice|lentil|gram|chickpea)( flour)? batter|(rice|corn|maize|masa|almond|coconut|chickpea|gram|buckwheat|tapioca|potato|cassava|quinoa|teff|lentil) (flour|pasta)|spaghetti squash|wheat[ -]free)\b/gi;
// "Gluten-free bread available" means the dish normally comes with ordinary bread.
const GLUTEN_FREE_LABEL = /\b((gluten|wheat)\W?free|gf)\b/i;
const OFFERED = /\b(avail|options?\b|request|sub(stitut|\b)|swap|can be|ask for|make it|upgrade|or (gluten|gf))|[+$£€]\W*\d/i;
const NOT_GLUTEN_FREE =
  /\b(not|isn.?t|no|non)[ -](\w+ )?((gluten|wheat)\W?free|gf)\b|\b(not|isn.?t|un)\W?(\w+\W+)?(safe|suitable|recommended) for (\w+ ){0,3}(co?eliac|gluten)/i;
// The same phrase says the label doesn't hold, holds only on request, or leaves something out.
const GLUTEN_FREE_CLAIM = /\b(gluten|wheat)\W?free\b|\bgf\b|\b(no|without|free (of|from))[ -]gluten\b|\bco?eliacs?\b/gi;
const QUALIFIED =
  /\b(not|never|unable|avoid|un(safe|suitable)|cannot|\w+n['\u2019]t|guarantee\w*|can|could|may|ask|if|when|unless|upon|ahead|except|excluding|excl|without|minus|sans|but|regular|normal|standard|add|choose|choice|specify|replace|possible|offered|version|demand|preferred|charge|easily|mostly|nearly)\b|\bextra( for\b|\s*$)|\d\W*[$\u00a3\u20ac]/i;
const GF_CODE = /\bgf-?[oa]\b/i; // gluten-free option, gluten-free available
const isQualified = (text: string) =>
  GF_CODE.test(text) ||
  text.split(/[,;()|]|\.(?!\d)|\s[-\u2013\u2014]\s/).some((phrase) => {
    const rest = phrase.replace(GLUTEN_FREE_CLAIM, " ");
    return rest !== phrase && (QUALIFIED.test(rest) || OFFERED.test(phrase));
  });

/** True when the text names a gluten food, or says a gluten-free label doesn't fully hold. */
export const namesGluten = (text: string) =>
  (GLUTEN_FREE_LABEL.test(text) && OFFERED.test(text)) ||
  NOT_GLUTEN_FREE.test(text) ||
  isQualified(text) ||
  GLUTEN_WORDS.test(text.replace(GLUTEN_FREE_KINDS, ""));

/** The menu itself says gluten may reach the dish. */
export const SHARED_COOKING = /\b(shared|same|common) (deep )?(fryers?|frying oil|oil|pasta water|grill|griddle|toaster|equipment|surfaces?)\b|\bcross.?conta/i;
