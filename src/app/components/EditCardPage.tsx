import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useBlocker, useNavigate } from "react-router";
import { X, Plus, Trash2, Edit2, Bold, Eye, EyeOff } from "lucide-react";
import { useApp, type CardSection } from "../store";
import {
  checkSection,
  editCardSection,
  foodChoices,
  getCardSections,
  isCustomSection,
  isOutOfDate,
  isTooRelaxed,
  keepOwnWording,
  needsFoodCheck,
  newCustomSectionId,
  parseFoods,
  toggleCardSection,
} from "../lib/allergyCard";
import { availableLanguages } from "../onboardingData";
import { useDialog } from "../hooks/useDialog";
import { useGoBack } from "../hooks/useGoBack";
import { AllergyCardBody } from "./AllergyCardBody";

/** Dimmed overlay holding a dialog, for the preview and the language picker. */
function Overlay({
  label, onClose, position, panel, footer, children,
}: {
  label: string;
  onClose: () => void;
  position: string;
  panel: string;
  /** Stays in view while the rest scrolls. */
  footer: ReactNode;
  children: ReactNode;
}) {
  const ref = useDialog(onClose);
  return (
    <div className={`fixed inset-0 bg-black/50 z-50 flex ${position}`}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`bg-white w-full flex flex-col outline-none ${panel}`}
      >
        <div className="flex-1 min-h-0 flex flex-col overflow-auto">{children}</div>
        <div className="px-4 pb-6 pt-4 border-t border-[#dbcdbd]">{footer}</div>
      </div>
    </div>
  );
}

/** Adds typed foods to a list, skipping any already there, whatever their capitals. */
const addFoods = (foods: string[], typed: string) =>
  parseFoods(typed).reduce(
    (list, food) => (list.some((f) => f.toLowerCase() === food.toLowerCase()) ? list : [...list, food]),
    foods,
  );

export function EditCardPage() {
  const goBack = useGoBack("/allergy-card");
  const { profile, setProfile, onboardingComplete, signOuts } = useApp();
  const nav = useNavigate();
  const [edits, setSections] = useState<CardSection[]>(() => getCardSections(profile));
  /** With our own wording kept up to date: a new custom section can change which foods we suggest. */
  const upToDate = (cardSettings: CardSection[]) => getCardSections({ ...profile, cardSettings });
  const sections = upToDate(edits);

  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [safeFoodTagsDraft, setSafeFoodTagsDraft] = useState<string[]>([]);
  const [safeFoodInput, setSafeFoodInput] = useState("");
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    (profile.spokenLanguages ?? "").split(", ").filter(Boolean)
  );

  const handleEditSection = (id: string) => {
    // Opening another section keeps what was typed in this one.
    const latest = upToDate(currentSections(false));
    const currentContent = latest.find((s) => s.id === id)?.content ?? "";
    setSections(latest);
    setEditingSection(id);
    setEditingContent(currentContent);
    if (id === "safe-foods") {
      setSafeFoodTagsDraft(parseFoods(currentContent));
      setSafeFoodInput("");
    }
  };

  /** The profile as it would be if they saved now. */
  const draft = { ...profile, cardSettings: sections };

  /**
   * The sections, including whatever is still being typed. Pass false when they
   * haven't tapped Done or Save, so foods they haven't checked still need it.
   */
  const currentSections = (finished = true): CardSection[] => {
    if (!editingSection) return sections;
    const content =
      editingSection === "safe-foods"
        ? addFoods(safeFoodTagsDraft, safeFoodInput).join(", ")
        : editingContent;
    return sections.map((s) => {
      if (s.id !== editingSection || (!finished && content === s.content)) return s;
      const edited = editCardSection(s, content, draft);
      return finished || s.id !== "safe-foods" || edited.editedFrom === undefined
        ? edited
        : { ...edited, editedFrom: s.editedFrom ?? "[]" };
    });
  };

  const handleSaveEdit = () => {
    setSections(currentSections());
    handleCancelEdit();
  };

  const handleCancelEdit = () => {
    setEditingSection(null);
    setEditingContent("");
    setSafeFoodTagsDraft([]);
    setSafeFoodInput("");
  };

  const handleToggleVisibility = (id: string) => {
    setSections(sections.map(s => (s.id === id ? toggleCardSection(s, profile) : s)));
  };

  const handleToggleBold = (id: string) => {
    setSections(sections.map(s =>
      s.id === id ? { ...s, isBold: !s.isBold } : s
    ));
  };

  const handleDeleteSection = (id: string) => {
    setSections(sections.filter(s => s.id !== id));
    if (editingSection === id) handleCancelEdit();
  };

  const handleAddCustomSection = () => {
    const id = newCustomSectionId();
    setSections([
      ...currentSections(false),
      { id, label: "Custom section", content: "", isBold: false, isVisible: true, isEditable: true },
    ]);
    setEditingSection(id);
    setEditingContent("");
  };

  const addSafeFoodTags = (list: string) =>
    setSafeFoodTagsDraft((prev) => addFoods(prev, list));

  // A comma or Enter ends an ingredient. A space doesn't, so "goat cheese" stays whole.
  const handleSafeFoodInputChange = (value: string) => {
    const lastComma = value.lastIndexOf(",");
    if (lastComma >= 0) addSafeFoodTags(value.slice(0, lastComma));
    setSafeFoodInput(value.slice(lastComma + 1));
  };

  const handleSafeFoodKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSafeFoodTags(safeFoodInput);
      setSafeFoodInput("");
    }
  };

  const removeSafeFoodTag = (tagToRemove: string) => {
    setSafeFoodTagsDraft(prev => prev.filter(tag => tag !== tagToRemove));
  };

  const handleSaveLanguages = () => {
    const languageString = selectedLanguages.join(", ");
    setProfile({ spokenLanguages: languageString });
    setSections(sections.map(s =>
      s.id === "languages" ? { ...s, content: languageString } : s
    ));
    setShowLanguageSelector(false);
  };

  const toggleLanguage = (lang: string) => {
    if (selectedLanguages.includes(lang)) {
      setSelectedLanguages(selectedLanguages.filter(l => l !== lang));
    } else {
      setSelectedLanguages([...selectedLanguages, lang]);
    }
  };

  /** What Save would store: everything except custom sections left blank. */
  const sectionsToSave = (finished = true) => currentSections(finished).filter((s) => !isCustomSection(s.id) || s.content.trim());

  const saved = useRef(false);
  // Signed out in another tab, so these edits are no longer for the account in use.
  const openedAt = useRef(signOuts);
  useEffect(() => {
    if (signOuts === openedAt.current) return;
    saved.current = true; // leave without asking
    nav(onboardingComplete ? "/scan" : "/", { replace: true }); // the next person may already be signed in
  }, [signOuts]);
  const handleSaveAll = () => {
    saved.current = true;
    setProfile({
      cardSettings: sectionsToSave(),
      ...(selectedLanguages.length ? { spokenLanguages: selectedLanguages.join(", ") } : {}),
    });
    goBack();
  };

  const hasChanges = () =>
    selectedLanguages.join(", ") !== (profile.spokenLanguages ?? "") ||
    JSON.stringify(sectionsToSave(false)) !== JSON.stringify(getCardSections(profile));

  // Covers the X and the phone's Back button alike.
  useBlocker(({ historyAction }) => {
    if (saved.current) return false;
    // Back closes an open list or preview first, not the editor under it.
    if (historyAction === "POP" && (showPreview || showLanguageSelector)) {
      setShowPreview(false);
      setShowLanguageSelector(false);
      return true;
    }
    return hasChanges() && !window.confirm("Close without saving your changes?");
  });

  const updateSection = (updated: CardSection) =>
    setSections(sections.map((s) => (s.id === updated.id ? updated : s)));

  const foods = checkSection(sections.find((s) => s.id === "safe-foods")!, draft);
  const reasons = foods.reasons.map((text) => `“${text.length > 60 ? `${text.slice(0, 60).trim()}…` : text}”`).join(", ");
  const choices = foodChoices(draft);
  const isPicked = (food: string) => safeFoodTagsDraft.some((tag) => tag.toLowerCase() === food.toLowerCase());
  const togglePicked = (food: string) =>
    setSafeFoodTagsDraft((prev) =>
      isPicked(food) ? prev.filter((tag) => tag.toLowerCase() !== food.toLowerCase()) : [...prev, food],
    );

  // Numbered so two custom sections can be told apart.
  const customIds = sections.filter((s) => isCustomSection(s.id)).map((s) => s.id);
  const labelFor = (section: CardSection) =>
    isCustomSection(section.id) ? `Custom section ${customIds.indexOf(section.id) + 1}` : section.label;

  const [showPreview, setShowPreview] = useState(false);

  return (
    <div className="flex flex-col h-full bg-white">
      {/* The minimum height keeps sections readable when large text fills the header. */}
      <div className="flex-1 min-h-0 flex flex-col overflow-auto">
        {/* Header */}
        <div className="px-4 pt-10 pb-4 border-b border-[#dbcdbd]">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-[24px] text-[#100d09]" style={{ fontWeight: 600 }}>
              Edit My Card
            </h1>
            <button onClick={goBack} aria-label="Close editor" className="w-11 h-11 -my-2 -mr-3 flex items-center justify-center">
              <X size={20} />
            </button>
          </div>
          <p className="text-[13px] text-[#846848]">
            Customize which sections appear on your allergy card and how they're displayed
          </p>
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="mt-3 w-full py-2 bg-[#fcf5e9] text-[#525a3f] rounded-lg text-[14px] flex items-center justify-center gap-2"
          >
            <Eye size={16} />
            {showPreview ? "Hide Preview" : "Show Preview"}
          </button>
        </div>

        {/* Language Selector Modal */}
        {showLanguageSelector && (
          <Overlay
            label="Languages I speak"
            onClose={() => setShowLanguageSelector(false)}
            position="items-end"
            panel="rounded-t-2xl max-h-[70vh]"
            footer={
              <button
                onClick={handleSaveLanguages}
                disabled={selectedLanguages.length === 0}
                className="w-full py-3 bg-[#525a3f] text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Languages ({selectedLanguages.length})
              </button>
            }
          >
            <div className="px-4 pt-6 pb-4 border-b border-[#dbcdbd]">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[20px] text-[#100d09]" style={{ fontWeight: 600 }}>
                  Languages I Speak
                </h2>
                <button onClick={() => setShowLanguageSelector(false)} aria-label="Close languages" className="w-11 h-11 -my-2 -mr-3 flex items-center justify-center">
                  <X size={20} />
                </button>
              </div>
              <p className="text-[13px] text-[#846848]">
                Select all languages you can communicate in
              </p>
            </div>

            <div className="flex-1 min-h-40 overflow-auto px-4 py-4">
              <div className="space-y-2">
                {availableLanguages.map(lang => (
                  <button
                    key={lang}
                    onClick={() => toggleLanguage(lang)}
                    aria-pressed={selectedLanguages.includes(lang)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border transition-colors ${
                      selectedLanguages.includes(lang)
                        ? "bg-[#e7eae1] border-[#525a3f]"
                        : "bg-white border-[#dbcdbd]"
                    }`}
                  >
                    <span className="text-[15px] text-[#100d09]">{lang}</span>
                    {selectedLanguages.includes(lang) && (
                      <div className="w-5 h-5 rounded-full bg-[#525a3f] flex items-center justify-center">
                        <svg width="12" height="9" viewBox="0 0 12 9" fill="none">
                          <path d="M1 4.5L4.5 8L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </Overlay>
        )}

        {/* Preview Modal */}
        {showPreview && (
          <Overlay
            label="Card preview"
            onClose={() => setShowPreview(false)}
            position="items-center justify-center p-4"
            panel="max-w-md rounded-2xl max-h-[85vh]"
            footer={
              <button
                onClick={() => setShowPreview(false)}
                className="w-full py-3 bg-[#525a3f] text-white rounded-lg"
              >
                Close Preview
              </button>
            }
          >
            <div className="px-4 pt-6 pb-4 border-b border-[#dbcdbd]">
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] text-[#100d09]" style={{ fontWeight: 600 }}>
                  Card Preview
                </h2>
                <button onClick={() => setShowPreview(false)} aria-label="Close preview" className="w-11 h-11 -my-2 -mr-3 flex items-center justify-center">
                  <X size={20} />
                </button>
              </div>
              <p className="text-[13px] text-[#846848] mt-1">
                This is how your card appears in English
              </p>
            </div>

            <div className="flex-1 min-h-40 overflow-auto px-4 py-4">
              <AllergyCardBody
                profile={{
                  ...profile,
                  spokenLanguages: selectedLanguages.join(", ") || profile.spokenLanguages,
                  cardSettings: currentSections(),
                }}
                lang="en"
              />
            </div>
          </Overlay>
        )}

        {/* Sections List */}
        <div className="flex-1 min-h-60 overflow-auto px-4 py-4">
          <div className="space-y-4">
            {sections.map(section => (
              <div
                key={section.id}
                className={`border rounded-lg ${
                  section.isVisible ? "border-[#dbcdbd] bg-white" : "border-[#c9b49c] bg-[#fcf5e9]"
                }`}
              >
                {/* Section Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#dbcdbd]">
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-[14px] text-[#423424]" style={{ fontWeight: 600 }}>
                      {labelFor(section)}
                    </span>
                    {!section.isVisible && (
                      <span className="text-[12px] text-[#423424] bg-[#dbcdbd] px-2 py-0.5 rounded">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleVisibility(section.id)}
                      aria-label={`${section.isVisible ? "Hide" : "Show"} ${labelFor(section)}`}
                      className="p-1.5 hover:bg-[#FCF5E8] rounded"
                    >
                      {section.isVisible ? (
                        <Eye size={16} className="text-[#423424]" />
                      ) : (
                        <EyeOff size={16} className="text-[#a4825b]" />
                      )}
                    </button>
                    {isCustomSection(section.id) && (
                      <button
                        onClick={() => handleDeleteSection(section.id)}
                        aria-label={`Delete ${labelFor(section)}`}
                        className="p-1.5 hover:bg-[#FCF5E8] rounded"
                      >
                        <Trash2 size={16} className="text-[#DA1E28]" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Section Content */}
                <div className="p-4">
                  {/* Special handling for Languages section */}
                  {section.id === "languages" ? (
                    <div>
                      <p className="text-[16px] text-[#100d09] mb-3">
                        {selectedLanguages.join(", ") || section.content || "None added"}
                      </p>
                      <button
                        onClick={() => setShowLanguageSelector(true)}
                        className="flex items-center gap-1.5 text-[14px] text-[#525a3f]"
                      >
                        <Edit2 size={14} /> Edit languages
                      </button>
                    </div>
                  ) : editingSection === section.id ? (
                    /* Edit Mode */
                    <div className="space-y-3">
                      {section.id === "safe-foods" ? (
                        <div className="space-y-3">
                          <p className="text-[13px] text-[#6b5530]">Tap the foods you can eat, and add any others below.</p>
                          <div className="flex flex-wrap gap-2">
                            {choices.map((food, i) => (
                              <button
                                key={food}
                                type="button"
                                autoFocus={i === 0}
                                onClick={() => togglePicked(food)}
                                aria-pressed={isPicked(food)}
                                className={`min-h-11 px-4 rounded-full border text-[14px] first-letter:uppercase ${
                                  isPicked(food)
                                    ? "bg-[#525a3f] border-[#525a3f] text-white"
                                    : "bg-white border-[#846848] text-[#100d09]"
                                }`}
                              >
                                {food}
                              </button>
                            ))}
                          </div>
                          <ul className="flex flex-wrap gap-2">
                            {safeFoodTagsDraft.filter((tag) => !choices.some((food) => food.toLowerCase() === tag.toLowerCase())).map(tag => (
                              <li
                                key={tag}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fcf5e9] border border-[#dbcdbd] text-[14px] text-[#100d09]"
                              >
                                <span>{tag}</span>
                                <button
                                  type="button"
                                  onClick={() => removeSafeFoodTag(tag)}
                                  className="text-[#846848] hover:text-[#423424]"
                                  aria-label={`Remove ${tag}`}
                                >
                                  x
                                </button>
                              </li>
                            ))}
                          </ul>
                          <input
                            autoFocus={choices.length === 0}
                            value={safeFoodInput}
                            onChange={(e) => handleSafeFoodInputChange(e.target.value)}
                            onKeyDown={handleSafeFoodKeyDown}
                            className="w-full p-3 border border-[#dbcdbd] rounded-lg text-[16px] text-[#100d09] placeholder:text-[#6b5530]"
                            aria-label="Add an ingredient"
                            placeholder="Type an ingredient, then press Enter"
                          />
                        </div>
                      ) : (
                        <textarea
                          autoFocus
                          onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          aria-label={labelFor(section)}
                          className="w-full min-h-[120px] p-3 border border-[#dbcdbd] rounded-lg text-[16px] text-[#100d09] placeholder:text-[#6b5530] resize-y"
                          placeholder="Enter content..."
                        />
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveEdit}
                          className="flex-1 py-2 bg-[#525a3f] text-white rounded-lg text-[14px]"
                        >
                          Done
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="flex-1 py-2 border border-[#dbcdbd] text-[#100d09] rounded-lg text-[14px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* View Mode */
                    <div className="space-y-3">
                      {section.id === "safe-foods" ? (
                        <ul className="flex flex-wrap gap-2">
                          {parseFoods(section.content).map(tag => (
                            <li
                              key={tag}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fcf5e9] border border-[#dbcdbd] text-[#100d09]"
                              style={{ fontWeight: section.isBold ? 600 : 400 }}
                            >
                              <span>{tag}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p
                          className="text-[#100d09] leading-relaxed"
                          style={{ fontWeight: section.isBold ? 600 : 400 }}
                        >
                          {section.content}
                        </p>
                      )}

                      {section.id === "safe-foods" && foods.avoided.length > 0 && (
                        <p className="text-[13px] text-[#6b5530]">
                          Left off the card because you avoid them or they usually contain gluten: {foods.avoided.join(", ")}
                        </p>
                      )}
                      {needsFoodCheck(section, draft) && (
                        <p className="text-[13px] text-[#6b5530]">
                          {foods.unsure.length > 0
                            ? `Not on the card yet: ${foods.unsure.join(", ")}. You wrote ${reasons} after choosing these. Tap Edit text, check the list, then tap Done.`
                            : `We can't tell whether ${reasons} rules out any foods. Tap Edit text and pick the ones you can eat.`}
                        </p>
                      )}

                      {isOutOfDate(section, profile) && (
                        <div className="bg-[#FFF8ED] border border-[#E8D5B0] rounded-lg p-3 text-[13px] text-[#6b5530]">
                          <p>
                            {isTooRelaxed(section, profile)
                              ? "Your answers are stricter now, so your wording isn't on the card. It says this instead: "
                              : "Your answers changed after you wrote this. Our wording is now: "}
                            “{editCardSection(section, "", profile).content}”
                            {isTooRelaxed(section, profile) &&
                              " Keep mine replaces that with your wording. To show both, use this wording and add yours as a custom section."}
                          </p>
                          <div className="flex gap-4 mt-1">
                            <button
                              onClick={() => updateSection(editCardSection(section, "", profile))}
                              className="min-h-11 text-[13px] underline font-medium text-[#525a3f]"
                            >
                              Use the new wording
                            </button>
                            <button
                              onClick={() => updateSection(keepOwnWording(section, profile))}
                              className="min-h-11 text-[13px] underline font-medium text-[#525a3f]"
                            >
                              Keep mine
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-3 pt-2">
                        {/* Text Style Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleBold(section.id)}
                            className={`w-8 h-8 flex items-center justify-center border rounded hover:bg-[#FCF5E8] ${
                              section.isBold ? "border-[#525a3f] text-[#525a3f] bg-[#e7eae1]" : "border-[#dbcdbd] text-[#100d09]"
                            }`}
                            aria-label="Bold"
                            aria-pressed={section.isBold}
                          >
                            <Bold size={14} />
                          </button>
                        </div>

                        {section.isEditable && (
                          <button
                            onClick={() => handleEditSection(section.id)}
                            className="ml-auto flex items-center gap-1.5 text-[14px] text-[#525a3f]"
                          >
                            <Edit2 size={14} /> Edit text
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Add Custom Section Button */}
            <button
              onClick={handleAddCustomSection}
              className="w-full py-4 border-2 border-dashed border-[#c9b49c] rounded-lg flex items-center justify-center gap-2 text-[#423424] hover:border-[#525a3f] hover:text-[#525a3f] transition-colors"
            >
              <Plus size={18} />
              <span className="text-[15px]">Add custom section</span>
            </button>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="px-4 pb-6 pt-4 border-t border-[#dbcdbd]">
        <button
          onClick={handleSaveAll}
          className="w-full py-3 bg-[#525a3f] text-white rounded-lg"
        >
          Save Card Settings
        </button>
      </div>
    </div>
  );
}
