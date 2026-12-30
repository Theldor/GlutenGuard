import { useNavigate, useLocation } from "react-router";
import { Camera, Map, Plane, User } from "lucide-react";
import { useApp } from "../store";

const tabs = [
  { path: "/scan", label: "Scan", icon: Camera },
  { path: "/explore", label: "Explore", icon: Map },
  { path: "/travel", label: "Trips", icon: Plane },
  { path: "/profile", label: "Profile", icon: User },
];

export function BottomTabs() {
  const nav = useNavigate();
  const loc = useLocation();
  const { lastScanResults, waitingScan } = useApp();

  const handleTab = (path: string) => {
    // On Review Photos, or when a newer scan is running or failed, the camera page explains.
    const latestScan = loc.pathname === "/scan/review" ? null : waitingScan ? waitingScan.results : lastScanResults;
    if (path === "/scan" && latestScan) {
      // Already on screen, so opening it again would only add a Back step.
      if (!waitingScan?.results && loc.pathname === "/scan/results" && loc.state?.results && !loc.state.fromHistory) return;
      nav("/scan/results", { state: { results: latestScan } });
    } else {
      nav(path);
    }
  };

  return (
    <div className="flex items-center justify-around border-t border-[#dbcdbd] bg-white py-2 shrink-0">
      {tabs.map((t) => {
        const active = loc.pathname.startsWith(t.path);
        return (
          <button
            key={t.path}
            onClick={() => handleTab(t.path)}
            className={`flex flex-col items-center gap-0.5 flex-1 min-w-0 py-1 ${active ? "text-[#525a3f]" : "text-[#846848]"}`}
          >
            <t.icon size={22} />
            <span className="text-[11px]">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
