import { useEffect, useMemo, useState, useRef } from "react";
import { useKeyboardOffset } from "../hooks/useKeyboardOffset";
import { useNavigate, useLocation } from "react-router";
import { ArrowLeft, ChevronDown, ChevronUp, Wallet, MessageCircle, ImagePlus, Loader2, Send, X, Camera } from "lucide-react";
import { BottomTabs } from "./BottomTabs";
import { AllergyCard } from "./AllergyCard";
import { SlideUpModal } from "./SlideUpModal";
import { useGoBack } from "../hooks/useGoBack";
import { useApp } from "../store";
import { buildSystemPrompt } from "../utils/profileContext";
import {
  hasKnownCondition,
  openSavedScan,
  outdatedReason,
  profileAssumptions,
  type AnalysisResult,
  type AnalyzedMenuItem,
} from "@/app/lib/analyzeMenu";
import { chatCompletion } from "@/app/lib/openai";

// ─── Tag badge ────────────────────────────────────────────────────────────────
function Tag({ tag }: { tag: AnalyzedMenuItem["tag"] }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    "Low Risk":  { bg: "#e7eae1", color: "#525a3f", label: "Low Risk" },
    "Ask First": { bg: "#fef4cd", color: "#6b5530", label: "Ask First" },
    "High Risk": { bg: "#FFF1F1", color: "#DA1E28", label: "Avoid" },
  };
  const s = map[tag] ?? map["Ask First"];
  return (
    <span
      className="inline-flex px-2 py-0.5 rounded text-[12px] shrink-0"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
}

// ─── Single menu item row ─────────────────────────────────────────────────────
function MenuItem({ item }: { item: AnalyzedMenuItem }) {
  return (
    <div className="w-full text-left py-2 last:pb-0">
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <p className="text-[#100d09] text-[14px]">{item.name}</p>
            {item.price && <span className="text-[12px] text-[#846848]">{item.price}</span>}
          </div>
          <p className="text-[12px] text-[#846848]">{item.desc}</p>
          {item.ask && (
            <p className="text-[14px] text-[#6b5530] mt-0.5">
              {item.tag === "High Risk" ? `Contains: ${item.ask}` : `Ask: ${item.ask}`}
            </p>
          )}
        </div>
        <Tag tag={item.tag} />
      </div>
    </div>
  );
}

// ─── Accordion section ────────────────────────────────────────────────────────
function AccordionSection({
  open, toggle, header, count, tag, children,
}: {
  open: boolean;
  toggle: () => void;
  header: string;
  count: number;
  tag: AnalyzedMenuItem["tag"];
  children: React.ReactNode;
}) {
  return (
    <div className="mb-3 border border-[#dbcdbd] rounded-2xl overflow-hidden">
      <button
        onClick={toggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-4 text-left bg-white hover:bg-[#FCF5E8]"
      >
        <div className="flex items-center gap-2">
          <span className="text-[#100d09] text-[15px]" style={{ fontWeight: 500 }}>
            {header} ({count})
          </span>
          <Tag tag={tag} />
        </div>
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && (
        <div className="bg-[#FCFCFC] px-4 py-2">
          {count > 0 ? children : <p className="text-[13px] text-[#846848] py-2">Nothing on this menu.</p>}
        </div>
      )}
    </div>
  );
}

// ─── AI caveat ────────────────────────────────────────────────────────────────
const AI_CAVEAT = "AI can misread a menu, and it can't see the kitchen. Low Risk doesn't mean safe. Check with staff before you order.";

// ─── No scan to show ──────────────────────────────────────────────────────────
function NoResults() {
  const nav = useNavigate();
  const { scanHistory } = useApp();
  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
        <Camera size={40} className="text-[#846848] mb-4" />
        <h1 className="text-[20px] text-[#100d09] mb-2" style={{ fontWeight: 600 }}>No scan to show</h1>
        <p className="text-[14px] text-[#423424] mb-6">Scan a menu and your results will appear here.</p>
        <button
          onClick={() => nav("/scan")}
          className="w-full max-w-[260px] py-3 rounded-lg bg-[#525a3f] text-white text-[15px]"
          style={{ fontWeight: 500 }}
        >
          Scan a menu
        </button>
        {scanHistory.length > 0 && (
          <button onClick={() => nav("/scan/history")} className="w-full max-w-[260px] py-3 text-[#525a3f] text-[15px]">
            See past scans
          </button>
        )}
      </div>
      <BottomTabs />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function ScanResults() {
  const location = useLocation();
  const { scanHistory } = useApp();
  const results = useMemo(() => openSavedScan(location.state?.results), [location.state]);
  // The browser's history outlives a sign-out, so this could be the last person's scan.
  const isOwn = useMemo(() => {
    const text = JSON.stringify(location.state?.results);
    return scanHistory.some((entry) => JSON.stringify(entry.results) === text);
  }, [location.state, scanHistory]);
  if (!results || !isOwn) return <NoResults />;
  return (
    <Results
      key={location.key}
      results={results}
      rawResults={location.state.results}
      fromHistory={Boolean(location.state?.fromHistory)}
      fromReview={Boolean(location.state?.fromReview)}
    />
  );
}

function Results({
  results,
  rawResults,
  fromHistory,
  fromReview,
}: {
  results: AnalysisResult;
  /** As the scan stored it, to tell which scan this is. */
  rawResults: unknown;
  fromHistory: boolean;
  /** Opened straight after a scan, so the camera is the page before this one. */
  fromReview: boolean;
}) {
  const nav = useNavigate();
  const { profile, setLastScanResults, setScanDrafts } = useApp();

  const [sortByOriginal, setSortByOriginal] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showAllergyCard, setShowAllergyCard] = useState(false);

  // A reload or Forward can land on the history entry of a sheet that is no
  // longer open. Step off it, so the next Back isn't wasted there.
  const sheetOpen = useRef(false);
  sheetOpen.current = showChat || showAllergyCard;
  useEffect(() => {
    const leaveClosedSheet = () => {
      if (window.history.state?.sheet && !sheetOpen.current) window.history.back();
    };
    leaveClosedSheet();
    window.addEventListener("popstate", leaveClosedSheet);
    return () => window.removeEventListener("popstate", leaveClosedSheet);
  }, []);

  // Lets the Scan tab return to this scan, which is no longer waiting to be opened.
  useEffect(() => {
    if (fromHistory) return;
    setLastScanResults(rawResults);
    setScanDrafts((prev) => prev.map((d) => (d.results === rawResults ? { ...d, opened: true } : d)));
  }, [results, fromHistory]);

  const backToHistory = useGoBack("/scan/history");
  const backToCamera = useGoBack("/scan");
  const handleBack = () => {
    if (fromHistory) return backToHistory();
    setLastScanResults(null);
    if (fromReview) return backToCamera();
    // Replaced, so Back on the camera doesn't return to the scan just closed.
    nav("/scan", { replace: true });
  };

  const outdated = outdatedReason(results, profile);
  // "Other" and "I'd rather not say" are answers, so don't say nothing was answered.
  const answered = profile.condition.length > 0;

  const askFirst = results.caution.filter((i) => i.tag === "Ask First");
  const avoid    = results.caution.filter((i) => i.tag === "High Risk");

  // Open the first group that has something in it.
  const [openSection, setOpenSection] = useState<number>(() =>
    Math.max(0, [results.safe, askFirst, avoid].findIndex((group) => group.length > 0)),
  );

  const itemById = new Map<number, AnalyzedMenuItem>(
    [...results.safe, ...results.caution].map((i) => [i.id, i]),
  );

  const toggle = (idx: number) =>
    setOpenSection((prev) => (prev === idx ? -1 : idx));

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex-1 min-h-0 flex flex-col overflow-auto">
        {/* Fixed header — back + restaurant name only */}
        <div className="px-4 pt-4 pb-2 shrink-0">
          <button
            onClick={handleBack}
            aria-label="Back"
            className="flex items-center justify-center w-11 h-11 -ml-3 -mt-1"
          >
            <ArrowLeft size={20} />
          </button>

          <p className="text-[13px] font-semibold text-[#846848] uppercase tracking-wide mb-0.5">
            Scanned Results
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[#100d09] text-[22px]" style={{ fontWeight: 700 }}>{results.restaurant}</h1>
            {results.cuisine && (
              <span className="px-2 py-0.5 rounded text-[13px] bg-[#f3f5f0] text-[#525a3f]">
                {results.cuisine}
              </span>
            )}
          </div>

          {/* Display order — fixed under restaurant on mobile only */}
          <div className="mt-3 flex items-center justify-between md:hidden">
            <span className="text-[13px] text-[#423424]">Display order:</span>
            <div className="flex gap-1 bg-white rounded-md p-0.5 border border-[#dbcdbd]">
              {(["By Safety", "Menu Order"] as const).map((label, i) => (
                <button
                  key={`mobile-${label}`}
                  type="button"
                  onClick={() => setSortByOriginal(i === 1)}
                  aria-pressed={sortByOriginal === (i === 1)}
                  className={`px-3 py-2 rounded text-[12px] transition-colors ${
                    sortByOriginal === (i === 1)
                      ? "bg-[#525a3f] text-white"
                      : "text-[#423424]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable content. The minimum height keeps dishes readable when large text fills the header. */}
        <div className="flex-1 min-h-60 overflow-auto px-4 pb-3">
          <p className="bg-[#fef4cd] rounded-lg p-3 mb-2 text-[13px] text-[#423424] leading-snug">{AI_CAVEAT}</p>

          {/* What the scan was checked against, when that needs attention */}
          {(outdated || !hasKnownCondition(profile)) && (
            <div className="bg-[#FFF8ED] border border-[#E8D5B0] rounded-lg p-3 mb-2">
              <p className="text-[13px] text-[#6b5530] leading-snug">
                {outdated ??
                  (answered
                    ? "Your profile doesn't name a condition, so this scan assumed celiac disease."
                    : "You haven't told us why you avoid gluten, so this scan assumed celiac disease.")}{" "}
                <button
                  type="button"
                  onClick={() => nav(outdated ? "/scan" : "/onboarding/4?from=profile")}
                  className="text-[13px] leading-snug underline font-medium text-[#525a3f] align-baseline"
                >
                  {outdated ? "Scan again" : answered ? "Edit my profile" : "Set up my profile"}
                </button>
              </p>
            </div>
          )}

          {results.banner && (
            <div className="bg-[#f3f5f0] border border-[#b8c0a5] rounded-lg p-3 mb-3">
              <p className="text-[13px] text-[#373c2a]">{results.banner}</p>
            </div>
          )}

          {/* Display order — scrollable on md+ only (mobile uses fixed header row) */}
          <div className="hidden md:flex items-center justify-between mb-3">
            <span className="text-[13px] text-[#423424]">Display order:</span>
            <div className="flex gap-1 bg-white rounded-md p-0.5 border border-[#dbcdbd]">
              {(["By Safety", "Menu Order"] as const).map((label, i) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSortByOriginal(i === 1)}
                  aria-pressed={sortByOriginal === (i === 1)}
                  className={`px-3 py-2 rounded text-[12px] transition-colors ${
                    sortByOriginal === (i === 1)
                      ? "bg-[#525a3f] text-white"
                      : "text-[#423424]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {sortByOriginal ? (
            /* ── Menu Order view ── */
            <div className="border border-[#dbcdbd] rounded-2xl overflow-hidden bg-[#FCFCFC]">
              <div className="space-y-3 px-4 py-3">
                {(results.menuOrder && results.menuOrder.length > 0
                  ? results.menuOrder
                  : [...results.safe, ...results.caution].map((i) => ({ type: "item" as const, id: i.id }))
                ).map((entry, idx) => {
                  if (entry.type === "heading") {
                    return (
                      <p
                        key={`h-${idx}`}
                        className="text-[13px] text-[#846848] pt-2 first:pt-0"
                        style={{ fontWeight: 600 }}
                      >
                        {entry.text}
                      </p>
                    );
                  }
                  const item = itemById.get(entry.id!);
                  if (!item) return null;
                  return <MenuItem key={item.id} item={item} />;
                })}
              </div>
            </div>
          ) : (
            /* ── By Safety view ── */
            <>
              <AccordionSection
                open={openSection === 0}
                toggle={() => toggle(0)}
                header="Low Risk"
                count={results.safe.length}
                tag="Low Risk"
              >
                {results.safe.map((item) => (
                  <MenuItem key={item.id} item={item} />
                ))}
              </AccordionSection>

              <AccordionSection
                open={openSection === 1}
                toggle={() => toggle(1)}
                header="Ask First"
                count={askFirst.length}
                tag="Ask First"
              >
                {askFirst.map((item) => (
                  <MenuItem key={item.id} item={item} />
                ))}
              </AccordionSection>

              <AccordionSection
                open={openSection === 2}
                toggle={() => toggle(2)}
                header="Avoid"
                count={avoid.length}
                tag="High Risk"
              >
                {avoid.map((item) => (
                  <MenuItem key={item.id} item={item} />
                ))}
              </AccordionSection>
            </>
          )}
        </div>
      </div>

      {/* Bottom actions */}
      <div className="border-t border-[#dbcdbd] px-4 py-3 bg-white shrink-0 flex gap-2">
        <button
          onClick={() => setShowAllergyCard(true)}
          className="flex-1 flex items-center justify-center gap-1.5 py-3 bg-[#525a3f] rounded-lg text-white text-[14px]"
          style={{ fontWeight: 500 }}
        >
          <Wallet size={16} /> Allergy Card
        </button>
        <button
          onClick={() => setShowChat(true)}
          className="flex-1 flex items-center justify-center gap-1.5 py-3 border border-[#dbcdbd] rounded-lg text-[#100d09] text-[14px]"
          style={{ fontWeight: 500 }}
        >
          <MessageCircle size={16} /> AI Support
        </button>
      </div>

      {showChat && (
        <SlideUpModal label="AI Support" onClose={() => setShowChat(false)}>
          {(close) => <AISupportScreen results={results} onClose={close} />}
        </SlideUpModal>
      )}
      {showAllergyCard && (
        <SlideUpModal label="My allergy card" onClose={() => setShowAllergyCard(false)}>
          {(close) => <AllergyCard onClose={close} />}
        </SlideUpModal>
      )}

      <BottomTabs />
    </div>
  );
}

// ─── Build menu summary for the system prompt ────────────────────────────────
function menuSummaryForPrompt(r: AnalysisResult, outdated: boolean): string {
  const lines = [`Restaurant: ${r.restaurant} (${r.cuisine})`];
  if (outdated)
    lines.push("These ratings were made for different answers than the profile above. Treat every item as unrated, and tell the user to scan the menu again.");
  if (r.safe.length)
    lines.push(`Low Risk items (not confirmed safe): ${r.safe.map((i) => i.name).join(", ")}`);
  const ask = r.caution.filter((i) => i.tag === "Ask First");
  if (ask.length)
    lines.push(`Ask-first items: ${ask.map((i) => `${i.name} — ${i.ask}`).join("; ")}`);
  const avoid = r.caution.filter((i) => i.tag === "High Risk");
  if (avoid.length)
    lines.push(`Avoid items: ${avoid.map((i) => `${i.name} — ${i.ask}`).join("; ")}`);
  return lines.join("\n");
}

function generateSuggestions(r: AnalysisResult, outdated: boolean): string[] {
  const suggestions: string[] = [];
  const askItems = r.caution.filter((i) => i.tag === "Ask First");
  const avoidItems = r.caution.filter((i) => i.tag === "High Risk");

  if (askItems.length > 0)
    suggestions.push(`What could be risky in the ${askItems[0].name}?`);
  if (r.safe.length > 1 && !outdated)
    suggestions.push(`Which Low Risk dish should I ask about?`);
  if (askItems.length > 0)
    suggestions.push(`What should I ask the server about ${askItems[Math.min(1, askItems.length - 1)].name}?`);
  if (avoidItems.length > 0)
    suggestions.push(`Any substitute for ${avoidItems[0].name}?`);
  if (suggestions.length < 3)
    suggestions.push("What should I tell the server about my needs?");

  return suggestions.slice(0, 3);
}

// ─── Chat message types ──────────────────────────────────────────────────────
type ChatRole = "user" | "assistant";
interface ChatMsg {
  role: ChatRole;
  content: string;
  image?: string;
  /** A failure notice for the user. Never sent back to the model. */
  failed?: boolean;
  /** The reply hit the length limit. */
  cutOff?: boolean;
}

// ─── AI Support inner content ─────────────────────────────────────────────────
function AISupportScreen({
  results,
  onClose,
}: {
  results: AnalysisResult;
  onClose: () => void;
}) {
  const { profile } = useApp();
  const keyboardOffset = useKeyboardOffset();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const outdated = outdatedReason(results, profile);
  const suggestions = generateSuggestions(results, outdated !== null);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, 50);
  };

  const sendMessage = async (text: string) => {
    if ((!text.trim() && !pendingImage) || loading) return;

    const userMsg: ChatMsg = { role: "user", content: text.trim(), image: pendingImage ?? undefined };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setPendingImage(null);
    setLoading(true);
    scrollToBottom();
    // The button just used disappears or turns off, which would drop focus out of the dialog.
    if (document.activeElement !== inputRef.current) scrollRef.current?.focus({ preventScroll: true });

    const systemPrompt = [
      buildSystemPrompt(profile),
      "",
      "Here is the scanned menu the user is currently looking at:",
      menuSummaryForPrompt(results, outdated !== null),
      "",
      "Answer questions about this menu. Be concise (2-4 sentences). Never say a dish is safe: say what makes it lower or higher risk and what to confirm with staff. If a dish might contain gluten, always err on the side of caution.",
      ...profileAssumptions(profile),
      ...(results.note ? ["", `The user also noted: "${results.note}"`] : []),
    ].join("\n");

    const apiMessages: Array<{ role: string; content: unknown }> = [
      { role: "system", content: systemPrompt },
    ];

    for (const m of next) {
      if (m.failed) continue;
      if (m.role === "user") {
        if (m.image) {
          apiMessages.push({
            role: "user",
            content: [
              { type: "text", text: m.content || "What can you tell me about this?" },
              { type: "image_url", image_url: { url: m.image, detail: "low" } },
            ],
          });
        } else {
          apiMessages.push({ role: "user", content: m.content });
        }
      } else {
        apiMessages.push({ role: "assistant", content: m.content });
      }
    }

    try {
      const { text: reply, truncated } = await chatCompletion(apiMessages, 512);
      setMessages((prev) => [...prev, { role: "assistant", content: reply, cutOff: truncated }]);
    } catch (err: unknown) {
      const content = err instanceof Error ? err.message : "Something went wrong. Try again.";
      setMessages((prev) => [...prev, { role: "assistant", content, failed: true }]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPendingImage(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3 border-b border-[#E5E5E5]">
        <h1 className="text-[28px] text-[#100d09]" style={{ fontWeight: 700 }}>AI Support</h1>
        <button
          onClick={onClose}
          aria-label="Close AI Support"
          className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full hover:bg-[#FCF5E8] transition-colors"
        >
          <X size={20} className="text-[#423424]" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} tabIndex={-1} aria-live="polite" className="outline-none flex-1 overflow-auto px-4 py-4 space-y-3">
        {/* Intro */}
        <p className="text-[#423424] text-[14px]">
          I see you're looking at {results.restaurant}'s menu. What would you like to know?
        </p>
        <p className="text-[#846848] text-[13px]">{AI_CAVEAT}</p>
        {outdated && <p className="text-[#6b5530] text-[13px]">{outdated}</p>}

        {/* Dynamic suggestions */}
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 w-full">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="px-3 py-1.5 bg-[#f3f5f0] text-[#525a3f] rounded-full text-[13px] active:bg-[#e7eae1] transition-colors text-left"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Chat bubbles */}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
                m.role === "user"
                  ? "bg-[#525a3f] text-white rounded-br-md"
                  : "bg-[#f3f5f0] text-[#100d09] rounded-bl-md"
              }`}
            >
              {m.image && (
                <img
                  src={m.image}
                  alt="Uploaded"
                  className="w-full max-w-[200px] rounded-lg mb-2"
                />
              )}
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.cutOff && (
                <p className="mt-2 text-[13px] text-[#6b5530]">
                  This answer was cut off, so it may be missing dishes. Ask about fewer at a time.
                </p>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#f3f5f0] rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-[#525a3f]" />
              <span className="text-[13px] text-[#846848]">Thinking…</span>
            </div>
          </div>
        )}
      </div>

      {/* Pending image preview */}
      {pendingImage && (
        <div className="px-4 pb-2 flex items-center gap-2">
          <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#E5E5E5]">
            <img src={pendingImage} alt="Pending" className="w-full h-full object-cover" />
            <button
              onClick={() => setPendingImage(null)}
              aria-label="Remove attached image"
              className="absolute -top-1 -right-1 w-5 h-5 bg-[#d4183d] rounded-full flex items-center justify-center"
            >
              <span className="text-white text-[10px] leading-none font-bold">✕</span>
            </button>
          </div>
          <span className="text-[12px] text-[#846848]">Image attached</span>
        </div>
      )}

      {/* Input bar — lifts by keyboard height */}
      <div
        className="border-t border-[#E5E5E5] px-4 py-3 flex items-center gap-2 shrink-0 transition-[padding] duration-200"
        style={{ paddingBottom: `${Math.max(12, keyboardOffset)}px` }}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={loading}
          aria-label="Attach an image"
          className="w-11 h-11 shrink-0 rounded-full bg-[#F2F2F2] flex items-center justify-center active:bg-[#e8e8e8] transition-colors disabled:opacity-40"
        >
          <ImagePlus size={18} className="text-[#525a3f]" />
        </button>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 min-w-0 bg-[#F2F2F2] rounded-full px-4 py-2.5 text-[16px] placeholder:text-[#6b5530] outline-none focus:ring-2 focus:ring-[#525a3f]"
          placeholder="Ask about this menu…"
          aria-label="Ask about this menu"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={loading || (!input.trim() && !pendingImage)}
          aria-label="Send"
          className="w-11 h-11 shrink-0 rounded-full bg-[#525a3f] flex items-center justify-center text-white disabled:opacity-40 active:scale-95 transition-transform"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
