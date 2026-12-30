import { useNavigate, useLocation } from "react-router";
import { X, Plus, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BottomTabs } from "./BottomTabs";
import { analyzeMenuPhotos, readPhotos, unreadMessage } from "@/app/lib/analyzeMenu";
import { useGoBack } from "../hooks/useGoBack";
import { currentSession, useApp, type ScanDraft } from "../store";

export function ScanReview() {
  const nav = useNavigate();
  const backToCamera = useGoBack("/scan");
  const location = useLocation();
  const { profile, addScanHistory, setLastScanResults, scanDrafts, setScanDrafts, hasDraft } = useApp();
  const [adding, setAdding] = useState(0);
  const addRef = useRef<HTMLInputElement>(null);

  // Coming back to this screen finds its draft again. New photos start a new one.
  const id: string = location.state?.draftId ?? location.key;
  // The browser's history outlives a sign-out, so what it kept could be the last person's.
  const kept = location.state?.session === currentSession() ? location.state : null;
  const blank: ScanDraft = { id, photos: kept?.photos ?? [], note: kept?.note ?? "", loading: false, error: null };
  const { photos, note, loading, error, results, opened } = scanDrafts.find((d) => d.id === id) ?? blank;
  const update = (change: (draft: ScanDraft) => Partial<ScanDraft>) =>
    setScanDrafts((prev) => {
      const draft = prev.find((d) => d.id === id) ?? blank;
      return [...prev.filter((d) => d.id !== id), { ...draft, ...change(draft) }];
    });
  /** Reports how a scan ended, unless signing out has cleared it. */
  const finish = (outcome: Partial<ScanDraft>) =>
    setScanDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, loading: false, endedAt: Date.now(), ...outcome } : d)));

  // Runs only while this screen is open, so a finished scan doesn't pull anyone back to it.
  useEffect(() => {
    // If they just tapped away, leave it waiting instead of replacing the page they chose.
    if (results && !opened && window.location.hash.startsWith("#/scan/review")) nav("/scan/results", { replace: true, state: { results, fromReview: true } });
  }, [results]);

  // Kept with this page in the browser's history, so a reload brings it back. Too big for some browsers.
  const keep = () => {
    if (window.history.state?.key !== location.key) return;
    try { window.history.replaceState({ ...window.history.state, usr: { draftId: id, photos, note, session: currentSession() } }, ""); } catch {}
  };
  useEffect(keep, [photos]);
  useEffect(() => {
    const t = setTimeout(keep, 300);
    return () => clearTimeout(t);
  }, [note]);

  const close = () => {
    setScanDrafts((prev) => prev.filter((d) => d.id !== id)); // leaves any other scan alone
    backToCamera();
  };

  const handleAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setAdding((n) => n + 1);
    const { photos: added, failed } = await readPhotos(files);
    setAdding((n) => n - 1);
    update((draft) => ({ photos: [...draft.photos, ...added], error: failed ? unreadMessage(failed) : null }));
    e.target.value = "";
  };

  const removePhoto = (index: number) => {
    update((draft) => ({ photos: draft.photos.filter((_, i) => i !== index) }));
  };

  const handleAnalyze = async () => {
    if (!photos.length || loading || adding) return;
    update(() => ({ loading: true, error: null, results: undefined, opened: false, startedAt: Date.now() }));
    setLastScanResults(null); // so the Scan tab can't open an older menu as if it were this one
    try {
      const results = await analyzeMenuPhotos(photos, note.trim(), profile);
      if (!hasDraft(id)) return; // signed out while it ran
      // Saved here rather than on the results screen, so a refresh can't save it twice.
      addScanHistory({
        id: `scan-${Date.now()}`,
        scannedAt: new Date().toISOString(),
        restaurant: results.restaurant,
        cuisine: results.cuisine,
        results,
      });
      finish({ results });
    } catch (err: unknown) {
      finish({ error: err instanceof Error ? err.message : "Something went wrong. Try again." });
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <input ref={addRef} type="file" accept="image/*" multiple onChange={handleAdd} className="hidden" />
      <div className="flex-1 overflow-auto pb-4">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-[#dbcdbd] mt-4">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-[#100d09] text-[20px]" style={{ fontWeight: 600 }}>
              Review Photos
            </h1>
            <button
              onClick={close}
              disabled={loading}
              aria-label="Close and go back to the camera"
              className="w-11 h-11 -my-2 -mr-3 rounded-full flex items-center justify-center disabled:opacity-40"
            >
              <X size={20} className="text-[#100d09]" />
            </button>
          </div>
          <p className="text-[#423424] text-[13px]">
            {photos.length} photo{photos.length !== 1 ? "s" : ""} selected
          </p>
        </div>

        {/* Photo grid */}
        {photos.length === 0 ? (
          <div className="px-4 pt-12 pb-6 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 rounded-full bg-[#fcf5e9] flex items-center justify-center mb-4">
              <X size={32} className="text-[#a4825b]" />
            </div>
            <h3 className="text-[#100d09] text-[16px] mb-2" style={{ fontWeight: 600 }}>
              No Photos
            </h3>
            <p className="text-[#423424] text-[14px] mb-6 max-w-[280px]">
              All photos have been removed. Return to camera to add new photos.
            </p>
            <button
              onClick={close}
              className="px-6 py-3 rounded-lg bg-[#525a3f] text-white text-[15px] active:scale-95 transition-transform w-full max-w-[260px]"
              style={{ fontWeight: 500 }}
            >
              Back to Camera
            </button>
            <button
              onClick={() => addRef.current?.click()}
              className="px-6 py-3 rounded-lg border border-[#dbcdbd] text-[#100d09] text-[15px] active:scale-95 transition-transform w-full max-w-[260px]"
              style={{ fontWeight: 500 }}
            >
              Upload Photo
            </button>
          </div>
        ) : (
          <div className="px-4 pt-4 grid grid-cols-2 gap-3 mb-6">
            {photos.map((photo, index) => (
              <div key={index} className="relative aspect-[4/3] bg-[#fcf5e9] rounded-lg border border-[#dbcdbd] overflow-hidden">
                <img 
                  src={photo} 
                  alt={`Menu photo ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                {/* Loading overlay */}
                {loading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                    <Loader2 size={22} className="text-white animate-spin" />
                  </div>
                )}
                {!loading && (
                  <button
                    onClick={() => removePhoto(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-2 right-2 w-7 h-7 bg-[#100d09]/80 rounded-full flex items-center justify-center hover:bg-[#100d09] transition-colors"
                  >
                    <X size={16} className="text-white" />
                  </button>
                )}
              </div>
            ))}

            {/* Add photo slot */}
            {!loading && (
              <button
                onClick={() => addRef.current?.click()}
                className="aspect-[4/3] rounded-lg border-2 border-dashed border-[#c5c0b8] bg-[#f7f4ef] flex flex-col items-center justify-center gap-2 active:opacity-60 transition-opacity"
              >
                <div className="w-9 h-9 rounded-full bg-[#e8e3da] flex items-center justify-center">
                  <Plus size={18} className="text-[#6b6358]" />
                </div>
                <span className="text-[12px] text-[#6b6358]">Add photo</span>
              </button>
            )}
          </div>
        )}

        {/* Notes */}
        {photos.length > 0 && (
          <div className="px-4">
            <textarea
              value={note}
              onChange={(e) => update(() => ({ note: e.target.value }))}
              disabled={loading}
              aria-label="Additional dietary needs or context"
              placeholder="Any additional dietary needs or context…"
              className="w-full bg-[#fcf5e9] border border-[#dbcdbd] rounded-lg px-4 py-3 text-[#100d09] placeholder:text-[#846848] text-[16px] outline-none focus:ring-2 focus:ring-[#525a3f] transition-all resize-none disabled:opacity-60"
              rows={3}
            />
          </div>
        )}
      </div>

      {/* Bottom section with Analyze button - only show if photos exist */}
      {photos.length > 0 && (
        <div className="bg-white border-t border-[#dbcdbd] px-4 py-3">
          {error && (
            <div role="alert" className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-[13px] text-red-800 leading-snug">{error}</p>
            </div>
          )}
          <button
            onClick={handleAnalyze}
            disabled={loading || adding > 0}
            className="w-full py-3 rounded-lg bg-[#525a3f] flex items-center justify-center gap-2 text-white text-[15px] active:scale-95 transition-transform disabled:opacity-70 disabled:scale-100"
            style={{ fontWeight: 500 }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Analyzing…
              </>
            ) : (
              `Analyze (${photos.length})`
            )}
          </button>
        </div>
      )}

      <BottomTabs />
    </div>
  );
}
