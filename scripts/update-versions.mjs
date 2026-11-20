#!/usr/bin/env node
/**
 * Régénère la section « Versions publiées » du README à partir des releases GitHub.
 *
 *   GH_TOKEN=$(gh auth token) node scripts/update-versions.mjs
 *
 * Sans dépendance : Node 18+ (fetch natif). Écrit uniquement entre les marqueurs
 * <!-- VERSIONS:DEBUT --> et <!-- VERSIONS:FIN --> du README.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const README = path.join(ROOT, "README.md");
const CHANGELOG = path.join(ROOT, "CHANGELOG.md");
const DEPOT = process.env.GITHUB_REPOSITORY || "El-hadj10/EL-HADJ10_Finance";
const JETON = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";
const DEBUT = "<!-- VERSIONS:DEBUT -->";
const FIN = "<!-- VERSIONS:FIN -->";

async function api(chemin, accept = "application/vnd.github+json") {
  const reponse = await fetch(`https://api.github.com/repos/${DEPOT}${chemin}`, {
    headers: {
      Accept: accept,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(JETON ? { Authorization: `Bearer ${JETON}` } : {}),
    },
  });
  if (!reponse.ok) throw new Error(`GitHub ${reponse.status} sur ${chemin}`);
  return reponse;
}

const nombre = (valeur) => new Intl.NumberFormat("fr-FR").format(valeur).replace(/\u202f|\u00a0/g, " ");

function versionCode(etiquette) {
  const m = /^v(\d+)\.(\d+)\.(\d+)/.exec(etiquette);
  return m ? Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]) : "";
}

function dateUTC(iso) {
  const d = new Date(iso);
  const deux = (n) => String(n).padStart(2, "0");
  return `${deux(d.getUTCDate())}/${deux(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${deux(d.getUTCHours())}:${deux(d.getUTCMinutes())}`;
}

function cleVersion(etiquette) {
  const nombres = /^v(\d+)\.(\d+)\.(\d+)/.exec(etiquette);
  return nombres ? nombres.slice(1).map(Number) : [0, 0, 0];
}

/** Premier point du CHANGELOG pour cette version, tronqué pour tenir dans une cellule. */
function resume(changelog, version) {
  const lignes = changelog.split("\n");
  const debut = lignes.findIndex((ligne) => ligne.startsWith(`## [${version}]`));
  if (debut === -1) return "—";
  let fin = lignes.findIndex((ligne, index) => index > debut && ligne.startsWith("## ["));
  if (fin === -1) fin = lignes.length;
  const index = lignes.findIndex((ligne, position) => position > debut && position < fin && ligne.startsWith("- "));
  if (index === -1) return "—";
  // Un point du CHANGELOG peut tenir sur plusieurs lignes indentées : on les recolle avant de tronquer.
  let puce = lignes[index];
  for (let position = index + 1; position < fin; position += 1) {
    if (!/^\s{2,}/.test(lignes[position])) break;
    puce += ` ${lignes[position].trim()}`;
  }
  const texte = puce
    .slice(2)
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/\|/g, "/")
    .replace(/\s+/g, " ")
    .trim();
  return texte.length > 92 ? `${texte.slice(0, 90).replace(/[,;:.\s]+$/, "")}…` : texte;
}

async function empreinte(asset) {
  if (!asset) return "—";
  try {
    const reponse = await api(`/releases/assets/${asset.id}`, "application/octet-stream");
    const trouve = /[0-9a-f]{32}/.exec(await reponse.text());
    return trouve ? trouve[0] : "—";
  } catch (erreur) {
    console.warn(`md5 indisponible pour ${asset.name} : ${erreur.message}`);
    return "—";
  }
}

const releases = await (await api("/releases?per_page=100")).json();
const etiquettes = await (await api("/tags?per_page=100")).json();
const changelog = await readFile(CHANGELOG, "utf8");

const publiees = releases
  .filter((release) => !release.draft)
  .sort((a, b) => {
    const [a1, a2, a3] = cleVersion(a.tag_name);
    const [b1, b2, b3] = cleVersion(b.tag_name);
    return b1 - a1 || b2 - a2 || b3 - a3;
  });

const lignes = [];
for (const release of publiees) {
  const apk = release.assets.find((asset) => asset.name.endsWith(".apk"));
  const md5Asset = release.assets.find((asset) => asset.name === "md5.txt");
  const md5 = await empreinte(md5Asset);
  const version = release.tag_name.replace(/^v/, "");
  lignes.push(
    `| [${release.tag_name}](https://github.com/${DEPOT}/releases/tag/${release.tag_name}) | ${dateUTC(release.published_at)} | ${versionCode(release.tag_name)} | ${apk ? `${nombre(apk.size)} o` : "—"} | \`${md5}\` | ${resume(changelog, version)} |`,
  );
}

const avecRelease = new Set(publiees.map((release) => release.tag_name));
const sansRelease = etiquettes
  .map((tag) => tag.name)
  .filter((nom) => /^v\d+\.\d+\.\d+$/.test(nom) && !avecRelease.has(nom));
if (sansRelease.length > 0) {
  lignes.push(
    `| ${sansRelease.map((nom) => `\`${nom}\` (tag seul)`).join(", ")} | — | — | — | — | aucune release GitHub attachée |`,
  );
}

const bloc = [
  DEBUT,
  "Tableau généré automatiquement depuis les releases GitHub : `GH_TOKEN=$(gh auth token) node scripts/update-versions.mjs`.",
  "",
  "| Version | Publiée le (UTC) | `versionCode` | Taille de l'APK | md5 | Contenu (CHANGELOG) |",
  "|---|---|---|---|---|---|",
  ...lignes,
  "",
  "Toutes ces APK partagent la même clé de signature (`CN=OUSMANE KONE`, SHA-256 `3d49acb1…`) :",
  "elles s'installent les unes par-dessus les autres, dans l'ordre des `versionCode`.",
  FIN,
].join("\n");

const readme = await readFile(README, "utf8");
const positionDebut = readme.indexOf(DEBUT);
const positionFin = readme.indexOf(FIN);
if (positionDebut === -1 || positionFin === -1 || positionFin < positionDebut) {
  throw new Error(`Marqueurs ${DEBUT} / ${FIN} absents du README`);
}

const misAJour =
  readme.slice(0, positionDebut) + bloc + readme.slice(positionFin + FIN.length);
await writeFile(README, misAJour);
console.log(`${publiees.length} release(s) publiée(s), ${sansRelease.length} tag(s) sans release — README à jour.`);
