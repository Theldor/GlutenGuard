import type { UserProfile } from "../store";
import { buildCardBlocks } from "../lib/allergyCard";

// Ordered by severity, like the cross-contact wording: 0 is the most severe.
const severityTints = [
  { bg: "#FDECEC", border: "#DA1E28" },
  { bg: "#FFF4D6", border: "#E6B800" },
  { bg: "#EFF1E8", border: "#6d7854" },
  { bg: "#F5EFE8", border: "#b79b7b" },
  { bg: "#F4F4F4", border: "#A6A6A6" },
];
const otherTints = {
  plain: { bg: "#F9F9F9", border: "transparent" },
  safe: { bg: "#EEF3E8", border: "#525a3f" },
};

/** The card itself, as staff see it. Also used for the editor's preview. */
export function AllergyCardBody({ profile, lang }: { profile: UserProfile; lang: string }) {
  return (
    <div className="space-y-4">
      {buildCardBlocks(profile, lang).map((block) => {
        const tint = typeof block.tint === "number" ? severityTints[block.tint] : otherTints[block.tint];
        return (
          <div key={block.id} className="space-y-2">
            <div
              className="rounded-lg p-4 border-l-4"
              style={{ backgroundColor: tint.bg, borderLeftColor: tint.border }}
            >
              <p
                lang={block.untranslated ? undefined : lang}
                className="text-[16px] text-[#100d09] leading-relaxed whitespace-pre-wrap break-words"
                style={{ fontWeight: block.bold ? 700 : 500 }}
              >
                {block.label && <span style={{ fontWeight: 600 }}>{block.label} </span>}
                {block.text}
              </p>
            </div>
            {block.gloss && (
              <p className="text-[14px] text-[#846848]">
                {block.gloss.label && <span style={{ fontWeight: 600 }}>{block.gloss.label} </span>}
                {block.gloss.text}
              </p>
            )}
            {block.untranslated && (
              <p className="text-[13px] text-[#846848]">In my own words. Not translated.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
