import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, Ellipsis, LayoutDashboard, Moon, NotebookPen, Pencil, Pin, Plus, Search, Sun, Target, Trash2, TrendingUp, Wallet } from "lucide-react";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { FlowChart } from "../components/FlowChart";
import { BootScreen, LockScreen } from "../components/LockScreen";
import { biometric } from "../lib/biometric";
import styles from "./_index.module.css";
import coverBanner from "../images/cover_finance.webp";
import coverBannerNarrow from "../images/cover_finance-1152.webp";

type Kind = "in" | "out";
type Tx = { id: string; name: string; detail: string; date: string; amount: number; kind: Kind; tag: string };
type Note = { id: string; title: string; body: string; date: string; pinned: boolean };
type Currency = "EUR" | "USD";
type Position = { id: string; ticker: string; broker?: string; currency?: Currency; name: string; quantity: number; buyPrice: number; buyDate: string; price: number };

const STORAGE_KEY = "elhadj10.finance.operations.v1";
const NOTES_KEY = "elhadj10.finance.notes.v1";
const POSITIONS_KEY = "elhadj10.finance.positions.v1";
const FX_KEY = "elhadj10.finance.fx.v1";
const THEME_KEY = "elhadj10.finance.theme";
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

const fmtNum = (n: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n).replace(/\u202f|\u00a0/g, " ");
const fmtDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(d);
};
const todayISO = () => new Date().toISOString().slice(0, 10);
const parseAmount = (raw: string) => Number(raw.replace(/\s/g, "").replace(",", "."));
const symbolOf = (currency: Currency) => (currency === "USD" ? "$" : "€");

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
    (p.currency === undefined || p.currency === "EUR" || p.currency === "USD") &&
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
  const [view, setView] = useState<"dashboard" | "notes" | "portfolio">("dashboard");
  const [notes, setNotes] = useState<Note[]>(() => loadNotes());
  const [noteSearch, setNoteSearch] = useState("");
  const [noteFilter, setNoteFilter] = useState("Toutes");
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteDate, setNoteDate] = useState(todayISO());
  const [notePinned, setNotePinned] = useState(false);
  const [positions, setPositions] = useState<Position[]>(() => loadPositions());
  const [showPositionModal, setShowPositionModal] = useState(false);
  const [editingPosition, setEditingPosition] = useState<string | null>(null);
  const [posTicker, setPosTicker] = useState("");
  const [posBroker, setPosBroker] = useState("");
  const [posCurrency, setPosCurrency] = useState<Currency>("EUR");
  const [fxInput, setFxInput] = useState(() => loadRate());
  const [posName, setPosName] = useState("");
  const [posQty, setPosQty] = useState("");
  const [posBuy, setPosBuy] = useState("");
  const [posPrice, setPosPrice] = useState("");
  const [posDate, setPosDate] = useState(todayISO());
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [locked, setLocked] = useState<boolean | null>(null);
  const protectionAvailable = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!Capacitor.isNativePlatform()) {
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
      localStorage.setItem(FX_KEY, fxInput);
    } catch {
      /* stockage indisponible : le taux reste en mémoire */
    }
  }, [fxInput]);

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

  const usdRate = useMemo(() => {
    const parsed = parseAmount(fxInput);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }, [fxInput]);

  const toEur = (amount: number, currency?: Currency) => (currency === "USD" ? amount * usdRate : amount);

  const portfolio = useMemo(() => {
    const rows = [...positions].sort((a, b) => toEur(b.price * b.quantity, b.currency) - toEur(a.price * a.quantity, a.currency));
    const cost = rows.reduce((sum, p) => sum + toEur(p.buyPrice * p.quantity, p.currency), 0);
    const value = rows.reduce((sum, p) => sum + toEur(p.price * p.quantity, p.currency), 0);
    return { rows, cost, value, gain: value - cost, gainPct: cost > 0 ? ((value - cost) / cost) * 100 : null };
  }, [positions, usdRate]);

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
    setPosCurrency(position?.currency ?? "EUR");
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
    setPosCurrency("EUR");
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
    const entry: Position = {
      id: editingPosition ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ticker: posTicker.trim().toUpperCase(),
      broker: posBroker.trim(),
      currency: posCurrency,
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

  const todayLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const deltaLabel = (value: number | null, suffix: string) =>
    value === null ? <small>pas de mois précédent</small> : <><small>{value >= 0 ? "+" : "−"} {Math.abs(value).toFixed(1).replace(".", ",")} % {suffix}</small></>;

  if (locked === null) return <BootScreen />;
  if (locked) return <LockScreen onUnlocked={() => setLocked(false)} />;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <div className={styles.logoMark}>10</div>
          <div>
            <b>EL-HADJ10</b>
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
          <a><Target size={17} /> Budgets &amp; objectifs</a>
          <a className={view === "notes" ? styles.active : ""} onClick={() => setView("notes")} aria-current={view === "notes" ? "page" : undefined}>
            <NotebookPen size={17} /> Carnet de notes
            {notes.length > 0 && <span className={styles.navCount}>{notes.length}</span>}
          </a>
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.quote}>
            <span>LA SIGNATURE EL-HADJ10</span>
            <p>Foi. Discipline.<br /><i>Excellence.</i></p>
            <div>— La vision financière</div>
          </div>
          <div className={styles.user}>
            <div className={styles.userAvatar}>OK</div>
            <div>
              <b>Ousmane Kone</b>
              <span>Direction</span>
            </div>
            <Ellipsis size={18} />
          </div>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topBrand}>
            <div className={styles.logoMark}>10</div>
            <div>
              <b>EL-HADJ10</b>
              <span>FINANCE</span>
            </div>
          </div>
          <div className={styles.crumb}>
            EL-HADJ10 <span>/</span> <b>{view === "notes" ? "Carnet de notes" : view === "portfolio" ? "Portefeuille" : "Vue générale"}</b>
          </div>
          <div className={styles.topRight}>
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
            <button className={styles.bell} aria-label="Notifications">
              <Bell size={18} />
            </button>
            <div className={styles.avatar}>OK</div>
          </div>
        </header>

        <div className={styles.content}>
          {view === "dashboard" ? (
          <>
          <div className={styles.hero}>
          <div className={styles.heading}>
            <div>
              <div className={styles.kicker}>PILOTAGE FINANCIER · {todayLabel.toUpperCase()}</div>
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
                alt="EL-HADJ10 Finance"
              />
            </div>
          </div>

          <section className={styles.stats}>
            <article className={styles.balance}>
              <div className={styles.statLabel}>
                TRÉSORERIE DISPONIBLE <span><Wallet size={17} /></span>
              </div>
              <div className={styles.bigNumber}>
                {fmtNum(totals.balance)} <small>€</small>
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
                {fmtNum(monthly.income)} <small>€</small>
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
                {fmtNum(monthly.expenses)} <small>€</small>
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
                {fmtNum(monthly.net)} <small>€</small>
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
                <strong>{fmtNum(chartIncome)} €</strong>
                <Badge variant="success">Revenus</Badge>
                <span>cumulés sur la période</span>
              </div>
              <div className={styles.chart}>
                <FlowChart data={chartData} max={chartScale.max} ticks={chartScale.ticks} formatValue={fmtNum} />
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
                <b>{fmtNum(totals.expenses)} €</b>
              </div>
              {breakdown.length === 0 ? (
                <div className={styles.empty}>Aucune dépense enregistrée pour l'instant.</div>
              ) : (
                breakdown.slice(0, 6).map((item) => (
                  <div className={styles.budget} key={item.label}>
                    <div>
                      <span>{item.label}</span>
                      <b>{fmtNum(item.value)} €</b>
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
                          {t.kind === "in" ? "+" : "−"} {fmtNum(t.amount)} €
                        </td>
                        <td className={styles.cActions}>
                          <button className={styles.delete} onClick={() => removeTransaction(t)} aria-label={`Supprimer ${t.name}`}>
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
          ) : (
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
                {fmtNum(portfolio.value)} <small>€</small>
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
                {fmtNum(portfolio.cost)} <small>€</small>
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
                {portfolio.gain >= 0 ? "+" : "−"} {fmtNum(Math.abs(portfolio.gain))} <small>€</small>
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
                <div className={styles.fx}>
                  <span>1 $ =</span>
                  <Input value={fxInput} onChange={(event) => setFxInput(event.target.value)} inputMode="decimal" placeholder="0,92" aria-label="Taux de change dollar vers euro" />
                  <span>€</span>
                </div>
                <Button variant="outline" onClick={() => openPosition()}>
                  <Plus size={15} /> Ajouter
                </Button>
              </div>
            </div>
            {portfolio.rows.length === 0 ? (
              <div className={styles.empty}>
                <b>Aucune position suivie</b>
                <p>Ajoutez Nvidia (NVDA) ou Anthropic (ANT), puis mettez le cours à jour quand vous le souhaitez.</p>
                <Button onClick={() => openPosition()}><Plus size={15} /> Ajouter une position</Button>
              </div>
            ) : (
              <div className={styles.positions}>
                {portfolio.rows.map((position) => {
                  const currency = position.currency ?? "EUR";
                  const value = toEur(position.price * position.quantity, currency);
                  const cost = toEur(position.buyPrice * position.quantity, currency);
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
                        <div><span>VALEUR</span><b>{fmtNum(value)} €</b></div>
                        <div>
                          <span>PLUS-VALUE</span>
                          <b className={gain >= 0 ? styles.inAmount : styles.outAmount}>
                            {gain >= 0 ? "+" : "−"} {fmtNum(Math.abs(gain))} €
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
          )}

          <footer className={styles.footer}>
            <span>EL-HADJ10 © 2026 · Foi · Discipline · Excellence</span>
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
              Montant (€)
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
              <select value={posCurrency} onChange={(event) => setPosCurrency(event.target.value as Currency)}>
                <option value="EUR">Euro (€)</option>
                <option value="USD">Dollar ($)</option>
              </select>
            </label>
            <label>
              Prix d'achat ({symbolOf(posCurrency)})
              <Input value={posBuy} onChange={(event) => setPosBuy(event.target.value)} placeholder={posCurrency === "USD" ? "Ex. 186,40" : "Ex. 178,40"} inputMode="decimal" required />
            </label>
            <label>
              Cours actuel ({symbolOf(posCurrency)})
              <Input value={posPrice} onChange={(event) => setPosPrice(event.target.value)} placeholder={posCurrency === "USD" ? "Ex. 196,20" : "Ex. 188,60"} inputMode="decimal" />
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
    </div>
  );
}
