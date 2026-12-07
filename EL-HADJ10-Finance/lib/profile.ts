/**
 * Profil de l'utilisateur : ce qui personnalise l'application.
 * Tout est conservé sur l'appareil (localStorage), jamais transmis.
 */

export type Profile = {
  /** Nom affiché de l'utilisateur. */
  name: string;
  /** Nom de l'application, affiché dans l'interface. */
  appName: string;
  /** Code ISO 4217 de la devise principale. */
  currency: string;
  /** Devise (au sens de phrase de vie) affichée dans la barre latérale. */
  tagline: string;
  createdAt: string;
};

export const PROFILE_KEY = "elhadj10.finance.profile.v1";
export const DEFAULT_TAGLINE = "Votre argent, votre cap.";

function isProfile(value: unknown): value is Profile {
  const p = value as Profile;
  return (
    !!p &&
    typeof p.name === "string" &&
    p.name.trim().length > 0 &&
    typeof p.appName === "string" &&
    p.appName.trim().length > 0 &&
    typeof p.currency === "string" &&
    /^[A-Z]{3}$/.test(p.currency) &&
    typeof p.tagline === "string" &&
    typeof p.createdAt === "string"
  );
}

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isProfile(parsed)) return null;
    return { ...parsed, name: parsed.name.trim(), appName: parsed.appName.trim(), tagline: parsed.tagline.trim() || DEFAULT_TAGLINE };
  } catch {
    return null;
  }
}

export function saveProfile(profile: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* stockage indisponible : le profil reste en mémoire */
  }
}

/** Initiales pour l'avatar : « Awa Diop » → « AD », « Nour » → « N ». */
export function initialsOf(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

/** Initiales du nom de l'application, pour le monogramme. */
export function appMarkOf(appName: string): string {
  const words = appName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "F";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
