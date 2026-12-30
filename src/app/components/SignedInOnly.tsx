import { Navigate, Outlet, useLocation } from "react-router";
import { useApp } from "../store";

/** Signed out, every page of the app leads to the welcome screen, however it was reached: Back, Forward, a link or another tab. */
export function SignedInOnly() {
  const { onboardingComplete } = useApp();
  const { key } = useLocation(); // so it redirects again on the next page, not just the first
  return onboardingComplete ? <Outlet /> : <Navigate key={key} to="/" replace />;
}
