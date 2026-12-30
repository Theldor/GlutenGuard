const NOTHING =
  /^[^\p{L}\p{Extended_Pictographic}]*(nope|nil|n\/?a|なし|特になし|ninguna?|nessuna?|aucune?|无|無|없음|нет|καμία|(no|none|nothing)( (other|else))?( (to|add|food|diet|dietary|allerg\w*|intoleranc\w*|restrictions?|preferences?|needs?|requirements?|issues?|symptoms?|or|and)){0,5}( that i know of)?(,? thanks?( you)?)?)[^\p{L}\p{Extended_Pictographic}]*$/iu;

/** What someone typed, or "" for answers like "None", "N/A", "-" and "No other allergies". */
export const written = (text: string | undefined): string =>
  NOTHING.test(text ?? "") || !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text ?? "") ? "" : (text ?? "").trim();
