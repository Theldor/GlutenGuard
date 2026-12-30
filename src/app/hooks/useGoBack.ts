import { useNavigate } from "react-router";

/** Goes back one screen, or to `fallback` when this was the first screen opened. */
export function useGoBack(fallback: string) {
  const nav = useNavigate();
  return () => {
    // React Router numbers its history entries. 0 or nothing means there's no earlier one.
    if (window.history.state?.idx > 0) nav(-1);
    else nav(fallback, { replace: true });
  };
}
