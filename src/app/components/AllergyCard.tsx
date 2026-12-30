import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { X, Copy, Check, ChevronDown, Edit2 } from "lucide-react";
import { useApp } from "../store";
import { useGoBack } from "../hooks/useGoBack";
import {
  cardAsText, foodsLeftOffTranslation, getCardSections, isOutOfDate, needsFoodChoice, translations,
} from "../lib/allergyCard";
import { AllergyCardBody } from "./AllergyCardBody";

export function AllergyCard({ onClose }: { onClose?: () => void } = {}) {
  const nav = useNavigate();
  const goBack = useGoBack("/profile");
  const { profile, cardLanguage, setCardLanguage } = useApp();
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  const lang = cardLanguage in translations ? cardLanguage : "en";
  const t = translations[lang];

  const langButtonRef = useRef<HTMLButtonElement>(null);
  const hasOldWording = getCardSections(profile).some((s) => s.isVisible && isOutOfDate(s, profile));
  const leftOff = foodsLeftOffTranslation(profile, lang).join(", ").toLowerCase();

  // Opened as a sheet, the editor takes the sheet's place, so Back from it skips the sheet.
  const openEditor = () => nav("/edit-card", { replace: Boolean(onClose) });

  const closeLangDropdown = () => {
    setShowLangDropdown(false);
    langButtonRef.current?.focus();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cardAsText(profile, lang));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    setTimeout(() => setCopyState("idle"), 2500);
  };

  return (
    <div className="flex flex-col h-full overflow-auto bg-white px-4 pt-4">
      {/* Header with title */}
      <div className="mb-6 pt-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[13px] text-[#846848]">
            Show this to your server
          </p>
          <button
            onClick={onClose ?? goBack}
            aria-label="Close allergy card"
            className="w-11 h-11 -my-3 -mr-3 flex items-center justify-center rounded-full"
          >
            <X size={20} />
          </button>
        </div>
        <h1
          className="text-[24px] text-[#100d09] leading-tight"
          style={{ fontWeight: 600 }}
        >
          <span lang={lang}>{t.cardTitle}</span>
          {lang !== "en" && (
            <span className="text-[#846848] ml-2">
              {translations.en.cardTitle}
            </span>
          )}
        </h1>
      </div>

      {hasOldWording && (
        <p className="bg-[#FFF8ED] border border-[#E8D5B0] rounded-lg p-3 mb-3 text-[13px] text-[#6b5530]">
          Your answers changed after you edited this card.{" "}
          <button onClick={openEditor} className="text-[13px] underline font-medium text-[#525a3f]">
            Check your wording
          </button>
        </p>
      )}

      {needsFoodChoice(profile) && (
        <p className="bg-[#FFF8ED] border border-[#E8D5B0] rounded-lg p-3 mb-3 text-[13px] text-[#6b5530]">
          Some or all of your safe foods aren't on this card yet, because of something you wrote.{" "}
          <button onClick={openEditor} className="text-[13px] underline font-medium text-[#525a3f]">
            Choose foods you can eat
          </button>
        </p>
      )}

      {leftOff && (
        <p className="bg-[#FFF8ED] border border-[#E8D5B0] rounded-lg p-3 mb-3 text-[13px] text-[#6b5530]">
          Left off this translation: {leftOff}. Staff may not be able to read everything you avoid.
        </p>
      )}

      {/* The minimum height keeps the card readable when large text fills the header. */}
      <div className="flex-1 min-h-60 overflow-auto">
        <div className="space-y-4">
          {/* Language selector */}
          <div
            className="relative flex items-center gap-2"
            onKeyDown={(e) => {
              if (e.key !== "Escape" || !showLangDropdown) return;
              e.stopPropagation(); // close the list, not the whole card
              closeLangDropdown();
            }}
          >
            <button
              ref={langButtonRef}
              onClick={() => setShowLangDropdown(!showLangDropdown)}
              aria-expanded={showLangDropdown}
              aria-label={`Card language: ${t.label}`}
              className="flex items-center gap-2 px-4 py-2 min-h-11 bg-white border border-[#dbcdbd] rounded-lg text-[15px] text-[#423424]"
            >
              <span className="text-[20px]">{t.flag}</span>
              <span>{t.label}</span>
              <ChevronDown size={16} className="ml-1" />
            </button>

            <button
              onClick={openEditor}
              className="flex items-center gap-1.5 px-3 py-2 min-h-11 text-[#525a3f] text-[14px] hover:bg-[#FCF5E8] rounded-lg transition-colors"
            >
              <Edit2 size={14} /> Edit my card
            </button>

            {showLangDropdown && (
              <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-[#dbcdbd] rounded-lg shadow-lg overflow-hidden z-10">
                {Object.entries(translations).map(([k, v]) => (
                  <button
                    key={k}
                    lang={k}
                    aria-pressed={k === lang}
                    onClick={() => {
                      setCardLanguage(k);
                      closeLangDropdown();
                    }}
                    className={`w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-[#FCF5E8] ${k === lang ? "bg-[#dbcdbd]" : ""}`}
                  >
                    <span className="text-[20px]">{v.flag}</span>
                    <span className="text-[15px]">{v.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <AllergyCardBody profile={profile} lang={lang} />
        </div>
      </div>

      <div className="pb-8 pt-4">
        <button
          onClick={handleCopy}
          className="w-full flex items-center justify-center gap-2 py-3 bg-[#525a3f] rounded-lg text-white"
        >
          {copyState === "copied" ? <Check size={18} /> : <Copy size={18} />}
          <span aria-live="polite">
            {copyState === "copied"
              ? "Copied"
              : copyState === "failed"
                ? "Couldn't copy. Take a screenshot instead."
                : "Copy card text"}
          </span>
        </button>
      </div>
    </div>
  );
}
