/**
 * Devises du monde entier.
 *
 * La liste n'est pas figée dans le code : on interroge Intl pour obtenir toutes
 * les devises ISO 4217 connues du moteur (WebView Android récent), avec leur nom
 * français et leur symbole. Un repli statique couvre les moteurs anciens.
 */

export type CurrencyInfo = {
  code: string;
  name: string;
  symbol: string;
  digits: number;
};

/** Repli minimal si Intl.supportedValuesOf n'existe pas. */
const FALLBACK_CODES = [
  "AED", "AFN", "ALL", "AMD", "ANG", "AOA", "ARS", "AUD", "AWG", "AZN",
  "BAM", "BBD", "BDT", "BGN", "BHD", "BIF", "BMD", "BND", "BOB", "BRL",
  "BSD", "BTN", "BWP", "BYN", "BZD", "CAD", "CDF", "CHF", "CLP", "CNY",
  "COP", "CRC", "CUP", "CVE", "CZK", "DJF", "DKK", "DOP", "DZD", "EGP",
  "ERN", "ETB", "EUR", "FJD", "FKP", "GBP", "GEL", "GHS", "GIP", "GMD",
  "GNF", "GTQ", "GYD", "HKD", "HNL", "HTG", "HUF", "IDR", "ILS", "INR",
  "IQD", "IRR", "ISK", "JMD", "JOD", "JPY", "KES", "KGS", "KHR", "KMF",
  "KPW", "KRW", "KWD", "KYD", "KZT", "LAK", "LBP", "LKR", "LRD", "LSL",
  "LYD", "MAD", "MDL", "MGA", "MKD", "MMK", "MNT", "MOP", "MRU", "MUR",
  "MVR", "MWK", "MXN", "MYR", "MZN", "NAD", "NGN", "NIO", "NOK", "NPR",
  "NZD", "OMR", "PAB", "PEN", "PGK", "PHP", "PKR", "PLN", "PYG", "QAR",
  "RON", "RSD", "RUB", "RWF", "SAR", "SBD", "SCR", "SDG", "SEK", "SGD",
  "SHP", "SLE", "SOS", "SRD", "SSP", "STN", "SVC", "SYP", "SZL", "THB",
  "TJS", "TMT", "TND", "TOP", "TRY", "TTD", "TWD", "TZS", "UAH", "UGX",
  "USD", "UYU", "UZS", "VES", "VND", "VUV", "WST", "XAF", "XCD", "XOF",
  "XPF", "YER", "ZAR", "ZMW", "ZWL",
];

/** Devises proposées en premier dans le sélecteur. */
export const POPULAR_CURRENCIES = [
  "XOF", "XAF", "EUR", "USD", "GBP", "NGN", "GHS", "MAD", "KES", "ZAR",
  "CAD", "CNY", "JPY", "INR", "AED", "SAR", "BRL", "CHF", "AUD", "DZD",
  "TND", "EGP", "TRY", "RUB", "MXN", "IDR", "PKR",
];

let codesCache: string[] | null = null;
let listCache: CurrencyInfo[] | null = null;

function availableCodes(): string[] {
  if (codesCache) return codesCache;
  let codes: string[] = FALLBACK_CODES;
  try {
    const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("currency");
    if (Array.isArray(supported) && supported.length > 0) codes = supported;
  } catch {
    /* moteur sans supportedValuesOf : repli statique */
  }
  // Le franc CFA (BCEAO/CEAC) et le franc CFP doivent toujours être proposés,
  // même si le moteur WebView les omet de sa liste.
  const set = new Set(codes);
  for (const code of ["XOF", "XAF", "XPF"]) set.add(code);
  codesCache = [...set];
  return codesCache;
}

const PREFERRED_SYMBOLS: Record<string, string> = {
  XOF: "FCFA",
  XAF: "FCFA",
  XPF: "FCFP",
};

function symbolOf(code: string): string {
  if (PREFERRED_SYMBOLS[code]) return PREFERRED_SYMBOLS[code];
  try {
    const parts = new Intl.NumberFormat("fr-FR", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }).formatToParts(0);
    const found = parts.find((part) => part.type === "currency");
    if (found && found.value && found.value !== code) return found.value;
  } catch {
    /* code inconnu : on affiche le code */
  }
  return code;
}

function digitsOf(code: string): number {
  try {
    const value = new Intl.NumberFormat("fr-FR", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits;
    return typeof value === "number" ? value : 2;
  } catch {
    return 2;
  }
}

let displayNames: Intl.DisplayNames | null = null;
let displayNamesBroken = false;

/** Noms de repli si le moteur ne fournit pas Intl.DisplayNames. */
const FALLBACK_NAMES: Record<string, string> = {
  XOF: "Franc CFA (BCEAO)", XAF: "Franc CFA (BEAC)", XPF: "Franc CFP", EUR: "Euro", USD: "Dollar des États-Unis",
  GBP: "Livre sterling", NGN: "Naira nigérian", GHS: "Cedi ghanéen", MAD: "Dirham marocain",
  KES: "Shilling kényan", ZAR: "Rand sud-africain", CAD: "Dollar canadien", CNY: "Yuan chinois",
  JPY: "Yen japonais", INR: "Roupie indienne", AED: "Dirham des Émirats", SAR: "Riyal saoudien",
  BRL: "Réal brésilien", CHF: "Franc suisse", AUD: "Dollar australien", DZD: "Dinar algérien",
  TND: "Dinar tunisien", EGP: "Livre égyptienne", TRY: "Livre turque", RUB: "Rouble russe",
  MXN: "Peso mexicain", IDR: "Roupie indonésienne", PKR: "Roupie pakistanaise",
};

function nameOf(code: string): string {
  // Noms explicites d'abord : le libellé du franc CFA ne doit jamais dépendre
  // de la version d'ICU embarquée dans le WebView.
  if (FALLBACK_NAMES[code]) return FALLBACK_NAMES[code];
  if (displayNamesBroken) return code;
  try {
    displayNames ??= new Intl.DisplayNames(["fr"], { type: "currency" });
    return displayNames.of(code) ?? code;
  } catch {
    displayNamesBroken = true;
    return code;
  }
}

/** Toutes les devises connues, triées par nom français. */
export function currencyList(): CurrencyInfo[] {
  if (listCache) return listCache;
  listCache = availableCodes()
    .map((code) => ({ code, name: nameOf(code), symbol: symbolOf(code), digits: digitsOf(code) }))
    // XSU (unité de compte du FMI) n'a pas de nom courant : inutile ici.
    .filter((item) => item.code !== "XSU")
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return listCache;
}

export function currencyInfo(code: string): CurrencyInfo {
  return currencyList().find((item) => item.code === code) ?? { code, name: code, symbol: code, digits: 2 };
}

/** Nombre formaté selon la devise (séparateurs français, bon nombre de décimales). */
export function formatCurrencyNumber(value: number, code: string): string {
  const digits = currencyInfo(code).digits;
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits })
    .format(value)
    .replace(/\u202f|\u00a0/g, " ");
}

/** Montant complet : « 1 250 000 FCFA », « 48,50 € », « 1 200 $ ». */
export function formatMoney(value: number, code: string): string {
  return `${formatCurrencyNumber(value, code)} ${currencyInfo(code).symbol}`;
}
