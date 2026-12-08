import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowDownLeft, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, Ellipsis, HandCoins, Info, LayoutDashboard, Moon, NotebookPen, Pencil, Pin, Plus, Search, Settings, Share2, Sparkles, Sun, Target, Trash2, TrendingUp, Wallet } from "lucide-react";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { FlowChart } from "../components/FlowChart";
import { TontineChart } from "../components/TontineChart";
import { BootScreen, LockScreen } from "../components/LockScreen";
import { Onboarding } from "../components/Onboarding";
import { biometric } from "../lib/biometric";
import { currencyInfo, currencyList, formatCurrencyNumber } from "../lib/currency";
import { appMarkOf, DEFAULT_TAGLINE, initialsOf, loadProfile, saveProfile, type Profile } from "../lib/profile";
import { sharePdfDocument } from "../lib/share";
import type { PdfBrand, PdfDocument } from "../lib/pdf";

declare const __APP_VERSION__: string;
import styles from "./_index.module.css";
import coverBanner from "../images/cover_neutral.webp";
import coverBannerNarrow from "../images/cover_neutral-1152.webp";

type Kind = "in" | "out";
type Tx = { id: string; name: string; detail: string; date: string; amount: number; kind: Kind; tag: string };
type Note = { id: string; title: string; body: string; date: string; pinned: boolean };
type Currency = string;
type Position = { id: string; ticker: string; broker?: string; currency?: Currency; fx?: number; name: string; quantity: number; buyPrice: number; buyDate: string; price: number };
type Tontine = { id: string; name: string; monthly: number; startDate: string; duration: number; tone: string; amounts: number[] };

const STORAGE_KEY = "elhadj10.finance.operations.v1";
const NOTES_KEY = "elhadj10.finance.notes.v1";
const POSITIONS_KEY = "elhadj10.finance.positions.v1";
const FX_KEY = "elhadj10.finance.fx.v1";
const TONTINES_KEY = "elhadj10.finance.tontines.v1";
const THEME_KEY = "elhadj10.finance.theme";
const DEFAULT_TONTINE_DURATION = 10;
const TONTINE_MAX_DURATION = 60;
type Theme = "light" | "dark";

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* stockage indisponible : on suit le système */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
const MONTHS_SHORT = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"];
const MONTHS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

const fmtNum = (n: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n).replace(/\u202f|\u00a0/g, " ");
const parseCfa = (raw: string) => Number(raw.replace(/\s/g, "").replace(/\./g, "").replace(",", "."));
const fmtDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(d);
};
const todayISO = () => new Date().toISOString().slice(0, 10);
const parseAmount = (raw: string) => Number(raw.replace(/\s/g, "").replace(",", "."));
const symbolOf = (currency: Currency) => currencyInfo(currency).symbol;

/** Numéro de build Android déduit du barème maison (v3.1.1 → 30101). */
const versionCodeOf = (version: string): string => {
  const [major = 0, minor = 0, patch = 0] = version.split(".").map((part) => Number.parseInt(part, 10) || 0);
  return String(major * 10000 + minor * 100 + patch);
};

/** Nom de fichier sûr pour un PDF partagé. */
const fileSlug = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 28) || "entree";

function loadRate(): string {
  try {
    const raw = localStorage.getItem(FX_KEY);
    return raw && parseAmount(raw) > 0 ? raw : "1";
  } catch {
    return "1";
  }
}
const monthKey = (iso: string) => iso.slice(0, 7);

function isTx(value: unknown): value is Tx {
  const t = value as Tx;
  return !!t && typeof t.id === "string" && typeof t.name === "string" && typeof t.date === "string" && typeof t.amount === "number" && (t.kind === "in" || t.kind === "out");
}

function loadTransactions(): Tx[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTx) : [];
  } catch {
    return [];
  }
}

function isNote(value: unknown): value is Note {
  const n = value as Note;
  return !!n && typeof n.id === "string" && typeof n.title === "string" && typeof n.body === "string" && typeof n.date === "string" && typeof n.pinned === "boolean";
}

function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isNote) : [];
  } catch {
    return [];
  }
}

function isPosition(value: unknown): value is Position {
  const p = value as Position;
  return (
    !!p &&
    typeof p.id === "string" &&
    typeof p.ticker === "string" &&
    typeof p.name === "string" &&
    typeof p.quantity === "number" &&
    Number.isFinite(p.quantity) &&
    typeof p.buyPrice === "number" &&
    Number.isFinite(p.buyPrice) &&
    typeof p.buyDate === "string" &&
    (p.broker === undefined || typeof p.broker === "string") &&
    (p.currency === undefined || (typeof p.currency === "string" && /^[A-Z]{3}$/.test(p.currency))) &&
    (p.fx === undefined || (typeof p.fx === "number" && Number.isFinite(p.fx) && p.fx > 0)) &&
    typeof p.price === "number" &&
    Number.isFinite(p.price)
  );
}

function loadPositions(): Position[] {
  try {
    const raw = localStorage.getItem(POSITIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isPosition) : [];
  } catch {
    return [];
  }
}

/** Palette de couleurs proposée à la création de chaque tontine. */
const TONTINE_PALETTES = [
  { id: "sunset", label: "Soleil couchant", from: "#FFD166", to: "#EF476F" },
  { id: "ocean", label: "Océan", from: "#06D6A0", to: "#118AB2" },
  { id: "forest", label: "Forêt", from: "#95D5B2", to: "#1B4332" },
  { id: "berry", label: "Baies", from: "#F72585", to: "#7209B7" },
  { id: "amber", label: "Ambre", from: "#F4A261", to: "#9C2C13" },
  { id: "lagoon", label: "Lagon", from: "#48CAE4", to: "#0077B6" },
];
const LEGACY_TONES: Record<string, string> = { assetou: "sunset", bintou: "ocean" };
const toneOf = (id: string) => TONTINE_PALETTES.find((tone) => tone.id === id) ?? TONTINE_PALETTES[0];

/** Aucune tontine préremplie : chaque utilisateur crée les siennes. */
function defaultTontines(): Tontine[] {
  return [];
}

function normalizeTontine(value: unknown): Tontine | null {
  const t = value as Partial<Tontine>;
  if (!t || typeof t.id !== "string" || typeof t.name !== "string" || typeof t.startDate !== "string") return null;
  const monthly = typeof t.monthly === "number" && Number.isFinite(t.monthly) && t.monthly > 0 ? t.monthly : 0;
  const duration =
    typeof t.duration === "number" && Number.isFinite(t.duration)
      ? Math.max(1, Math.min(TONTINE_MAX_DURATION, Math.round(t.duration)))
      : DEFAULT_TONTINE_DURATION;
  const tone = typeof t.tone === "string" && TONTINE_PALETTES.some((palette) => palette.id === t.tone) ? t.tone : LEGACY_TONES[t.id] ?? TONTINE_PALETTES[0].id;
  const amounts = Array.from({ length: duration }, (_, index) => {
    const raw = Array.isArray(t.amounts) ? t.amounts[index] : 0;
    return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
  });
  return { id: t.id, name: t.name, monthly, startDate: t.startDate, duration, tone, amounts };
}

function loadTontines(): Tontine[] {
  try {
    const raw = localStorage.getItem(TONTINES_KEY);
    if (!raw) return defaultTontines();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultTontines();
    return parsed.map(normalizeTontine).filter((t): t is Tontine => t !== null);
  } catch {
    return defaultTontines();
  }
}

/** Numéro du mois en cours (0 si la tontine n'a pas encore commencé). */
function tontineCurrentMonth(startISO: string, duration: number, now = new Date()): number {
  const start = new Date(`${startISO}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const elapsed = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1;
  return Math.max(0, Math.min(Math.max(1, duration), elapsed));
}

function tontineMonths(startISO: string, duration: number) {
  const start = new Date(`${startISO}T00:00:00`);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  return Array.from({ length: Math.max(1, duration) }, (_, index) => {
    const date = new Date(safeStart.getFullYear(), safeStart.getMonth() + index, 1);
    const month = MONTHS_LONG[date.getMonth()];
    return {
      label: MONTHS_SHORT[date.getMonth()],
      year: String(date.getFullYear()).slice(2),
      full: `${month.charAt(0).toUpperCase()}${month.slice(1)} ${date.getFullYear()}`,
      date,
    };
  });
}

function tontineEndLabel(startISO: string, duration: number): string {
  const start = new Date(`${startISO}T00:00:00`);
  if (Number.isNaN(start.getTime())) return "—";
  const end = new Date(start.getFullYear(), start.getMonth() + Math.max(1, duration) - 1, 1);
  return fmtDate(`${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-01`);
}

function AmountInput({ value, onChange, ariaLabel }: { value: number; onChange: (value: number) => void; ariaLabel: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value > 0 ? fmtNum(value) : "");
  return (
    <input
      className={styles.monthInput}
      value={display}
      inputMode="decimal"
      placeholder="—"
      aria-label={ariaLabel}
      onFocus={() => setDraft(value > 0 ? String(value) : "")}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        const parsed = parseCfa(raw);
        onChange(Number.isFinite(parsed) && parsed > 0 ? parsed : 0);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export default function FinanceHome() {
  const [transactions, setTransactions] = useState<Tx[]>(() => loadTransactions());
  const [range, setRange] = useState<12 | 6>(12);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("Toutes");
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [amount, setAmount] = useState("");
  const [tag, setTag] = useState("");
  const [date, setDate] = useState(todayISO());
  const [kind, setKind] = useState("Revenu");
  const [view, setView] = useState<"dashboard" | "notes" | "portfolio" | "tontines">("dashboard");
  const [notes, setNotes] = useState<Note[]>(() => loadNotes());
  const [noteSearch, setNoteSearch] = useState("");
  const [noteFilter, setNoteFilter] = useState("Toutes");
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteDate, setNoteDate] = useState(todayISO());
  const [notePinned, setNotePinned] = useState(false);
  const [positions, setPositions] = useState<Position[]>(() => loadPositions());
  const [tontines, setTontines] = useState<Tontine[]>(() => loadTontines());
  const [showTontineModal, setShowTontineModal] = useState(false);
  const [editingTontine, setEditingTontine] = useState<string | null>(null);
  const [tontineName, setTontineName] = useState("");
  const [tontineMonthly, setTontineMonthly] = useState("");
  const [tontineDuration, setTontineDuration] = useState(String(DEFAULT_TONTINE_DURATION));
  const [tontineStart, setTontineStart] = useState(todayISO());
  const [tontineTone, setTontineTone] = useState(TONTINE_PALETTES[0].id);
  const [tontineFillElapsed, setTontineFillElapsed] = useState(false);
  const [showPositionModal, setShowPositionModal] = useState(false);
  const [editingPosition, setEditingPosition] = useState<string | null>(null);
  const [posTicker, setPosTicker] = useState("");
  const [posBroker, setPosBroker] = useState("");
  const [posCurrency, setPosCurrency] = useState<Currency>("EUR");
  const [posFx, setPosFx] = useState("");
  const legacyUsdRate = useMemo(() => {
    const parsed = parseAmount(loadRate());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }, []);
  const [posName, setPosName] = useState("");
  const [posQty, setPosQty] = useState("");
  const [posBuy, setPosBuy] = useState("");
  const [posPrice, setPosPrice] = useState("");
  const [posDate, setPosDate] = useState(todayISO());
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile());
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [profName, setProfName] = useState("");
  const [profAppName, setProfAppName] = useState("");
  const [profTagline, setProfTagline] = useState("");
  const [profCurrency, setProfCurrency] = useState("EUR");
  const [locked, setLocked] = useState<boolean | null>(null);
  const protectionAvailable = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Premier lancement : l'accueil de personnalisation passe avant tout.
      if (!loadProfile() || !Capacitor.isNativePlatform()) {
        if (!cancelled) setLocked(false);
        return;
      }
      try {
        const info = await biometric.isAvailable();
        protectionAvailable.current = info.biometric;
        if (!cancelled) setLocked(info.biometric);
      } catch {
        if (!cancelled) setLocked(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let hiddenAt = 0;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && protectionAvailable.current && Date.now() - hiddenAt > 60000) setLocked(true);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* stockage indisponible : le thème reste en mémoire */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#111a14" : "#f2f3ee");
    if (Capacitor.isNativePlatform()) {
      void SystemBars.setStyle({ style: theme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {
        /* barres système non pilotables : le thème de l'app suffit */
      });
    }
  }, [theme]);

  useEffect(() => {
    if (profile) document.title = `${profile.appName} — Finance`;
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      /* stockage indisponible : les opérations restent en mémoire */
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    } catch {
      /* stockage indisponible : les notes restent en mémoire */
    }
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(POSITIONS_KEY, JSON.stringify(positions));
    } catch {
      /* stockage indisponible : le portefeuille reste en mémoire */
    }
  }, [positions]);

  useEffect(() => {
    try {
      localStorage.setItem(TONTINES_KEY, JSON.stringify(tontines));
    } catch {
      /* stockage indisponible : les tontines restent en mémoire */
    }
  }, [tontines]);

  const totals = useMemo(() => {
    const income = transactions.filter((t) => t.kind === "in").reduce((sum, t) => sum + t.amount, 0);
    const expenses = transactions.filter((t) => t.kind === "out").reduce((sum, t) => sum + t.amount, 0);
    return { income, expenses, balance: income - expenses };
  }, [transactions]);

  const monthly = useMemo(() => {
    const current = new Date();
    const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const currentKey = keyOf(current);
    const previousKey = keyOf(new Date(current.getFullYear(), current.getMonth() - 1, 1));

    const inMonth = (key: string, k: Kind) =>
      transactions.filter((t) => monthKey(t.date) === key && t.kind === k).reduce((sum, t) => sum + t.amount, 0);

    const income = inMonth(currentKey, "in");
    const expenses = inMonth(currentKey, "out");
    const prevIncome = inMonth(previousKey, "in");
    const prevExpenses = inMonth(previousKey, "out");

    const delta = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : null);

    return {
      income,
      expenses,
      net: income - expenses,
      incomeDelta: delta(income, prevIncome),
      expensesDelta: delta(expenses, prevExpenses),
      label: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(current),
    };
  }, [transactions]);

  const chartData = useMemo(() => {
    const now = new Date();
    const buckets = Array.from({ length: range }, (_, index) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (range - 1 - index), 1);
      return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: MONTHS_SHORT[d.getMonth()], income: 0, expenses: 0 };
    });
    const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
    for (const t of transactions) {
      const bucket = byKey.get(monthKey(t.date));
      if (!bucket) continue;
      if (t.kind === "in") bucket.income += t.amount;
      else bucket.expenses += t.amount;
    }
    return buckets;
  }, [transactions, range]);

  const chartIncome = chartData.reduce((sum, bucket) => sum + bucket.income, 0);
  const chartScale = useMemo(() => {
    const highest = chartData.reduce((max, bucket) => Math.max(max, bucket.income, bucket.expenses), 0);
    const target = highest > 0 ? highest / 4 : 250;
    const magnitude = 10 ** Math.floor(Math.log10(target));
    const normalized = target / magnitude;
    const base = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
    const step = base * magnitude;
    const max = highest > 0 ? Math.ceil(highest / step) * step : 1000;
    const ticks: number[] = [];
    for (let value = 0; value <= max + step / 2; value += step) ticks.push(Math.round(value * 100) / 100);
    return { max, ticks };
  }, [chartData]);

  const breakdown = useMemo(() => {
    const byTag = new Map<string, number>();
    for (const t of transactions) {
      if (t.kind !== "out") continue;
      const label = t.tag.trim() || "Sans catégorie";
      byTag.set(label, (byTag.get(label) ?? 0) + t.amount);
    }
    const total = [...byTag.values()].reduce((sum, value) => sum + value, 0);
    return [...byTag.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value, pct: total > 0 ? Math.round((value / total) * 100) : 0 }));
  }, [transactions]);

  const rows = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))
        .filter((t) => (tab === "Toutes" || (tab === "Revenus" ? t.kind === "in" : t.kind === "out")) && `${t.name} ${t.detail} ${t.tag}`.toLowerCase().includes(search.trim().toLowerCase())),
    [transactions, tab, search],
  );

  const noteRows = useMemo(() => {
    const currentMonth = todayISO().slice(0, 7);
    return [...notes]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))
      .filter((note) => {
        if (noteFilter === "Épinglées" && !note.pinned) return false;
        if (noteFilter === "Ce mois-ci" && note.date.slice(0, 7) !== currentMonth) return false;
        return `${note.title} ${note.body}`.toLowerCase().includes(noteSearch.trim().toLowerCase());
      });
  }, [notes, noteFilter, noteSearch]);

  const pinnedCount = notes.filter((note) => note.pinned).length;

  const activeCurrency = profile?.currency ?? "EUR";
  const activeSymbol = currencyInfo(activeCurrency).symbol;
  const fmtMoney = (value: number) => formatCurrencyNumber(value, activeCurrency);
  const pdfBrand: PdfBrand = {
    appName: profile?.appName ?? "Finance",
    tagline: profile?.tagline ?? DEFAULT_TAGLINE,
    userName: profile?.name ?? "",
  };

  /** Taux de conversion d'une position vers la devise principale. */
  const rateOf = (position: Position): number => {
    if (!position.currency || position.currency === activeCurrency) return 1;
    if (typeof position.fx === "number" && Number.isFinite(position.fx) && position.fx > 0) return position.fx;
    return position.currency === "USD" ? legacyUsdRate : 1;
  };
  const toMain = (amount: number, currency?: Currency, fx?: number) => {
    if (!currency || currency === activeCurrency) return amount;
    const rate = typeof fx === "number" && Number.isFinite(fx) && fx > 0 ? fx : currency === "USD" ? legacyUsdRate : 1;
    return amount * rate;
  };

  const portfolio = useMemo(() => {
    const rows = [...positions].sort((a, b) => toMain(b.price * b.quantity, b.currency, b.fx) - toMain(a.price * a.quantity, a.currency, a.fx));
    const cost = rows.reduce((sum, p) => sum + toMain(p.buyPrice * p.quantity, p.currency, p.fx), 0);
    const value = rows.reduce((sum, p) => sum + toMain(p.price * p.quantity, p.currency, p.fx), 0);
    return { rows, cost, value, gain: value - cost, gainPct: cost > 0 ? ((value - cost) / cost) * 100 : null };
  }, [positions, activeCurrency, legacyUsdRate]);

  const tontineCards = useMemo(
    () =>
      tontines.map((tontine) => {
        const currentMonth = tontineCurrentMonth(tontine.startDate, tontine.duration);
        const months = tontineMonths(tontine.startDate, tontine.duration);
        const target = tontine.monthly * tontine.duration;
        const paidTotal = tontine.amounts.reduce((sum, amount) => sum + amount, 0);
        const paidCount = tontine.amounts.filter((amount) => amount > 0).length;
        const points = months.map((month, index) => ({
          label: month.label,
          full: month.full,
          amount: tontine.amounts[index] ?? 0,
          paid: (tontine.amounts[index] ?? 0) > 0,
          current: index + 1 === currentMonth,
        }));
        return {
          ...tontine,
          currentMonth,
          months,
          target,
          paidTotal,
          paidCount,
          remaining: Math.max(0, target - paidTotal),
          progress: target > 0 ? Math.min(100, Math.round((paidTotal / target) * 100)) : 0,
          points,
          startLabel: fmtDate(tontine.startDate),
          endLabel: tontineEndLabel(tontine.startDate, tontine.duration),
        };
      }),
    [tontines],
  );

  const tontineSummary = useMemo(() => {
    const paid = tontineCards.reduce((sum, card) => sum + card.paidTotal, 0);
    const target = tontineCards.reduce((sum, card) => sum + card.target, 0);
    const paidMonths = tontineCards.reduce((sum, card) => sum + card.paidCount, 0);
    return {
      paid,
      target,
      remaining: Math.max(0, target - paid),
      progress: target > 0 ? Math.min(100, Math.round((paid / target) * 100)) : 0,
      paidMonths,
      totalMonths: tontineCards.reduce((sum, card) => sum + card.duration, 0),
    };
  }, [tontineCards]);

  function addTransaction(event: React.FormEvent) {
    event.preventDefault();
    const value = Number(amount.replace(/\s/g, "").replace(",", "."));
    if (!title.trim() || !Number.isFinite(value) || value <= 0) return;
    setTransactions((current) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: title.trim(),
        detail: detail.trim(),
        date: date || todayISO(),
        amount: Math.abs(value),
        kind: kind === "Revenu" ? "in" : "out",
        tag: tag.trim() || (kind === "Revenu" ? "Revenu" : "Dépense"),
      },
      ...current,
    ]);
    setTitle("");
    setDetail("");
    setAmount("");
    setTag("");
    setDate(todayISO());
    setKind("Revenu");
    setShowModal(false);
  }

  function removeTransaction(tx: Tx) {
    if (!window.confirm(`Supprimer « ${tx.name} » ?`)) return;
    setTransactions((current) => current.filter((t) => t.id !== tx.id));
  }

  function addNote(event: React.FormEvent) {
    event.preventDefault();
    if (!noteTitle.trim()) return;
    setNotes((current) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: noteTitle.trim(),
        body: noteBody.trim(),
        date: noteDate || todayISO(),
        pinned: notePinned,
      },
      ...current,
    ]);
    setNoteTitle("");
    setNoteBody("");
    setNoteDate(todayISO());
    setNotePinned(false);
    setShowNoteModal(false);
  }

  function togglePin(note: Note) {
    setNotes((current) => current.map((item) => (item.id === note.id ? { ...item, pinned: !item.pinned } : item)));
  }

  function removeNote(note: Note) {
    if (!window.confirm(`Supprimer la note « ${note.title} » ?`)) return;
    setNotes((current) => current.filter((item) => item.id !== note.id));
  }

  function openPosition(position?: Position) {
    setEditingPosition(position?.id ?? null);
    setPosTicker(position?.ticker ?? "");
    setPosBroker(position?.broker ?? "");
    const currency = position?.currency ?? activeCurrency;
    setPosCurrency(currency);
    setPosFx(position ? (position.currency && position.currency !== activeCurrency ? String(rateOf(position)).replace(".", ",") : "") : "");
    setPosName(position?.name ?? "");
    setPosQty(position ? String(position.quantity).replace(".", ",") : "");
    setPosBuy(position ? String(position.buyPrice).replace(".", ",") : "");
    setPosPrice(position ? String(position.price).replace(".", ",") : "");
    setPosDate(position?.buyDate ?? todayISO());
    setShowPositionModal(true);
  }

  function closePositionModal() {
    setShowPositionModal(false);
    setEditingPosition(null);
    setPosTicker("");
    setPosBroker("");
    setPosCurrency(activeCurrency);
    setPosFx("");
    setPosName("");
    setPosQty("");
    setPosBuy("");
    setPosPrice("");
    setPosDate(todayISO());
  }

  function savePosition(event: React.FormEvent) {
    event.preventDefault();
    const quantity = parseAmount(posQty);
    const buyPrice = parseAmount(posBuy);
    const price = posPrice.trim() ? parseAmount(posPrice) : buyPrice;
    if (!posName.trim() || !Number.isFinite(quantity) || quantity <= 0) return;
    if (!Number.isFinite(buyPrice) || buyPrice < 0 || !Number.isFinite(price) || price < 0) return;
    const rawFx = parseAmount(posFx);
    const fx = posCurrency === activeCurrency ? 1 : Number.isFinite(rawFx) && rawFx > 0 ? rawFx : undefined;
    const entry: Position = {
      id: editingPosition ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ticker: posTicker.trim().toUpperCase(),
      broker: posBroker.trim(),
      currency: posCurrency,
      fx,
      name: posName.trim(),
      quantity,
      buyPrice,
      buyDate: posDate || todayISO(),
      price,
    };
    setPositions((current) => (editingPosition ? current.map((item) => (item.id === editingPosition ? entry : item)) : [entry, ...current]));
    closePositionModal();
  }

  function removePosition(position: Position) {
    if (!window.confirm(`Supprimer « ${position.name} » du portefeuille ?`)) return;
    setPositions((current) => current.filter((item) => item.id !== position.id));
  }

  function updateTontineAmount(id: string, index: number, value: number) {
    setTontines((current) =>
      current.map((tontine) =>
        tontine.id === id
          ? {
              ...tontine,
              amounts: tontine.amounts.map((amount, position) => (position === index ? Math.max(0, Math.round(value)) : amount)),
            }
          : tontine,
      ),
    );
  }

  function fillElapsedMonths() {
    if (!window.confirm("Remplir les mois écoulés avec la cotisation mensuelle de chaque tontine ? Les montants déjà saisis sur ces mois seront remplacés.")) return;
    setTontines((current) =>
      current.map((tontine) => {
        const currentMonth = tontineCurrentMonth(tontine.startDate, tontine.duration);
        return {
          ...tontine,
          amounts: tontine.amounts.map((amount, index) => (index + 1 <= currentMonth ? tontine.monthly : amount)),
        };
      }),
    );
  }

  function openTontine(tontine?: Tontine) {
    setEditingTontine(tontine?.id ?? null);
    setTontineName(tontine?.name ?? "");
    setTontineMonthly(tontine ? String(tontine.monthly) : "");
    setTontineDuration(tontine ? String(tontine.duration) : String(DEFAULT_TONTINE_DURATION));
    setTontineStart(tontine?.startDate ?? todayISO());
    setTontineTone(tontine?.tone ?? TONTINE_PALETTES[tontines.length % TONTINE_PALETTES.length].id);
    setTontineFillElapsed(false);
    setShowTontineModal(true);
  }

  function closeTontineModal() {
    setShowTontineModal(false);
    setEditingTontine(null);
    setTontineName("");
    setTontineMonthly("");
    setTontineDuration(String(DEFAULT_TONTINE_DURATION));
    setTontineStart(todayISO());
    setTontineTone(TONTINE_PALETTES[0].id);
    setTontineFillElapsed(false);
  }

  function saveTontine(event: React.FormEvent) {
    event.preventDefault();
    const monthly = parseCfa(tontineMonthly);
    const duration = Math.round(Number(tontineDuration.replace(",", ".")));
    if (!tontineName.trim() || !Number.isFinite(monthly) || monthly <= 0) return;
    if (!Number.isFinite(duration) || duration < 1 || duration > TONTINE_MAX_DURATION) return;
    const startDate = tontineStart || todayISO();
    const existing = editingTontine ? tontines.find((tontine) => tontine.id === editingTontine) : null;
    if (existing && duration < existing.amounts.length) {
      const lost = existing.amounts.slice(duration).reduce((sum, amount) => sum + amount, 0);
      if (lost > 0 && !window.confirm(`Réduire la durée à ${duration} mois supprimera ${fmtMoney(lost)} ${activeSymbol} déjà saisis sur les mois suivants. Continuer ?`)) return;
    }
    const amounts = Array.from({ length: duration }, (_, index) => {
      const raw = existing?.amounts[index];
      return typeof raw === "number" && Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
    });
    if (tontineFillElapsed) {
      const elapsed = tontineCurrentMonth(startDate, duration);
      for (let index = 0; index < elapsed; index += 1) amounts[index] = Math.round(monthly);
    }
    const entry: Tontine = {
      id: editingTontine ?? `tontine-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: tontineName.trim().toUpperCase(),
      monthly: Math.round(monthly),
      startDate,
      duration,
      tone: TONTINE_PALETTES.some((palette) => palette.id === tontineTone) ? tontineTone : TONTINE_PALETTES[0].id,
      amounts,
    };
    setTontines((current) => (editingTontine ? current.map((tontine) => (tontine.id === editingTontine ? entry : tontine)) : [entry, ...current]));
    closeTontineModal();
  }

  function removeTontine(tontine: Tontine) {
    if (!window.confirm(`Supprimer la tontine « ${tontine.name} » et tous ses montants ?`)) return;
    setTontines((current) => current.filter((item) => item.id !== tontine.id));
  }

  function shareEntry(doc: PdfDocument, fileName: string) {
    void sharePdfDocument(doc, pdfBrand, fileName).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      window.alert(`Partage impossible : ${message}`);
    });
  }

  function shareTransaction(tx: Tx) {
    const kindLabel = tx.kind === "in" ? "Revenu" : "Dépense";
    shareEntry(
      {
        title: "Reçu d'opération",
        subtitle: `${kindLabel} · ${fmtDate(tx.date)}`,
        amount: { label: kindLabel, value: `${fmtMoney(tx.amount)} ${activeCurrency}` },
        rows: [
          { label: "Libellé", value: tx.name },
          { label: "Catégorie", value: tx.tag || "—" },
          { label: "Détail", value: tx.detail || "—" },
          { label: "Date", value: fmtDate(tx.date) },
          { label: "Type", value: kindLabel },
          { label: "Devise", value: activeCurrency },
        ],
        footnote: `Document généré par ${pdfBrand.appName} à partir des données conservées sur cet appareil.`,
      },
      `operation-${tx.date}-${fileSlug(tx.name)}.pdf`,
    );
  }

  function shareNote(note: Note) {
    shareEntry(
      {
        title: "Note",
        subtitle: fmtDate(note.date),
        rows: [
          { label: "Titre", value: note.title },
          { label: "Date", value: fmtDate(note.date) },
          { label: "Épinglée", value: note.pinned ? "Oui" : "Non" },
        ],
        section: { title: "Contenu", body: note.body || "—" },
        footnote: `Document généré par ${pdfBrand.appName} à partir des données conservées sur cet appareil.`,
      },
      `note-${note.date}-${fileSlug(note.title)}.pdf`,
    );
  }

  function sharePosition(position: Position) {
    const currency = position.currency ?? activeCurrency;
    const value = toMain(position.price * position.quantity, currency, position.fx);
    const cost = toMain(position.buyPrice * position.quantity, currency, position.fx);
    const gain = value - cost;
    const rows = [
      { label: "Nom", value: position.name },
      { label: "Symbole", value: position.ticker || "—" },
      { label: "Courtier", value: position.broker || "—" },
      { label: "Devise", value: currency },
      { label: "Quantité", value: fmtNum(position.quantity) },
      { label: "Prix d'achat", value: `${fmtNum(position.buyPrice)} ${currency}` },
      { label: "Cours actuel", value: `${fmtNum(position.price)} ${currency}` },
      { label: "Date d'achat", value: fmtDate(position.buyDate) },
      { label: "Coût investi", value: `${fmtMoney(cost)} ${activeCurrency}` },
      { label: "Plus-value", value: `${gain >= 0 ? "+" : "−"} ${fmtMoney(Math.abs(gain))} ${activeCurrency}` },
    ];
    if (currency !== activeCurrency) {
      rows.push({ label: `Taux (1 ${currency})`, value: `${fmtNum(rateOf(position))} ${activeCurrency}` });
    }
    shareEntry(
      {
        title: "Fiche de position",
        subtitle: `${position.ticker || position.name} · ${fmtDate(position.buyDate)}`,
        amount: { label: "Valeur de la position", value: `${fmtMoney(value)} ${activeCurrency}` },
        rows,
        footnote: `Document généré par ${pdfBrand.appName} à partir des données conservées sur cet appareil.`,
      },
      `position-${fileSlug(position.ticker || position.name)}.pdf`,
    );
  }

  function shareTontine(tontine: Tontine) {
    const currentMonth = tontineCurrentMonth(tontine.startDate, tontine.duration);
    const months = tontineMonths(tontine.startDate, tontine.duration);
    const target = tontine.monthly * tontine.duration;
    const paidTotal = tontine.amounts.reduce((sum, amount) => sum + amount, 0);
    const progress = target > 0 ? Math.min(100, Math.round((paidTotal / target) * 100)) : 0;
    shareEntry(
      {
        title: "Fiche de tontine",
        subtitle: `${tontine.name} · ${tontine.duration} mois`,
        amount: { label: "Total versé", value: `${fmtMoney(paidTotal)} ${activeCurrency}` },
        rows: [
          { label: "Nom", value: tontine.name },
          { label: "Cotisation", value: `${fmtMoney(tontine.monthly)} ${activeCurrency} / mois` },
          { label: "Durée", value: `${tontine.duration} mois` },
          { label: "Début", value: fmtDate(tontine.startDate) },
          { label: "Fin", value: tontineEndLabel(tontine.startDate, tontine.duration) },
          { label: "Mois en cours", value: currentMonth > 0 ? `${currentMonth} / ${tontine.duration}` : "À venir" },
          { label: "Reste à verser", value: `${fmtMoney(Math.max(0, target - paidTotal))} ${activeCurrency}` },
          { label: "Progression", value: `${progress} %` },
        ],
        table: {
          title: "Détail des mois",
          columns: ["Mois", "Montant", "État"],
          rows: months.map((month, index) => {
            const amount = tontine.amounts[index] ?? 0;
            const state = amount > 0 ? "Versé" : index + 1 === currentMonth ? "En cours" : "À venir";
            return [month.full, `${fmtMoney(amount)} ${activeCurrency}`, state];
          }),
        },
        footnote: `Document généré par ${pdfBrand.appName} à partir des données conservées sur cet appareil.`,
      },
      `tontine-${fileSlug(tontine.name)}.pdf`,
    );
  }

  function openProfile() {
    if (!profile) return;
    setProfName(profile.name);
    setProfAppName(profile.appName);
    setProfTagline(profile.tagline);
    setProfCurrency(profile.currency);
    setShowProfileModal(true);
  }

  function openAbout() {
    setShowProfileModal(false);
    setShowAboutModal(true);
  }

  function saveProfileForm(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    const next: Profile = {
      ...profile,
      name: profName.trim() || profile.name,
      appName: (profAppName.trim() || profile.appName).slice(0, 32),
      currency: profCurrency,
      tagline: profTagline.trim() || DEFAULT_TAGLINE,
    };
    saveProfile(next);
    setProfile(next);
    setShowProfileModal(false);
  }

  const todayLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const deltaLabel = (value: number | null, suffix: string) =>
    value === null ? <small>pas de mois précédent</small> : <><small>{value >= 0 ? "+" : "−"} {Math.abs(value).toFixed(1).replace(".", ",")} % {suffix}</small></>;

  if (!profile) {
    return (
      <Onboarding
        onDone={(next) => {
          saveProfile(next);
          setProfile(next);
          setLocked(false);
        }}
      />
    );
  }

  const mark = appMarkOf(profile.appName);
  if (locked === null) return <BootScreen mark={mark} />;
  if (locked) return <LockScreen onUnlocked={() => setLocked(false)} appName={profile.appName} mark={mark} />;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <div className={styles.logoMark}>{mark}</div>
          <div>
            <b>{profile.appName.toUpperCase()}</b>
            <span>FINANCE &amp; CAPITAL</span>
          </div>
        </div>
        <div className={styles.navCaption}>ESPACE FINANCIER</div>
        <nav className={styles.nav}>
          <a className={view === "dashboard" ? styles.active : ""} onClick={() => setView("dashboard")} aria-current={view === "dashboard" ? "page" : undefined}><LayoutDashboard size={17} /> Vue générale</a>
          <a><Wallet size={17} /> Trésorerie</a>
          <a><ArrowUpRight size={17} /> Revenus</a>
          <a><ArrowDownLeft size={17} /> Dépenses</a>
          <a className={view === "portfolio" ? styles.active : ""} onClick={() => setView("portfolio")} aria-current={view === "portfolio" ? "page" : undefined}>
            <TrendingUp size={17} /> Portefeuille
            {positions.length > 0 && <span className={styles.navCount}>{positions.length}</span>}
          </a>
          <a className={view === "tontines" ? styles.active : ""} onClick={() => setView("tontines")} aria-current={view === "tontines" ? "page" : undefined}>
            <HandCoins size={17} /> Tontines
            {tontines.length > 0 && <span className={styles.navCount}>{tontines.length}</span>}
          </a>
          <a><Target size={17} /> Budgets &amp; objectifs</a>
          <a className={view === "notes" ? styles.active : ""} onClick={() => setView("notes")} aria-current={view === "notes" ? "page" : undefined}>
            <NotebookPen size={17} /> Carnet de notes
            {notes.length > 0 && <span className={styles.navCount}>{notes.length}</span>}
          </a>
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.quote}>
            <span>VOTRE DEVISE</span>
            <p>{profile.tagline}</p>
            <div>— {profile.name}</div>
          </div>
          <button type="button" className={styles.user} onClick={openProfile} title="Modifier mon profil">
            <div className={styles.userAvatar}>{initialsOf(profile.name)}</div>
            <div>
              <b>{profile.name}</b>
              <span>Mon espace</span>
            </div>
            <Ellipsis size={18} />
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topBrand}>
            <div className={styles.logoMark}>{mark}</div>
            <div>
              <b>{profile.appName.toUpperCase()}</b>
              <span>FINANCE</span>
            </div>
          </div>
          <div className={styles.crumb}>
            {profile.appName} <span>/</span> <b>{view === "notes" ? "Carnet de notes" : view === "portfolio" ? "Portefeuille" : view === "tontines" ? "Tontines" : "Vue générale"}</b>
          </div>
          <div className={styles.topRight}>
            <button
              className={styles.themeToggle}
              onClick={() => setView(view === "tontines" ? "dashboard" : "tontines")}
              aria-label={view === "tontines" ? "Retour à la vue générale" : "Ouvrir les tontines"}
              title={view === "tontines" ? "Vue générale" : "Tontines"}
            >
              {view === "tontines" ? <LayoutDashboard size={18} /> : <HandCoins size={18} />}
            </button>
            <button
              className={styles.themeToggle}
              onClick={() => setView(view === "portfolio" ? "dashboard" : "portfolio")}
              aria-label={view === "portfolio" ? "Retour à la vue générale" : "Ouvrir le portefeuille"}
              title={view === "portfolio" ? "Vue générale" : "Portefeuille"}
            >
              {view === "portfolio" ? <LayoutDashboard size={18} /> : <TrendingUp size={18} />}
            </button>
            <button
              className={styles.themeToggle}
              onClick={() => setView(view === "notes" ? "dashboard" : "notes")}
              aria-label={view === "notes" ? "Retour à la vue générale" : "Ouvrir le carnet de notes"}
              title={view === "notes" ? "Vue générale" : "Carnet de notes"}
            >
              {view === "notes" ? <LayoutDashboard size={18} /> : <NotebookPen size={18} />}
            </button>
            <button
              className={styles.themeToggle}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
              title={theme === "dark" ? "Mode clair" : "Mode sombre"}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className={styles.themeToggle}
              onClick={openProfile}
              aria-label="Mon profil"
              title="Mon profil"
            >
              <Settings size={18} />
            </button>
            <button className={styles.bell} aria-label="Notifications">
              <Bell size={18} />
            </button>
            <button type="button" className={styles.avatar} onClick={openProfile} aria-label="Modifier mon profil" title="Modifier mon profil">
              {initialsOf(profile.name)}
            </button>
          </div>
        </header>

        <div className={styles.content}>
          {view === "dashboard" ? (
          <>
          <div className={styles.hero}>
          <div className={styles.heading}>
            <div>
              <div className={styles.kicker}>BONJOUR {profile.name.split(/\s+/)[0].toUpperCase()} · {todayLabel.toUpperCase()}</div>
              <h1>Votre capital,<br /><em>en perspective.</em></h1>
              <p>Une vision claire de vos finances, à partir des opérations que vous enregistrez.</p>
            </div>
            <div className={styles.headingButtons}>
              <Button variant="outline" onClick={() => setRange(range === 12 ? 6 : 12)}>
                <ChevronDown size={15} /> {range === 12 ? "12 derniers mois" : "6 derniers mois"}
              </Button>
              <Button onClick={() => setShowModal(true)}>
                <Plus size={16} /> Nouvelle opération
              </Button>
            </div>
          </div>
            <div className={styles.banner}>
              <img
                src={coverBannerNarrow}
                srcSet={`${coverBannerNarrow} 1152w, ${coverBanner} 1400w`}
                sizes="(max-width: 900px) 100vw, 40vw"
                width={1400}
                height={788}
                decoding="async"
                alt={profile.appName}
              />
            </div>
          </div>

          <section className={styles.stats}>
            <article className={styles.balance}>
              <div className={styles.statLabel}>
                TRÉSORERIE DISPONIBLE <span><Wallet size={17} /></span>
              </div>
              <div className={styles.bigNumber}>
                {fmtNum(totals.balance)} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                <small style={{ marginLeft: 0 }}>
                  {transactions.length} opération{transactions.length > 1 ? "s" : ""} enregistrée{transactions.length > 1 ? "s" : ""}
                </small>
              </div>
              <div className={styles.balanceFoot}>
                <span>Solde de vos opérations</span>
                <span>Au {fmtDate(todayISO())}</span>
              </div>
            </article>
            <article className={styles.stat}>
              <div className={styles.statLabel}>
                REVENUS <span><ArrowDownLeft size={17} /></span>
              </div>
              <div className={styles.number}>
                {fmtNum(monthly.income)} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                <ArrowUpRight size={13} /> {monthly.incomeDelta === null ? <small>ce mois-ci</small> : deltaLabel(monthly.incomeDelta, "vs mois dernier")}
              </div>
              <div className={styles.miniLine}><span style={{ width: `${Math.min(100, monthly.income > 0 ? 100 : 0)}%` }} /></div>
            </article>
            <article className={styles.stat}>
              <div className={styles.statLabel}>
                DÉPENSES <span><ArrowUpRight size={17} /></span>
              </div>
              <div className={styles.number}>
                {fmtNum(monthly.expenses)} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                {monthly.expensesDelta === null ? <small>ce mois-ci</small> : <>{monthly.expensesDelta >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownLeft size={13} />} {deltaLabel(monthly.expensesDelta, "vs mois dernier")}</>}
              </div>
              <div className={styles.miniLine}>
                <span style={{ width: `${monthly.income > 0 ? Math.min(100, Math.round((monthly.expenses / monthly.income) * 100)) : 0}%` }} />
              </div>
            </article>
            <article className={styles.stat}>
              <div className={styles.statLabel}>
                RÉSULTAT NET <span><TrendingUp size={17} /></span>
              </div>
              <div className={styles.number}>
                {fmtNum(monthly.net)} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                <small>{monthly.income > 0 ? `marge ${Math.round((monthly.net / monthly.income) * 100)} %` : `sur ${monthly.label}`}</small>
              </div>
              <div className={styles.miniLine}>
                <span style={{ width: `${monthly.income > 0 ? Math.max(0, Math.min(100, Math.round((monthly.net / monthly.income) * 100))) : 0}%` }} />
              </div>
            </article>
          </section>

          <section className={styles.grid}>
            <article className={styles.panel}>
              <div className={styles.panelHead}>
                <div>
                  <div className={styles.kicker}>ANALYSE DE PERFORMANCE</div>
                  <h2>Flux financiers</h2>
                  <p>Revenus et dépenses sur {range} mois</p>
                </div>
                <button className={styles.more} aria-label="Options"><Ellipsis size={20} /></button>
              </div>
              <div className={styles.chartLegend}>
                <strong>{fmtNum(chartIncome)} {activeSymbol}</strong>
                <Badge variant="success">Revenus</Badge>
                <span>cumulés sur la période</span>
              </div>
              <div className={styles.chart}>
                <FlowChart data={chartData} max={chartScale.max} ticks={chartScale.ticks} formatValue={fmtNum} symbol={activeSymbol} />
              </div>
              <div className={styles.chartFoot}>
                <span><i /> Revenus</span>
                <span>{transactions.length === 0 ? "Aucune donnée pour l'instant" : `${transactions.length} opération${transactions.length > 1 ? "s" : ""} au total`}</span>
              </div>
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHead}>
                <div>
                  <div className={styles.kicker}>ALLOCATION</div>
                  <h2>Répartition des dépenses</h2>
                  <p>Par catégorie</p>
                </div>
                <button className={styles.more} aria-label="Options"><Ellipsis size={20} /></button>
              </div>
              <div className={styles.budgetTotal}>
                <span>Dépenses enregistrées</span>
                <b>{fmtNum(totals.expenses)} {activeSymbol}</b>
              </div>
              {breakdown.length === 0 ? (
                <div className={styles.empty}>Aucune dépense enregistrée pour l'instant.</div>
              ) : (
                breakdown.slice(0, 6).map((item) => (
                  <div className={styles.budget} key={item.label}>
                    <div>
                      <span>{item.label}</span>
                      <b>{fmtNum(item.value)} {activeSymbol}</b>
                    </div>
                    <div className={styles.track}><i style={{ width: `${item.pct}%` }} /></div>
                    <small>{item.pct}% des dépenses</small>
                  </div>
                ))
              )}
              <div className={styles.budgetLink}>
                <Target size={15} /> Opérations enregistrées <b>{transactions.length}</b>
              </div>
            </article>
          </section>

          <section className={styles.panel + " " + styles.transactions}>
            <div className={styles.transactionHead}>
              <div>
                <div className={styles.kicker}>ACTIVITÉ RÉCENTE</div>
                <h2>Dernières opérations</h2>
                <p>Gardez le contrôle sur chaque mouvement.</p>
              </div>
              <div className={styles.tools}>
                <div className={styles.search}>
                  <Search size={15} />
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher..." aria-label="Rechercher une opération" />
                </div>
                <Button variant="outline" onClick={() => setShowModal(true)}>
                  <Plus size={15} /> Ajouter
                </Button>
              </div>
            </div>
            <div className={styles.tabs}>
              {["Toutes", "Revenus", "Dépenses"].map((value) => (
                <button key={value} className={tab === value ? styles.tabActive : ""} onClick={() => setTab(value)}>{value}</button>
              ))}
            </div>
            <div className={styles.tableWrap}>
              {rows.length === 0 ? (
                <div className={styles.empty}>
                  <b>{transactions.length === 0 ? "Aucune opération enregistrée" : "Aucun résultat"}</b>
                  <p>{transactions.length === 0 ? "Ajoutez votre première opération pour voir vos chiffres se remplir automatiquement." : "Essayez un autre mot-clé ou un autre filtre."}</p>
                  {transactions.length === 0 && <Button onClick={() => setShowModal(true)}><Plus size={15} /> Ajouter une opération</Button>}
                </div>
              ) : (
                <table className={styles.transactionTable}>
                  <thead>
                    <tr>
                      <th>OPÉRATION</th>
                      <th>DATE</th>
                      <th>CATÉGORIE</th>
                      <th className={styles.cAmount}>MONTANT</th>
                      <th aria-hidden="true"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t) => (
                      <tr key={t.id}>
                        <td className={styles.cName}>
                          <div className={styles.transactionName}>
                            <span className={t.kind === "in" ? styles.inIcon : styles.outIcon}>
                              {t.kind === "in" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                            </span>
                            <div>
                              <b>{t.name}</b>
                              {t.detail ? <small>{t.detail}</small> : null}
                            </div>
                          </div>
                        </td>
                        <td className={styles.cDate}>{fmtDate(t.date)}</td>
                        <td className={styles.cTag}><Badge variant="secondary">{t.tag}</Badge></td>
                        <td className={`${styles.cAmount} ${t.kind === "in" ? styles.inAmount : styles.outAmount}`}>
                          {t.kind === "in" ? "+" : "−"} {fmtNum(t.amount)} {activeSymbol}
                        </td>
                        <td className={styles.cActions}>
                          <button className={styles.delete} onClick={() => shareTransaction(t)} aria-label={`Partager ${t.name} en PDF`} title="Partager en PDF">
                            <Share2 size={15} />
                          </button>
                          <button className={styles.delete} onClick={() => removeTransaction(t)} aria-label={`Supprimer ${t.name}`} title="Supprimer">
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className={styles.tableFoot}>
              <span>{rows.length} opération{rows.length > 1 ? "s" : ""} affichée{rows.length > 1 ? "s" : ""}</span>
              <span className={styles.storageNote}>Enregistré sur cet appareil</span>
            </div>
          </section>
          </>
          ) : view === "notes" ? (
          <>
          <div className={styles.heading}>
            <div>
              <div className={styles.kicker}>CARNET DE NOTES · {todayLabel.toUpperCase()}</div>
              <h1>Vos idées,<br /><em>consignées.</em></h1>
              <p>Notes libres, datées et épinglées — conservées sur cet appareil.</p>
            </div>
            <div className={styles.headingButtons}>
              <Button onClick={() => setShowNoteModal(true)}>
                <Plus size={16} /> Nouvelle note
              </Button>
            </div>
          </div>

          <section className={styles.panel}>
            <div className={styles.transactionHead}>
              <div>
                <div className={styles.kicker}>MÉMO FINANCIER</div>
                <h2>Mes notes</h2>
                <p>{notes.length} note{notes.length > 1 ? "s" : ""} · {pinnedCount} épinglée{pinnedCount > 1 ? "s" : ""}</p>
              </div>
              <div className={styles.tools}>
                <div className={styles.search}>
                  <Search size={15} />
                  <Input value={noteSearch} onChange={(event) => setNoteSearch(event.target.value)} placeholder="Rechercher..." aria-label="Rechercher une note" />
                </div>
                <Button variant="outline" onClick={() => setShowNoteModal(true)}>
                  <Plus size={15} /> Ajouter
                </Button>
              </div>
            </div>
            <div className={styles.tabs}>
              {["Toutes", "Épinglées", "Ce mois-ci"].map((value) => (
                <button key={value} className={noteFilter === value ? styles.tabActive : ""} onClick={() => setNoteFilter(value)}>{value}</button>
              ))}
            </div>
            {noteRows.length === 0 ? (
              <div className={styles.empty}>
                <b>{notes.length === 0 ? "Aucune note pour l'instant" : "Aucun résultat"}</b>
                <p>{notes.length === 0 ? "Consignez une idée, un rappel ou une décision : elle reste sur votre téléphone." : "Essayez un autre mot-clé ou un autre filtre."}</p>
                {notes.length === 0 && <Button onClick={() => setShowNoteModal(true)}><Plus size={15} /> Écrire une note</Button>}
              </div>
            ) : (
              <div className={styles.notesGrid}>
                {noteRows.map((note) => (
                  <article key={note.id} className={`${styles.noteCard} ${note.pinned ? styles.notePinned : ""}`}>
                    <div className={styles.noteTop}>
                      <span className={styles.noteDate}>{note.pinned ? "ÉPINGLÉE · " : ""}{fmtDate(note.date).toUpperCase()}</span>
                      <div className={styles.noteActions}>
                        <button className={styles.noteIcon} onClick={() => shareNote(note)} aria-label={`Partager ${note.title} en PDF`} title="Partager en PDF">
                          <Share2 size={14} />
                        </button>
                        <button
                          className={`${styles.noteIcon} ${note.pinned ? styles.noteIconActive : ""}`}
                          onClick={() => togglePin(note)}
                          aria-label={note.pinned ? `Désépingler ${note.title}` : `Épingler ${note.title}`}
                          title={note.pinned ? "Désépingler" : "Épingler"}
                        >
                          <Pin size={14} />
                        </button>
                        <button className={styles.noteIcon} onClick={() => removeNote(note)} aria-label={`Supprimer ${note.title}`} title="Supprimer">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <b>{note.title}</b>
                    {note.body ? <p className={styles.noteBody}>{note.body}</p> : null}
                  </article>
                ))}
              </div>
            )}
            <div className={styles.tableFoot}>
              <span>{noteRows.length} note{noteRows.length > 1 ? "s" : ""} affichée{noteRows.length > 1 ? "s" : ""}</span>
              <span className={styles.storageNote}>Enregistré sur cet appareil</span>
            </div>
          </section>
          </>
          ) : view === "portfolio" ? (
          <>
          <div className={styles.heading}>
            <div>
              <div className={styles.kicker}>PORTEFEUILLE · {todayLabel.toUpperCase()}</div>
              <h1>Vos participations,<br /><em>valorisées.</em></h1>
              <p>Cours saisis à la main : aucun cours téléchargé, aucune connexion à un courtier.</p>
            </div>
            <div className={styles.headingButtons}>
              <Button onClick={() => openPosition()}>
                <Plus size={16} /> Nouvelle position
              </Button>
            </div>
          </div>

          <section className={styles.stats3}>
            <article className={styles.balance}>
              <div className={styles.statLabel}>
                VALEUR DU PORTEFEUILLE <span><TrendingUp size={17} /></span>
              </div>
              <div className={styles.bigNumber}>
                {fmtNum(portfolio.value)} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                <small style={{ marginLeft: 0 }}>
                  {positions.length} position{positions.length > 1 ? "s" : ""} suivie{positions.length > 1 ? "s" : ""}
                </small>
              </div>
              <div className={styles.balanceFoot}>
                <span>D'après les cours saisis</span>
                <span>Au {fmtDate(todayISO())}</span>
              </div>
            </article>
            <article className={styles.stat}>
              <div className={styles.statLabel}>
                COÛT INVESTI <span><Wallet size={17} /></span>
              </div>
              <div className={styles.number}>
                {fmtNum(portfolio.cost)} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                <small style={{ marginLeft: 0 }}>prix d'achat × quantité</small>
              </div>
            </article>
            <article className={styles.stat}>
              <div className={styles.statLabel}>
                PLUS-VALUE LATENTE <span><ArrowUpRight size={17} /></span>
              </div>
              <div className={`${styles.number} ${portfolio.gain >= 0 ? styles.inAmount : styles.outAmount}`}>
                {portfolio.gain >= 0 ? "+" : "−"} {fmtNum(Math.abs(portfolio.gain))} <small>{activeSymbol}</small>
              </div>
              <div className={styles.statChange}>
                {portfolio.gainPct === null ? (
                  <small style={{ marginLeft: 0 }}>aucune position</small>
                ) : (
                  <small style={{ marginLeft: 0 }}>
                    {portfolio.gainPct >= 0 ? "+" : "−"} {Math.abs(portfolio.gainPct).toFixed(1).replace(".", ",")} % sur le coût
                  </small>
                )}
              </div>
              <div className={styles.miniLine}>
                <span style={{ width: `${portfolio.gainPct === null ? 0 : Math.max(0, Math.min(100, Math.abs(portfolio.gainPct)))}%` }} />
              </div>
            </article>
          </section>

          <section className={styles.panel}>
            <div className={styles.transactionHead}>
              <div>
                <div className={styles.kicker}>ACTIONS DÉTENUES</div>
                <h2>Mes positions</h2>
                <p>Quantité, prix d'achat et cours actuel — modifiables à tout moment.</p>
              </div>
              <div className={styles.tools}>
                <Button variant="outline" onClick={() => openPosition()}>
                  <Plus size={15} /> Ajouter
                </Button>
              </div>
            </div>
            {portfolio.rows.length === 0 ? (
              <div className={styles.empty}>
                <b>Aucune position suivie</b>
                <p>Ajoutez votre première position, puis mettez le cours à jour quand vous le souhaitez.</p>
                <Button onClick={() => openPosition()}><Plus size={15} /> Ajouter une position</Button>
              </div>
            ) : (
              <div className={styles.positions}>
                {portfolio.rows.map((position) => {
                  const currency = position.currency ?? activeCurrency;
                  const value = toMain(position.price * position.quantity, currency, position.fx);
                  const cost = toMain(position.buyPrice * position.quantity, currency, position.fx);
                  const gain = value - cost;
                  const gainPct = cost > 0 ? (gain / cost) * 100 : null;
                  return (
                    <article key={position.id} className={styles.positionCard}>
                      <div className={styles.positionTop}>
                        <div className={styles.positionId}>
                          <span className={styles.ticker}>{position.ticker || "—"}</span>
                          <div>
                            <b>{position.name}</b>
                            <small>
                              {position.broker ? `${position.broker} · ` : ""}
                              {fmtNum(position.quantity)} action{position.quantity > 1 ? "s" : ""} · achat du {fmtDate(position.buyDate)}
                            </small>
                          </div>
                        </div>
                        <div className={styles.positionActions}>
                          <button
                            className={styles.noteIcon}
                            onClick={() => sharePosition(position)}
                            aria-label={`Partager ${position.name} en PDF`}
                            title="Partager en PDF"
                          >
                            <Share2 size={14} />
                          </button>
                          <button
                            className={styles.noteIcon}
                            onClick={() => openPosition(position)}
                            aria-label={`Modifier ${position.name}`}
                            title="Modifier / mettre à jour le cours"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            className={styles.noteIcon}
                            onClick={() => removePosition(position)}
                            aria-label={`Supprimer ${position.name}`}
                            title="Supprimer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className={styles.positionFigures}>
                        <div><span>COURS ACTUEL</span><b>{fmtNum(position.price)} {symbolOf(currency)}</b></div>
                        <div><span>VALEUR</span><b>{fmtNum(value)} {activeSymbol}</b></div>
                        <div>
                          <span>PLUS-VALUE</span>
                          <b className={gain >= 0 ? styles.inAmount : styles.outAmount}>
                            {gain >= 0 ? "+" : "−"} {fmtNum(Math.abs(gain))} {activeSymbol}
                            {gainPct !== null ? ` (${gainPct >= 0 ? "+" : "−"}${Math.abs(gainPct).toFixed(1).replace(".", ",")} %)` : ""}
                          </b>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            <div className={styles.tableFoot}>
              <span>{portfolio.rows.length} position{portfolio.rows.length > 1 ? "s" : ""} · cours au {fmtDate(todayISO())}</span>
              <span className={styles.storageNote}>Enregistré sur cet appareil</span>
            </div>
          </section>
          </>
          ) : (
          <>
          <div className={styles.heading}>
            <div>
              <div className={styles.kicker}>TONTINES · {todayLabel.toUpperCase()}</div>
              <h1>Vos tontines,<br /><em>mois après mois.</em></h1>
              <p>Créez, suivez et ajustez vos tontines — cotisation, durée, versements et progression, tout reste sur cet appareil.</p>
            </div>
            <div className={styles.headingButtons}>
              <Button variant="outline" onClick={fillElapsedMonths} disabled={tontineCards.length === 0}>
                <Sparkles size={15} /> Remplir les mois écoulés
              </Button>
              <Button onClick={() => openTontine()}>
                <Plus size={16} /> Nouvelle tontine
              </Button>
            </div>
          </div>

          {tontineCards.length > 0 ? (
          <section className={styles.tontineStats}>
            <article className={styles.tontineStat} style={{ "--tone-a": "#FFD166", "--tone-b": "#EF476F" } as CSSProperties}>
              <div className={styles.statLabel}>
                TOTAL VERSÉ <span><HandCoins size={17} /></span>
              </div>
              <div className={styles.tontineStatNumber}>{fmtMoney(tontineSummary.paid)} <small>{activeSymbol}</small></div>
              <div className={styles.tontineStatHint}>sur {fmtMoney(tontineSummary.target)} {activeSymbol} engagés</div>
            </article>
            <article className={styles.tontineStat} style={{ "--tone-a": "#06D6A0", "--tone-b": "#118AB2" } as CSSProperties}>
              <div className={styles.statLabel}>
                RESTE À VERSER <span><CalendarDays size={17} /></span>
              </div>
              <div className={styles.tontineStatNumber}>{fmtMoney(tontineSummary.remaining)} <small>{activeSymbol}</small></div>
              <div className={styles.tontineStatHint}>{tontineSummary.totalMonths - tontineSummary.paidMonths} mois encore à compléter</div>
            </article>
            <article className={styles.tontineStat} style={{ "--tone-a": "#C7A45B", "--tone-b": "#24583E" } as CSSProperties}>
              <div className={styles.statLabel}>
                PROGRESSION <span><TrendingUp size={17} /></span>
              </div>
              <div className={styles.tontineStatNumber}>{tontineSummary.progress} <small>%</small></div>
              <div className={styles.tontineStatHint}>{tontineSummary.paidMonths} mois versés sur {tontineSummary.totalMonths}</div>
              <div className={styles.miniLine}><span style={{ width: `${tontineSummary.progress}%` }} /></div>
            </article>
          </section>
          ) : null}

          {tontineCards.length === 0 ? (
          <section className={styles.panel}>
            <div className={styles.empty}>
              <b>Aucune tontine pour l'instant</b>
              <p>Créez votre première tontine : nom, cotisation mensuelle, durée, date de début et couleur. Les mois écoulés pourront être préremplis.</p>
              <Button onClick={() => openTontine()}><Plus size={15} /> Créer une tontine</Button>
            </div>
          </section>
          ) : (
          <section className={styles.tontineGrid}>
            {tontineCards.map((card) => {
              const tone = toneOf(card.tone);
              return (
                <article
                  key={card.id}
                  className={styles.tontineCard}
                  style={{ "--tone-from": tone.from, "--tone-to": tone.to } as CSSProperties}
                >
                  <div className={styles.tontineTop}>
                    <div className={styles.tontineId}>
                      <span className={styles.tontineMonogram}>{card.name.slice(0, 1)}</span>
                      <div>
                        <b>{card.name}</b>
                        <small>{card.duration} mois · {fmtMoney(card.monthly)} {activeSymbol} / mois</small>
                      </div>
                    </div>
                    <div className={styles.tontineCardActions}>
                      <span className={styles.tontineBadge}>
                        {card.currentMonth === 0 ? "À venir" : `Mois ${card.currentMonth} / ${card.duration}`}
                      </span>
                      <button className={styles.noteIcon} onClick={() => shareTontine(card)} aria-label={`Partager ${card.name} en PDF`} title="Partager en PDF">
                        <Share2 size={14} />
                      </button>
                      <button className={styles.noteIcon} onClick={() => openTontine(card)} aria-label={`Modifier ${card.name}`} title="Modifier la tontine">
                        <Pencil size={14} />
                      </button>
                      <button className={styles.noteIcon} onClick={() => removeTontine(card)} aria-label={`Supprimer ${card.name}`} title="Supprimer la tontine">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className={styles.tontineDates}>
                    <CalendarDays size={13} />
                    <span>{card.startLabel} → {card.endLabel}</span>
                    <b>{card.paidCount} mois versés</b>
                  </div>
                  <div className={styles.tontineChart}>
                    <TontineChart
                      data={card.points}
                      target={card.monthly}
                      from={tone.from}
                      to={tone.to}
                      formatValue={fmtMoney}
                      symbol={activeSymbol}
                      title={`Versements mensuels de la tontine ${card.name}`}
                    />
                  </div>
                  <div className={styles.tontineLegend}>
                    <span><i className={styles.legendPaid} /> Versé</span>
                    <span><i className={styles.legendNext} /> À venir</span>
                    <span><i className={styles.legendCurrent} /> Mois en cours</span>
                  </div>
                  <div className={styles.tontineFigures}>
                    <div><span>VERSÉ</span><b>{fmtMoney(card.paidTotal)} <small>{activeSymbol}</small></b></div>
                    <div><span>RESTE</span><b>{fmtMoney(card.remaining)} <small>{activeSymbol}</small></b></div>
                    <div><span>PROGRESSION</span><b>{card.progress} <small>%</small></b></div>
                  </div>
                  <div className={styles.tontineProgress}><i style={{ width: `${card.progress}%` }} /></div>
                  <div className={styles.monthsHead}>
                    <span>DÉTAIL DES MOIS</span>
                    <small>Cliquez sur un montant pour le corriger</small>
                  </div>
                  <div className={styles.monthGrid}>
                    {card.months.map((month, index) => {
                      const amount = card.amounts[index] ?? 0;
                      const paid = amount > 0;
                      const current = index + 1 === card.currentMonth;
                      return (
                        <div
                          key={month.full}
                          className={`${styles.monthCell} ${current ? styles.monthCellCurrent : ""} ${paid ? styles.monthCellPaid : ""}`}
                        >
                          <div className={styles.monthCellHead}>
                            <b>{month.label} <small>{month.year}</small></b>
                            {paid ? <Check size={12} /> : null}
                          </div>
                          <div className={styles.monthCellInput}>
                            <AmountInput
                              value={amount}
                              onChange={(value) => updateTontineAmount(card.id, index, value)}
                              ariaLabel={`Montant de ${month.full} pour ${card.name}`}
                            />
                            <span>{activeSymbol}</span>
                          </div>
                          <small className={styles.monthCellState}>{current ? "En cours" : paid ? "Versé" : "À venir"}</small>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </section>
          )}

          <div className={styles.tontineNote}>
            <Sparkles size={14} /> Chaque tontine garde sa cotisation et sa durée · tout reste enregistré sur cet appareil.
          </div>
          </>
          )}

          <footer className={styles.footer}>
            <span>{profile.appName} © {new Date().getFullYear()} · {profile.tagline}</span>
            <span>Vos opérations restent sur votre téléphone</span>
          </footer>
        </div>
      </main>

      {showModal && (
        <div className={styles.overlay} onClick={() => setShowModal(false)}>
          <form className={styles.modal} onSubmit={addTransaction} onClick={(event) => event.stopPropagation()}>
            <div className={styles.modalTop}>
              <div>
                <div className={styles.kicker}>GESTION FINANCIÈRE</div>
                <h2>Nouvelle opération</h2>
              </div>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Fermer">×</button>
            </div>
            <label>
              Libellé
              <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex. Prestation client" required />
            </label>
            <label>
              Montant ({activeSymbol})
              <Input value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Ex. 1250" inputMode="decimal" required />
            </label>
            <label>
              Type
              <select value={kind} onChange={(event) => setKind(event.target.value)}>
                <option>Revenu</option>
                <option>Dépense</option>
              </select>
            </label>
            <label>
              Catégorie
              <Input value={tag} onChange={(event) => setTag(event.target.value)} placeholder={kind === "Revenu" ? "Ex. Conseil" : "Ex. Outils"} />
            </label>
            <label>
              Date
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <label>
              Détail (optionnel)
              <Input value={detail} onChange={(event) => setDetail(event.target.value)} placeholder="Ex. Client · Atelier Mistral" />
            </label>
            <div className={styles.modalActions}>
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Annuler</Button>
              <Button type="submit">Enregistrer l'opération</Button>
            </div>
          </form>
        </div>
      )}

      {showNoteModal && (
        <div className={styles.overlay} onClick={() => setShowNoteModal(false)}>
          <form className={styles.modal} onSubmit={addNote} onClick={(event) => event.stopPropagation()}>
            <div className={styles.modalTop}>
              <div>
                <div className={styles.kicker}>CARNET DE NOTES</div>
                <h2>Nouvelle note</h2>
              </div>
              <button type="button" onClick={() => setShowNoteModal(false)} aria-label="Fermer">×</button>
            </div>
            <label>
              Titre
              <Input value={noteTitle} onChange={(event) => setNoteTitle(event.target.value)} placeholder="Ex. Rappel facture Atelier" required />
            </label>
            <label>
              Note
              <textarea
                className={styles.noteTextarea}
                value={noteBody}
                onChange={(event) => setNoteBody(event.target.value)}
                placeholder="Idée, rappel, décision…"
                rows={4}
              />
            </label>
            <label>
              Date
              <Input type="date" value={noteDate} onChange={(event) => setNoteDate(event.target.value)} />
            </label>
            <label className={styles.noteCheck}>
              <input type="checkbox" checked={notePinned} onChange={(event) => setNotePinned(event.target.checked)} />
              Épingler en haut du carnet
            </label>
            <div className={styles.modalActions}>
              <Button type="button" variant="outline" onClick={() => setShowNoteModal(false)}>Annuler</Button>
              <Button type="submit">Enregistrer la note</Button>
            </div>
          </form>
        </div>
      )}

      {showPositionModal && (
        <div className={styles.overlay} onClick={closePositionModal}>
          <form className={styles.modal} onSubmit={savePosition} onClick={(event) => event.stopPropagation()}>
            <div className={styles.modalTop}>
              <div>
                <div className={styles.kicker}>PORTEFEUILLE</div>
                <h2>{editingPosition ? "Modifier la position" : "Nouvelle position"}</h2>
              </div>
              <button type="button" onClick={closePositionModal} aria-label="Fermer">×</button>
            </div>
            <label>
              Nom
              <Input value={posName} onChange={(event) => setPosName(event.target.value)} placeholder="Ex. Nvidia" required />
            </label>
            <label>
              Symbole
              <Input value={posTicker} onChange={(event) => setPosTicker(event.target.value)} placeholder="Ex. NVDA" maxLength={8} />
            </label>
            <label>
              Compte de courtage (optionnel)
              <Input value={posBroker} onChange={(event) => setPosBroker(event.target.value)} placeholder="Ex. Trade Republic" maxLength={32} />
            </label>
            <label>
              Quantité
              <Input value={posQty} onChange={(event) => setPosQty(event.target.value)} placeholder="Ex. 12" inputMode="decimal" required />
            </label>
            <label>
              Devise
              <select value={posCurrency} onChange={(event) => setPosCurrency(event.target.value)}>
                {currencyList().map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name} ({item.code} · {item.symbol})
                  </option>
                ))}
              </select>
            </label>
            {posCurrency !== activeCurrency ? (
              <label>
                Taux de conversion — 1 {posCurrency} vaut…
                <Input
                  value={posFx}
                  onChange={(event) => setPosFx(event.target.value)}
                  placeholder={`Ex. 0,92 ${activeCurrency}`}
                  inputMode="decimal"
                  aria-label={`Taux de conversion de ${posCurrency} vers ${activeCurrency}`}
                />
              </label>
            ) : null}
            <label>
              Prix d'achat ({symbolOf(posCurrency)})
              <Input value={posBuy} onChange={(event) => setPosBuy(event.target.value)} placeholder="Ex. 186,40" inputMode="decimal" required />
            </label>
            <label>
              Cours actuel ({symbolOf(posCurrency)})
              <Input value={posPrice} onChange={(event) => setPosPrice(event.target.value)} placeholder="Ex. 196,20" inputMode="decimal" />
            </label>
            <label>
              Date d'achat
              <Input type="date" value={posDate} onChange={(event) => setPosDate(event.target.value)} />
            </label>
            <div className={styles.modalActions}>
              <Button type="button" variant="outline" onClick={closePositionModal}>Annuler</Button>
              <Button type="submit">{editingPosition ? "Enregistrer" : "Ajouter la position"}</Button>
            </div>
          </form>
        </div>
      )}

      {showTontineModal && (
        <div className={styles.overlay} onClick={closeTontineModal}>
          <form className={styles.modal} onSubmit={saveTontine} onClick={(event) => event.stopPropagation()}>
            <div className={styles.modalTop}>
              <div>
                <div className={styles.kicker}>TONTINES</div>
                <h2>{editingTontine ? "Modifier la tontine" : "Nouvelle tontine"}</h2>
              </div>
              <button type="button" onClick={closeTontineModal} aria-label="Fermer">×</button>
            </div>
            <label>
              Nom
              <Input value={tontineName} onChange={(event) => setTontineName(event.target.value)} placeholder="Ex. FATOU" maxLength={40} aria-label="Nom de la tontine" required />
            </label>
            <label>
              Cotisation mensuelle ({activeSymbol})
              <Input value={tontineMonthly} onChange={(event) => setTontineMonthly(event.target.value)} placeholder="Ex. 100 000" inputMode="decimal" aria-label={`Cotisation mensuelle en ${activeSymbol}`} required />
            </label>
            <label>
              Durée (mois)
              <Input
                type="number"
                min={1}
                max={TONTINE_MAX_DURATION}
                value={tontineDuration}
                onChange={(event) => setTontineDuration(event.target.value)}
                aria-label="Durée en mois"
                required
              />
            </label>
            <label>
              Date de début
              <Input type="date" value={tontineStart} onChange={(event) => setTontineStart(event.target.value)} aria-label="Date de début de la tontine" />
            </label>
            <label className={styles.noteCheck}>
              <input type="checkbox" checked={tontineFillElapsed} onChange={(event) => setTontineFillElapsed(event.target.checked)} />
              {editingTontine ? "Mettre à jour les mois écoulés avec cette cotisation" : "Préremplir les mois écoulés avec cette cotisation"}
            </label>
            <div className={styles.toneField}>
              <span>Couleur du graphique</span>
              <div className={styles.tonePicker}>
                {TONTINE_PALETTES.map((palette) => (
                  <button
                    key={palette.id}
                    type="button"
                    className={`${styles.toneSwatch} ${tontineTone === palette.id ? styles.toneSwatchActive : ""}`}
                    style={{ background: `linear-gradient(135deg, ${palette.from}, ${palette.to})` }}
                    onClick={() => setTontineTone(palette.id)}
                    aria-label={palette.label}
                    title={palette.label}
                  />
                ))}
              </div>
            </div>
            <div className={styles.modalActions}>
              <Button type="button" variant="outline" onClick={closeTontineModal}>Annuler</Button>
              <Button type="submit">{editingTontine ? "Enregistrer" : "Créer la tontine"}</Button>
            </div>
          </form>
        </div>
      )}

      {showProfileModal && (
        <div className={styles.overlay} onClick={() => setShowProfileModal(false)}>
          <form className={styles.modal} onSubmit={saveProfileForm} onClick={(event) => event.stopPropagation()}>
            <div className={styles.modalTop}>
              <div>
                <div className={styles.kicker}>MON PROFIL</div>
                <h2>Personnaliser l'espace</h2>
              </div>
              <button type="button" onClick={() => setShowProfileModal(false)} aria-label="Fermer">×</button>
            </div>
            <label>
              Votre nom
              <Input value={profName} onChange={(event) => setProfName(event.target.value)} placeholder="Ex. Awa Diop" maxLength={40} required />
            </label>
            <label>
              Nom de l'application
              <Input value={profAppName} onChange={(event) => setProfAppName(event.target.value)} placeholder="Ex. Ma Finance" maxLength={32} required />
            </label>
            <label>
              Votre devise personnelle
              <Input value={profTagline} onChange={(event) => setProfTagline(event.target.value)} placeholder={DEFAULT_TAGLINE} maxLength={64} />
            </label>
            <label>
              Devise principale ({currencyInfo(profCurrency).symbol})
              <select value={profCurrency} onChange={(event) => setProfCurrency(event.target.value)}>
                {currencyList().map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name} ({item.code} · {item.symbol})
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.modalActions}>
              <Button type="button" variant="outline" onClick={openAbout}><Info size={14} /> À propos</Button>
              <span style={{ flex: 1 }} />
              <Button type="button" variant="outline" onClick={() => setShowProfileModal(false)}>Annuler</Button>
              <Button type="submit">Enregistrer</Button>
            </div>
          </form>
        </div>
      )}

      {showAboutModal && (
        <div className={styles.overlay} onClick={() => setShowAboutModal(false)}>
          <div className={styles.modal} role="dialog" aria-label="À propos de l'application" onClick={(event) => event.stopPropagation()}>
            <div className={styles.modalTop}>
              <div>
                <div className={styles.kicker}>À PROPOS</div>
                <h2>{profile.appName}</h2>
              </div>
              <button type="button" onClick={() => setShowAboutModal(false)} aria-label="Fermer">×</button>
            </div>
            <div className={styles.aboutVersion}>
              <b>Version {__APP_VERSION__}</b>
              <span>build {versionCodeOf(__APP_VERSION__)}</span>
            </div>
            <p className={styles.aboutNote}>
              Tableau de bord financier personnel, 100 % local : opérations, portefeuille, tontines et
              notes restent sur cet appareil. Aucun compte, aucun serveur, aucune télémétrie.
            </p>
            <div className={styles.aboutGrid}>
              <div><span>Développeur</span><b>Ousmane Kone (El-hadj10)</b></div>
              <div><span>Licence</span><b>MIT</b></div>
              <div><span>Paquet</span><b>com.elhadj10.finance</b></div>
              <div><span>Données</span><b>Sur cet appareil uniquement</b></div>
              <div><span>Réseau</span><b>Aucun accès (pas de permission INTERNET)</b></div>
              <div><span>Partage PDF</span><b>Cache privé + FileProvider</b></div>
            </div>
            <div className={styles.aboutLinks}>
              <a href="https://github.com/El-hadj10/EL-HADJ10_Finance" target="_blank" rel="noreferrer">
                Code source — github.com/El-hadj10/EL-HADJ10_Finance
              </a>
              <a href="https://github.com/El-hadj10/EL-HADJ10-Finance-Docs" target="_blank" rel="noreferrer">
                Documentation — github.com/El-hadj10/EL-HADJ10-Finance-Docs
              </a>
            </div>
            <p className={styles.aboutNote}>
              © 2026 OUSMANE KONE — logiciel fourni « en l'état », sous licence MIT.
            </p>
            <div className={styles.modalActions}>
              <Button type="button" onClick={() => setShowAboutModal(false)}>Fermer</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
