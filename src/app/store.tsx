import { createContext, useContext, useState, useEffect, useRef, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { isSampleScan } from "./lib/analyzeMenu";

export interface CardSection {
  id: string;
  label: string;
  content: string;
  isBold: boolean;
  isVisible: boolean;
  isEditable: boolean;
  /** Default wording this edit replaced. Undefined means the text is unedited. */
  editedFrom?: string;
  /** Default wording at the time the section was hidden. */
  hiddenFrom?: string;
}

export interface UserProfile {
  name: string;
  reason: number[];
  condition: string[];
  otherDietaryPreferences: string;
  symptomatic: number;
  symptomNotes: string;
  crossContamination: number;
  crossContaminationNotes: string;
  isHelpingOther: boolean;
  additionalRestrictions: string[];
  customBlockedIngredients: string[];
  spokenLanguages?: string;
  /**
   * Saved card edits. Older versions saved to `cardSections`, but the card never
   * showed those edits, so they are ignored rather than suddenly applied.
   */
  cardSettings?: CardSection[];
}

type RiskLevel = "safe" | "caution";

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  riskLevel: RiskLevel;
  notes: string;
}

export interface Trip {
  id: string;
  name: string;
  location: string;
  image: string;
  startDate?: string;
  endDate?: string;
  restaurants: Restaurant[];
}

export interface ScanHistoryEntry {
  id: string;
  scannedAt: string;
  restaurant: string;
  cuisine: string;
  results: unknown;
}

/**
 * One visit to Review Photos. It lives here so leaving that screen doesn't lose
 * the photos and note, or hide that a scan is running, finished or failed.
 */
export interface ScanDraft {
  id: string;
  photos: string[];
  note: string;
  loading: boolean;
  error: string | null;
  results?: unknown;
  /** When its last scan started. */
  startedAt?: number;
  endedAt?: number;
  /** The results have been on screen, so they aren't waiting to be seen. */
  opened?: boolean;
}

const STORAGE_KEY = "glutenguard_state";
const ACCOUNT_SNAPSHOT_KEY = "glutenguard_account_snapshot";
const SCAN_HISTORY_KEY = "glutenguard_scan_history";
const SESSION_KEY = "glutenguard_session";

const DEFAULT_PROFILE: UserProfile = {
  name: "",
  reason: [],
  condition: [],
  otherDietaryPreferences: "",
  symptomatic: -1,
  symptomNotes: "",
  crossContamination: -1,
  crossContaminationNotes: "",
  isHelpingOther: false,
  additionalRestrictions: [],
  customBlockedIngredients: [],
};

interface PersistedState {
  profile: UserProfile;
  onboardingComplete: boolean;
  cardLanguage: string;
  trips: Trip[];
  scanHistory?: ScanHistoryEntry[];
}

function migrateProfile(raw: unknown): UserProfile {
  const p = { ...DEFAULT_PROFILE, ...(raw as Partial<UserProfile> ?? {}) } as UserProfile;
  const legacyCondition = (raw as { condition?: unknown })?.condition;
  if (typeof legacyCondition === "string") {
    p.condition = legacyCondition ? [legacyCondition] : [];
  } else if (Array.isArray(legacyCondition)) {
    p.condition = legacyCondition.filter((c): c is string => typeof c === "string");
  } else {
    p.condition = [];
  }
  return p;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        profile: migrateProfile(parsed.profile),
        onboardingComplete: parsed.onboardingComplete ?? false,
        cardLanguage: parsed.cardLanguage ?? "en",
        trips: parsed.trips ?? [],
      };
    }
  } catch {
    // corrupted storage — start fresh
  }
  return {
    profile: DEFAULT_PROFILE,
    onboardingComplete: false,
    cardLanguage: "en",
    trips: [],
  };
}

function saveState(state: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage quota exceeded or unavailable — silently ignore
  }
}

function loadAccountSnapshot(): PersistedState | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      profile: migrateProfile(parsed.profile),
      onboardingComplete: parsed.onboardingComplete ?? true,
      cardLanguage: parsed.cardLanguage ?? "en",
      trips: parsed.trips ?? [],
      scanHistory: parsed.scanHistory,
    };
  } catch {
    return null;
  }
}

function loadHistory(): ScanHistoryEntry[] {
  try {
    const raw = localStorage.getItem(SCAN_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ScanHistoryEntry[]).filter((entry) => !isSampleScan(entry.results)) : [];
  } catch { return []; }
}

/** Changes at every sign-out, to tell this person's pages in the browser's history from the last person's. */
export function currentSession(): string {
  try { return localStorage.getItem(SESSION_KEY) ?? ""; } catch { return ""; }
}

interface AppState {
  profile: UserProfile;
  setProfile: (p: Partial<UserProfile>) => void;
  onboardingComplete: boolean;
  setOnboardingComplete: (v: boolean) => void;
  cardLanguage: string;
  setCardLanguage: (v: string) => void;
  trips: Trip[];
  setTrips: (trips: Trip[]) => void;
  addTrip: (trip: Trip) => void;
  updateTrip: (id: string, updates: Partial<Trip>) => void;
  deleteTrip: (id: string) => void;
  /** False if the user chose to stay signed in. */
  signOut: () => boolean;
  /** Goes up each time an account is signed out, here or in another tab. */
  signOuts: number;
  hasDraft: (id: string) => boolean;
  restoreAccount: () => boolean;
  lastScanResults: unknown | null;
  setLastScanResults: (r: unknown | null) => void;
  scanDrafts: ScanDraft[];
  setScanDrafts: Dispatch<SetStateAction<ScanDraft[]>>;
  /** The newest scan, if it is running, failed, or finished without being opened. */
  waitingScan: ScanDraft | null;
  missedScan: ScanDraft | null;
  scanHistory: ScanHistoryEntry[];
  addScanHistory: (entry: ScanHistoryEntry) => void;
}

const Ctx = createContext<AppState>({} as AppState);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = loadState();

  const [profile, _setProfile] = useState<UserProfile>(initial.profile);
  const [onboardingComplete, _setOnboardingComplete] = useState(initial.onboardingComplete);
  const [cardLanguage, _setCardLanguage] = useState(initial.cardLanguage);
  const [trips, _setTrips] = useState<Trip[]>(initial.trips);
  const [lastScanResults, setLastScanResults] = useState<unknown | null>(null);
  const [scanDrafts, setScanDrafts] = useState<ScanDraft[]>([]);
  const newestScan = scanDrafts.filter((d) => d.startedAt).sort((a, b) => b.startedAt! - a.startedAt!)[0];
  const waitingScan = newestScan && !newestScan.opened ? newestScan : null;
  /** An older scan that ended after the newest one began, so nobody has seen how. */
  const missedScan = waitingScan ?? scanDrafts.find((d) => !d.opened && d.endedAt && newestScan && d.endedAt > newestScan.startedAt!) ?? null;

  const [scanHistory, _setScanHistory] = useState<ScanHistoryEntry[]>(loadHistory);
  const draftsRef = useRef(scanDrafts);
  draftsRef.current = scanDrafts;
  const hasDraft = (id: string) => draftsRef.current.some((d) => d.id === id);

  const [signOuts, setSignOuts] = useState(0);
  const signedIn = useRef(onboardingComplete);
  signedIn.current = onboardingComplete;

  // Another tab saved something. Without this, this tab's next save would undo it.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SCAN_HISTORY_KEY) _setScanHistory(loadHistory());
      if (e.key !== STORAGE_KEY) return;
      const s = loadState();
      _setProfile(s.profile); _setOnboardingComplete(s.onboardingComplete); _setCardLanguage(s.cardLanguage); _setTrips(s.trips);
      // Signed out there. This tab's scans were that person's too.
      // Read from the event: a tab that was asleep may find the next person already signed in.
      if (signedIn.current && !JSON.parse(e.newValue ?? "{}").onboardingComplete) { setLastScanResults(null); setScanDrafts([]); setSignOuts((n) => n + 1); }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addScanHistory = (entry: ScanHistoryEntry) => {
    _setScanHistory((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      try { localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  // Persist every change to localStorage
  useEffect(() => {
    saveState({ profile, onboardingComplete, cardLanguage, trips });
  }, [profile, onboardingComplete, cardLanguage, trips]);

  const setProfile = (p: Partial<UserProfile>) =>
    _setProfile((prev) => ({ ...prev, ...p }));

  const setOnboardingComplete = (v: boolean) => _setOnboardingComplete(v);
  const setCardLanguage = (v: string) => _setCardLanguage(v);
  const setTrips = (t: Trip[]) => _setTrips(t);

  const addTrip = (trip: Trip) => _setTrips((prev) => [...prev, trip]);

  const updateTrip = (id: string, updates: Partial<Trip>) =>
    _setTrips((prev) =>
      prev.map((trip) => (trip.id === id ? { ...trip, ...updates } : trip))
    );

  const deleteTrip = (id: string) =>
    _setTrips((prev) => prev.filter((trip) => trip.id !== id));

  const signOut = () => {
    // Already signed out: saving now would replace the account with an empty one.
    if (onboardingComplete) {
      // Signing in takes an account out of storage, so one that's still there is someone else's.
      // Older versions left a copy behind, though. If all of it is in this account, it is this person's.
      const other = loadAccountSnapshot();
      const theirs = other ? [...other.trips, ...(other.scanHistory ?? [])] : [];
      const kept = [...trips, ...scanHistory];
      const isOwn =
        // Two people can give the same answers, so what they saved has to match too.
        (JSON.stringify(other?.profile) === JSON.stringify(profile) &&
          theirs.every((x) => kept.some((k) => JSON.stringify(k) === JSON.stringify(x)))) ||
        // A name alone isn't proof, and everyone gets the sample trips, "1" and "2".
        (profile.name && other?.profile.name === profile.name &&
          theirs.some((x) => !["1", "2"].includes(x.id)) &&
          theirs.every((x) => kept.some((k) => k.id === x.id)));
      if (other && !isOwn && !window.confirm(`This device can only keep one signed-out account. Signing out will replace the one saved for ${other.profile.name || "someone else"}. Sign out anyway?`)) return false;
      try {
        localStorage.setItem(ACCOUNT_SNAPSHOT_KEY, JSON.stringify({ profile, onboardingComplete, cardLanguage, trips, scanHistory }));
      } catch {
        if (!window.confirm("This device can't save your account, so you won't be able to sign back in to it. Sign out anyway?")) return false;
      }
    }
    try {
      localStorage.removeItem(SCAN_HISTORY_KEY);
      localStorage.setItem(SESSION_KEY, String(Date.now()));
    } catch {}
    _setScanHistory([]);
    _setProfile(DEFAULT_PROFILE);
    _setOnboardingComplete(false);
    _setCardLanguage("en");
    _setTrips([]);
    setLastScanResults(null);
    setScanDrafts([]);
    return true;
  };

  const restoreAccount = () => {
    // The welcome page can be left open while someone signs in. Don't replace them.
    if (onboardingComplete) return true;
    const snapshot = loadAccountSnapshot();
    if (!snapshot) return false;
    // Removed first, so there's room to write the history below. But if this browser can't save, it is the only
    // copy, so try a save. The text has to change (saving the same text does nothing) and not grow (storage may be full).
    try {
      const saved = JSON.parse(localStorage.getItem(ACCOUNT_SNAPSHOT_KEY)!);
      localStorage.setItem(ACCOUNT_SNAPSHOT_KEY, JSON.stringify({ ...saved, onboardingComplete: 1 }));
      localStorage.removeItem(ACCOUNT_SNAPSHOT_KEY);
    } catch {}
    _setProfile(snapshot.profile);
    _setOnboardingComplete(true);
    _setCardLanguage(snapshot.cardLanguage);
    _setTrips(snapshot.trips);
    // Accounts saved by older versions have no history of their own. Leave what's there.
    if (snapshot.scanHistory) {
      _setScanHistory(snapshot.scanHistory);
      try { localStorage.setItem(SCAN_HISTORY_KEY, JSON.stringify(snapshot.scanHistory)); } catch {}
    }
    return true;
  };

  return (
    <Ctx.Provider
      value={{
        profile,
        setProfile,
        onboardingComplete,
        setOnboardingComplete,
        cardLanguage,
        setCardLanguage,
        trips,
        setTrips,
        addTrip,
        updateTrip,
        deleteTrip,
        signOut,
        signOuts,
        hasDraft,
        missedScan,
        restoreAccount,
        lastScanResults,
        setLastScanResults,
        scanDrafts,
        setScanDrafts,
        waitingScan,
        scanHistory,
        addScanHistory,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
