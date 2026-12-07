import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Search, Sparkles } from "lucide-react";
import { currencyList, formatMoney, POPULAR_CURRENCIES } from "../lib/currency";
import { DEFAULT_TAGLINE, type Profile } from "../lib/profile";
import styles from "./Onboarding.module.css";

type Props = {
  onDone: (profile: Profile) => void;
  initial?: Profile | null;
};

/** Devise proposée par défaut selon la région de l'appareil. */
function suggestedCurrency(): string {
  const language = (typeof navigator !== "undefined" && navigator.language) || "fr-FR";
  const region = language.split("-")[1]?.toUpperCase();
  const byRegion: Record<string, string> = {
    SN: "XOF", ML: "XOF", CI: "XOF", BF: "XOF", BJ: "XOF", TG: "XOF", NE: "XOF", GW: "XOF",
    CM: "XAF", GA: "XAF", CG: "XAF", TD: "XAF", CF: "XAF", GQ: "XAF",
    FR: "EUR", BE: "EUR", DE: "EUR", ES: "EUR", IT: "EUR", PT: "EUR", NL: "EUR", LU: "EUR", IE: "EUR", AT: "EUR",
    US: "USD", GB: "GBP", CA: "CAD", MA: "MAD", DZ: "DZD", TN: "TND", NG: "NGN", GH: "GHS", KE: "KES",
    ZA: "ZAR", EG: "EGP", SA: "SAR", AE: "AED", CH: "CHF", BR: "BRL", IN: "INR", CN: "CNY", JP: "JPY",
  };
  return (region && byRegion[region]) || "EUR";
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function Onboarding({ onDone, initial }: Props) {
  const currencies = useMemo(() => currencyList(), []);
  const [step, setStep] = useState(1);
  const [name, setName] = useState(initial?.name ?? "");
  const [appName, setAppName] = useState(initial?.appName ?? "");
  const [tagline, setTagline] = useState(initial?.tagline ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? suggestedCurrency());
  const [query, setQuery] = useState("");

  const popular = useMemo(
    () => POPULAR_CURRENCIES.map((code) => currencies.find((item) => item.code === code)).filter((item): item is (typeof currencies)[number] => !!item),
    [currencies],
  );

  const filtered = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return currencies;
    return currencies.filter((item) => normalize(`${item.code} ${item.name} ${item.symbol}`).includes(needle));
  }, [currencies, query]);

  function next() {
    if (!name.trim()) return;
    if (!appName.trim()) setAppName(`${name.trim().split(/\s+/)[0]} Finance`);
    setStep(2);
  }

  function finish() {
    const cleanName = name.trim();
    const cleanApp = (appName.trim() || `${cleanName.split(/\s+/)[0]} Finance`).slice(0, 32);
    onDone({
      name: cleanName,
      appName: cleanApp,
      currency,
      tagline: tagline.trim() || DEFAULT_TAGLINE,
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    });
  }

  return (
    <div className={styles.screen}>
      <div className={styles.glowA} aria-hidden="true" />
      <div className={styles.glowB} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.mark}>
            <Sparkles size={21} />
          </div>
          <div>
            <b>FINANCE</b>
            <span>VOTRE ESPACE PRIVÉ</span>
          </div>
        </div>

        <div className={styles.steps} aria-hidden="true">
          <span className={step >= 1 ? styles.stepOn : ""}>1</span>
          <i />
          <span className={step >= 2 ? styles.stepOn : ""}>2</span>
        </div>

        {step === 1 ? (
          <div className={styles.panel}>
            <div className={styles.kicker}>BIENVENUE</div>
            <h1>
              Votre espace,{" "}
              <br />
              <em>vos règles.</em>
            </h1>
            <p className={styles.lead}>
              Deux minutes pour préparer l'application. Ces informations restent sur cet appareil et servent uniquement à personnaliser votre
              interface.
            </p>

            <label className={styles.field}>
              <span>Votre nom</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex. Awa Diop"
                maxLength={40}
                autoFocus
                autoComplete="name"
                onKeyDown={(event) => {
                  if (event.key === "Enter") next();
                }}
              />
            </label>

            <label className={styles.field}>
              <span>Nom de l'application</span>
              <input
                value={appName}
                onChange={(event) => setAppName(event.target.value)}
                placeholder={name.trim() ? `${name.trim().split(/\s+/)[0]} Finance` : "Ma Finance"}
                maxLength={32}
              />
              <small>Affiché en haut de l'écran. Vous pourrez le changer à tout moment.</small>
            </label>

            <label className={styles.field}>
              <span>Votre devise personnelle (facultatif)</span>
              <input
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                placeholder={DEFAULT_TAGLINE}
                maxLength={64}
              />
            </label>

            <div className={styles.actions}>
              <span className={styles.hint}>Tout reste enregistré sur votre téléphone.</span>
              <button className={styles.primary} onClick={next} disabled={!name.trim()}>
                Continuer <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.panel}>
            <div className={styles.kicker}>DEVISE PRINCIPALE</div>
            <h1>
              Votre monnaie,{" "}
              <br />
              <em>où que vous soyez.</em>
            </h1>
            <p className={styles.lead}>
              Toutes les devises du monde sont disponibles — du franc CFA au yen, du réal au dirham. Choisissez celle dans laquelle vous
              tenez vos comptes.
            </p>

            <div className={styles.preview}>
              <span>Aperçu</span>
              <b>{formatMoney(1250000, currency)}</b>
            </div>

            <div className={styles.search}>
              <Search size={15} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher une devise ou un pays…"
                aria-label="Rechercher une devise"
              />
            </div>

            {!query.trim() ? (
              <>
                <div className={styles.legend}>LES PLUS COURANTES</div>
                <div className={styles.chips}>
                  {popular.map((item) => (
                    <button
                      key={item.code}
                      className={currency === item.code ? styles.chipActive : styles.chip}
                      onClick={() => setCurrency(item.code)}
                    >
                      <b>{item.code}</b>
                      <span>{item.symbol}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            <div className={styles.legend}>{query.trim() ? `${filtered.length} RÉSULTAT${filtered.length > 1 ? "S" : ""}` : "TOUTES LES DEVISES"}</div>
            <div className={styles.list} role="listbox" aria-label="Devises disponibles">
              {filtered.length === 0 ? (
                <div className={styles.empty}>Aucune devise ne correspond à cette recherche.</div>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.code}
                    role="option"
                    aria-selected={currency === item.code}
                    className={currency === item.code ? styles.rowActive : styles.row}
                    onClick={() => setCurrency(item.code)}
                  >
                    <span className={styles.rowSymbol}>{item.symbol}</span>
                    <span className={styles.rowName}>
                      <b>{item.name}</b>
                      <small>{item.code}</small>
                    </span>
                    {currency === item.code ? <Check size={16} /> : null}
                  </button>
                ))
              )}
            </div>

            <div className={styles.actions}>
              <button className={styles.secondary} onClick={() => setStep(1)}>
                <ArrowLeft size={16} /> Retour
              </button>
              <button className={styles.primary} onClick={finish} disabled={!name.trim()}>
                Entrer dans mon espace <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
