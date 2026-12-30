import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDialog } from "../hooks/useDialog";

/** Full-height sheet that slides up over the current screen. */
export function SlideUpModal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const [phase, setPhase] = useState<"entering" | "open" | "closing">("entering");
  const closing = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Opening adds a history entry, so the phone's Back button closes the sheet
  // instead of leaving the screen under it. Every other way to close goes back too.
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    window.history.back();
  };
  const panelRef = useDialog(close);

  useEffect(() => {
    // Same page and state, one step later in the router's own count.
    const state = window.history.state;
    window.history.pushState({ ...state, idx: (state?.idx ?? 0) + 1, sheet: true }, "");

    let timer: ReturnType<typeof setTimeout>;
    const onPopState = () => {
      closing.current = true;
      setPhase("closing");
      clearTimeout(timer);
      timer = setTimeout(() => onCloseRef.current(), 500);
    };
    window.addEventListener("popstate", onPopState);
    requestAnimationFrame(() => setPhase("open"));
    return () => {
      window.removeEventListener("popstate", onPopState);
      clearTimeout(timer);
    };
  }, []);

  const isVisible = phase === "open";

  return (
    <>
      <div
        className="absolute inset-0 z-50 bg-black transition-opacity duration-500"
        style={{ opacity: isVisible ? 0.5 : 0 }}
        onClick={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="absolute inset-0 z-50 flex flex-col bg-white rounded-t-3xl overflow-hidden outline-none transition-transform duration-500 ease-out"
        style={{ transform: isVisible ? "translateY(0)" : "translateY(100%)" }}
      >
        {children(close)}
      </div>
    </>
  );
}
