import { useEffect, useRef, useState } from "react";

const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled):not([type=file]), textarea:not(:disabled)";

/**
 * Keyboard behavior for a dialog: takes focus when it opens, keeps Tab inside,
 * calls onClose on Escape, and returns focus when it goes away. Put the
 * returned ref on an element with role="dialog" and tabIndex={-1}.
 */
export function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Read while rendering: by the time effects run, an autoFocus field may have focus.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    // preventScroll: a sliding panel is still off-screen, and focusing would scroll it in.
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      const panel = ref.current;
      if (!panel) return;
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab") return;

      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = !panel.contains(active) || active === panel;
      if (e.shiftKey ? outside || active === first : outside || active === last) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  return ref;
}
