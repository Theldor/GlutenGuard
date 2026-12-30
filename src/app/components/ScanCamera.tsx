import { useNavigate } from "react-router";
import { Image, X, Camera, ArrowLeft } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { useGoBack } from "../hooks/useGoBack";
import { useApp } from "../store";
import { readPhotos, unreadMessage } from "../lib/analyzeMenu";

type PermState = "idle" | "requesting" | "granted" | "denied";

/** Crop region of the video that matches CSS object-cover in a CW×CH box. */
function objectCoverCrop(
  videoW: number,
  videoH: number,
  boxW: number,
  boxH: number,
) {
  const scale = Math.max(boxW / videoW, boxH / videoH);
  const sw = boxW / scale;
  const sh = boxH / scale;
  const sx = (videoW - sw) / 2;
  const sy = (videoH - sh) / 2;
  return { sx, sy, sw, sh };
}

export function ScanCamera() {
  const nav = useNavigate();
  const goBack = useGoBack("/profile");
  const { missedScan: scanDraft, setScanDrafts } = useApp();
  const [unread, setUnread] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const [perm, setPerm] = useState<PermState>("idle");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [, setViewportSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const sync = () =>
      setViewportSize({ w: el.clientWidth, h: el.clientHeight });
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setPerm("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      // If they left while the camera was starting, nothing else would turn it off.
      if (!videoRef.current) return stream.getTracks().forEach((t) => t.stop());
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      setPerm("granted");
    } catch {
      setPerm("denied");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [startCamera]);

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!video || !canvas || !viewport || perm !== "granted") return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (vw === 0 || vh === 0) return;

    const cw = viewport.clientWidth;
    const ch = viewport.clientHeight;
    if (cw === 0 || ch === 0) return;

    const { sx, sy, sw, sh } = objectCoverCrop(vw, vh, cw, ch);

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const outW = Math.round(cw * dpr);
    const outH = Math.round(ch * dpr);

    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setPhotos((prev) => [...prev, dataUrl]);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const { photos: added, failed } = await readPhotos(Array.from(files));
    setUnread(failed);
    setPhotos((prev) => [...prev, ...added]);
    e.target.value = "";
  };

  const removePhoto = (i: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== i));
  };

  return (
    <div className="flex flex-col h-full bg-black">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* A scan they walked away from, so it can't fail or finish unnoticed. */}
      {scanDraft && (
        <div
          role={scanDraft.error ? "alert" : "status"}
          className={`shrink-0 px-4 pb-1 text-[13px] leading-snug pt-[max(0.75rem,env(safe-area-inset-top,0px))] ${
            scanDraft.error ? "bg-red-50 text-red-800" : "bg-[#fcf5e9] text-[#423424]"
          }`}
        >
          {scanDraft.error
            ? `Your last scan didn't finish. ${scanDraft.error}`
            : scanDraft.loading
              ? "Your last menu is still being checked."
              : "Your last menu has been checked."}
          <button
            onClick={() => nav("/scan/review", { state: { draftId: scanDraft.id } })}
            className="block min-h-11 text-[13px] underline font-medium"
          >
            {scanDraft.error || scanDraft.loading ? "Open that scan" : "See the results"}
          </button>
        </div>
      )}

      {unread > 0 && <p role="alert" className="shrink-0 px-4 py-2 text-[13px] bg-red-50 text-red-800">{unreadMessage(unread)}</p>}

      <div ref={viewportRef} className="flex-1 relative overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />

        {perm === "denied" && (
          <div className="absolute inset-0 bg-black z-20">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="absolute left-6 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20 transition-colors top-[max(1rem,env(safe-area-inset-top,0px))]"
            >
              <ArrowLeft size={20} className="text-white" />
            </button>
            {/* Ends above the photos and buttons, and scrolls when large text doesn't fit. */}
            <div className={`absolute inset-x-0 top-16 flex flex-col overflow-y-auto px-8 text-center ${photos.length > 0 ? "bottom-50" : "bottom-28"}`}>
              <div className="my-auto flex flex-col items-center">
                <Camera size={48} className="text-white/50 mb-4 shrink-0" />
                <h2 className="text-white text-[20px] font-semibold mb-2">
                  Camera access required
                </h2>
                <p className="text-white/70 text-[14px] leading-relaxed mb-6">
                  Allow camera access in your browser or device settings, then try
                  again. You can also upload a photo with the button below.
                </p>
                <button
                  onClick={() => startCamera()}
                  className="px-6 py-3 rounded-full bg-[#525a3f] text-white text-[15px] font-medium active:scale-95 transition-transform"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {perm === "requesting" && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-20">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="absolute left-6 w-10 h-10 rounded-full bg-black/30 flex items-center justify-center active:bg-black/50 transition-colors top-[max(1rem,env(safe-area-inset-top,0px))]"
            >
              <ArrowLeft size={20} className="text-white" />
            </button>
            <p className="text-white/80 text-[15px]">Requesting camera…</p>
          </div>
        )}

        <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/90 via-black/70 to-transparent px-6 pb-10 pt-[max(1rem,env(safe-area-inset-top,0px))]">
          <button
            onClick={goBack}
            aria-label="Back"
            className="mb-2 w-10 h-10 rounded-full bg-black/40 flex items-center justify-center active:bg-black/60 transition-colors shrink-0"
          >
            <ArrowLeft size={20} className="text-white" />
          </button>
          <h1 className="text-white text-[28px] font-semibold mb-3">
            Scan your menu
          </h1>
          <p className="text-white/80 text-[15px] leading-snug">
            Take photos directly from above the menu (not at an angle). If the
            menu is long, capture it in chunks so each photo is clear.
          </p>
        </div>

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="w-[280px] h-[280px] relative">
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/60 rounded-tl-lg" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/60 rounded-tr-lg" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/60 rounded-bl-lg" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/60 rounded-br-lg" />
          </div>
        </div>

        {photos.length > 0 && (
          <div className="absolute bottom-32 inset-x-0 px-6 pt-2 flex gap-2 overflow-x-auto z-30">
            {photos.map((photo, i) => (
              <div key={i} className="relative shrink-0">
                <div className="w-14 h-14 rounded-lg border border-white/20 overflow-hidden">
                  <img
                    src={photo}
                    alt={`Capture ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => removePhoto(i)}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-[#d4183d] rounded-full flex items-center justify-center"
                >
                  <X size={12} className="text-white" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Above the camera-blocked message, so photo upload still works */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent pt-16 pb-6 px-6 z-30 pointer-events-none [&_button]:pointer-events-auto">
          <div className="relative flex items-center justify-center">
            <button
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload photos"
              className="absolute left-0 w-12 h-12 rounded-full bg-white/20 flex items-center justify-center active:bg-white/30 transition-colors"
            >
              <Image size={20} className="text-white" />
            </button>

            <button
              onClick={capturePhoto}
              disabled={perm !== "granted"}
              aria-label="Take photo"
              className="w-16 h-16 rounded-full bg-white border-4 border-[#525a3f] active:scale-95 transition-transform disabled:opacity-40"
            />

            {photos.length > 0 && (
              <button
                onClick={() =>
{
                  const draftId = `draft-${Date.now()}`;
                  setScanDrafts((prev) => [...prev, { id: draftId, photos, note: "", loading: false, error: null }]);
                  nav("/scan/review", { state: { draftId } });
                }
                }
                className="absolute right-0 min-h-12 max-w-[calc(50%-2.5rem)] px-5 leading-tight rounded-full bg-[#525a3f] flex items-center justify-center text-white text-[14px] font-semibold active:scale-95 transition-transform"
              >
                Next ({photos.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
