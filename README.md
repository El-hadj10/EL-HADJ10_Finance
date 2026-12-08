# EL-HADJ10 — Finance

Tableau de bord financier personnel, livré sous forme d'application Android (APK).
Version en cours : **3.1.1** (`versionCode 30101`) — paquet `com.elhadj10.finance`.
L'application est **personnalisable** : elle demande son nom, le nom de l'espace et la devise au premier lancement, et **chaque entrée peut être partagée en PDF** (Mail, WhatsApp, etc.).

---

## 1. Installation sur le téléphone

```bash
adb install -r EL-HADJ10-Finance-3.1.1.apk
```

Au premier lancement, un accueil en deux étapes demande le nom de l'utilisateur, le nom de
l'application et la devise principale ; ensuite l'écran de verrouillage s'affiche (empreinte ou code
du téléphone). Taille de l'APK : **4,0 Mo** (build *release*, signée avec la clé privée du projet
`android/elhadj10-release.jks`).

> Si l'ancienne APK de *debug* est encore installée, désinstalle-la d'abord — la signature a changé :
> `adb uninstall com.elhadj10.finance`. La désinstallation efface les opérations locales (l'app est
> livrée vide). Les mises à jour suivantes s'installent normalement avec `adb install -r`.

---

## 2. Ce que fait l'application

Quatre vues — tableau de bord, portefeuille d'actions, tontines et carnet de notes — alimentées **uniquement** par ce que vous saisissez.
Aucune donnée fictive, aucune connexion bancaire, aucun serveur, **aucun accès réseau**
(l'APK ne demande même pas la permission `INTERNET`).

### Personnalisation au premier lancement

- **Étape 1 — vous** : nom affiché (avatar à initiales, salutation du tableau de bord, pied de page),
  nom de l'application (barre latérale, barre supérieure, titre du document), devise personnelle
  facultative (la phrase affichée dans la barre latérale).
- **Étape 2 — votre monnaie** : les **158 devises ISO 4217** connues du moteur (franc CFA, naira,
  cedi, dirham, yen, won, roupie, réal, dinar koweïtien, kina, kip, vatu…), avec recherche par nom,
  code ou symbole et raccourcis pour les plus courantes. Le choix se fait au clavier, sans réseau.
- Le profil est conservé **uniquement sur l'appareil** (`elhadj10.finance.profile.v1`) et reste
  modifiable à tout moment par l'icône réglages (ou l'avatar) : changer de devise reformate
  immédiatement tous les montants, sans toucher aux données saisies.
- Une devise inconnue n'est jamais bloquante : le nom ou le code ISO sert de libellé de repli.

- **Vue générale** : bannière de marque, trésorerie disponible, revenus du mois, dépenses du mois,
  résultat net et marge.
- **Ajout d'opération** : libellé, montant, type (revenu/dépense), catégorie, date, détail facultatif.
  Bouton « Nouvelle opération » et feuille modale en bas d'écran sur mobile.
- **Flux financiers** : courbe des revenus sur 12 ou 6 mois, graduations automatiques
  (0 / 2,5k / 5k / 7,5k / 10k…), info-bulle tactile indiquant le mois et le montant.
- **Répartition des dépenses** : cumul par catégorie, avec pourcentages.
- **Dernières opérations** : recherche, filtres Toutes / Revenus / Dépenses, suppression avec confirmation.
- **À propos** : version et numéro de build, développeur, licence MIT, paquet, stockage local, absence d'accès réseau et liens vers le code source et la documentation, accessibles depuis « Mon profil ».
- **Partage PDF de chaque entrée** : une icône de partage sur chaque opération, note, position et
  tontine génère un document A4 (marque, champs, montants, devise, pagination des tontines longues)
  puis ouvre le sélecteur Android — Mail, WhatsApp, Telegram, Drive… Le PDF transite par le cache
  privé et `FileProvider` : **aucune permission de stockage** n'est demandée. Sur le web, le fichier
  passe par la Web Share API ou se télécharge.
- **Carnet de notes** : notes libres datées (titre + texte), épinglage (les notes épinglées remontent en tête),
  recherche plein texte, filtres Toutes / Épinglées / Ce mois-ci, suppression avec confirmation.
  Accessible par la barre latérale (« Carnet de notes », avec compteur) ou le bouton en haut à droite.
- **Portefeuille** : positions d'actions (libellé, symbole type `NVDA` ou `ANT`, **compte de courtage**
  facultatif, **devise au choix parmi toutes les devises ISO**, quantité, prix d'achat, date, cours actuel
  **saisi à la main**), avec valeur du portefeuille, coût investi et plus-value latente dans la devise
  principale. Une position dans une autre devise porte son propre **taux de conversion** vers la devise
  principale (« 1 USD = 0,92 EUR », « 1 USD = 600 XOF »…). Les anciennes positions en dollars sans taux
  reprennent automatiquement l'ancien taux `elhadj10.finance.fx.v1`. Aucun cours ni taux n'est
  téléchargé : l'app reste hors réseau.
- **Tontines** : créez autant de tontines que nécessaire — nom, **cotisation mensuelle dans la devise
  principale**, **durée de 1 à 60 mois**, date de début et **couleur du graphique** (six palettes).
  Aucune tontine n'est préremplie : chacun crée les siennes. Les mois écoulés peuvent être
  préremplis à la création ; chaque montant reste modifiable et les mois suivants se complètent dans
  la grille. Chaque fiche a son graphique en barres coloré (versements mensuels, mois en cours cerclé
  d'or, mois à venir en pointillés), son total versé, son reste à verser et sa progression. Les
  tontines peuvent être modifiées ou supprimées avec confirmation, sans toucher aux autres données.
- **Responsive** : cartes empilées et tableau transformé en fiches sous 900 px ; mode compact
  pour un téléphone en paysage (hauteur ≤ 520 px). Inclut les zones sûres (encoche, barre de gestes).

### Identité visuelle

- Bannière **neutre** `cover_neutral` : globe doré, pièces et graphique, sans aucun nom — WebP
  1152 px sur téléphone, 1400 px sur grand écran (`srcset`).
- Icône du lanceur : emblème doré neutre (globe + barres montantes), icône adaptative et version ronde.
- Écran de démarrage : fond vert `#0B2E21` avec l'emblème (Android 12+) et bandeau neutre (Android 11-).
- L'identité personnelle (nom, marque) vit désormais **dans l'interface**, pas dans les images.
- Palette : vert profond `#0B2E21` / `#1B402C` et or `#B99A54` / `#D7BD7B`.

---

## 3. Thème clair / sombre

- Bouton lune/soleil dans la barre supérieure (mobile et bureau).
- Au premier lancement, l'app suit la préférence du téléphone ; ensuite ton choix est mémorisé.
- Le thème est appliqué **avant le premier rendu** (script inline dans `index.html`) : pas de flash blanc.
- Les barres système (statut, navigation) et la couleur `theme-color` suivent le thème via `SystemBars`.

---

## 4. Déverrouillage par empreinte

- Écran de verrouillage aux couleurs de la marque au lancement, invite biométrique déclenchée automatiquement.
- Repli sur le **code de l'appareil** (`BIOMETRIC_STRONG | DEVICE_CREDENTIAL`) : jamais de blocage.
- Revérification après **60 secondes** passées en arrière-plan.
- Si aucune empreinte n'est enregistrée sur le téléphone, la protection se désactive d'elle-même.
- Implémentation : plugin natif maison `BiometricAuthPlugin` (`androidx.biometric`, `BiometricPrompt`),
  exposé à React par `lib/biometric.ts` via `registerPlugin`. Aucune dépendance JS tierce.
- Point d'attention : `BiometricPrompt` manipule des fragments, l'invite **doit** être lancée sur le
  thread principal (`activity.runOnUiThread`) — sinon l'app plante (`Must be called from main thread of fragment host`).

---

## 5. Données

- Tout est stocké **localement sur l'appareil** (`localStorage` du WebView), jamais transmis.
- Clés utilisées :
  - `elhadj10.finance.operations.v1` — tableau JSON des opérations (`id, name, detail, date, amount, kind, tag`).
  - `elhadj10.finance.notes.v1` — tableau JSON des notes (`id, title, body, date, pinned`).
  - `elhadj10.finance.positions.v1` — tableau JSON des positions (`id, ticker, broker, currency, fx, name, quantity, buyPrice, buyDate, price`) ; `currency` est un code ISO et `fx` le taux vers la devise principale.
  - `elhadj10.finance.tontines.v1` — tableau JSON des tontines (`id, name, monthly, startDate, duration, tone, amounts`), avec un montant par mois.
  - `elhadj10.finance.profile.v1` — profil de personnalisation (`name, appName, currency, tagline, createdAt`).
  - `elhadj10.finance.fx.v1` — ancien taux dollar → euro ; conservé pour convertir les positions en dollars créées avant la 3.0 (plus modifiable dans l'interface).
  - `elhadj10.finance.theme` — `"light"` ou `"dark"` (absente = suivre le système).
- Les clés existantes ne changent pas : les opérations, notes et positions restent lisibles telles quelles.
  Les tontines enregistrées en 2.3 sont relues sans perte — la durée (10 mois) et la couleur sont
  ajoutées au chargement — et les données existantes restent intactes après la 3.0. Le profil étant
  nouveau, l'utilisateur existant repasse une fois par l'accueil de personnalisation ; choisir la
  devise qui correspond à ses montants déjà saisis (aucune conversion n'est appliquée rétroactivement).
- Ni sauvegarde cloud ni transfert d'appareil : `allowBackup=false` et règles d'exclusion
  (`res/xml/backup_rules.xml`, `res/xml/data_extraction_rules.xml`).

---

## 6. Développement et compilation

Pile : React 19 + TypeScript + Vite 6, emballé avec **Capacitor 8** (WebView Android).
Android : `compileSdk`/`targetSdk` 36, `minSdk` 24.

```bash
cd EL-HADJ10-Finance

# 1. dépendances et build web
npm install
npm run build                 # tsc -b && vite build

# 2. copie du build web dans le projet Android
npx cap sync android

# 3. APK release signée
cd android
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
export ANDROID_HOME=$HOME/Android/Sdk
./gradlew assembleRelease

# 4. installation
adb install -r app/build/outputs/apk/release/app-release.apk
```

- **JDK 17 obligatoire** : le JDK 25 présent par défaut fait échouer Gradle.
- Sortie : `EL-HADJ10-Finance/android/app/build/outputs/apk/release/app-release.apk`.
- La copie livrée à la racine (`EL-HADJ10-Finance-3.1.1.apk`) est identique à cette sortie.
- Signature : `android/keystore.properties` (identifiants) + `android/elhadj10-release.jks`
  (RSA 4096, alias `elhadj10`, validité 30 ans). **Sauvegarde ces deux fichiers** : sans eux, aucune
  mise à jour ne pourra être installée par-dessus l'app existante.
- `./gradlew assembleDebug` reste disponible pour le développement (clé de debug, débogage WebView actif).
- Poids du JavaScript : **312 Ko** (95 Ko gzip), CSS 41 Ko. `recharts` a été retiré au profit des
  graphiques SVG maison `components/FlowChart.tsx` (courbe monotone, aire dorée) et
  `components/TontineChart.tsx` (barres colorées, durées variables, mois à venir en pointillés,
  info-bulle tactile).

---

## 7. Structure

```
EL-HADJ10-Finance-3.1.1.apk           APK livrée (version courante)
README.md                             ce document
CHANGELOG.md                          journal des versions
ROADMAP-v3.0.md                       plan des cotations en direct (après la 3.0)
PERSONNALISATION.md                   guide du profil et des devises
scripts/update-versions.mjs           régénère le tableau des versions (API GitHub)
LICENSE                               licence MIT
.gitignore                            exclusions (dépendances, builds, clé de signature)
backups/                              sauvegardes v1.0 (APK + sources)
images/cover_finance*.webp            anciennes bannières personnelles (non utilisées par la 3.0)

EL-HADJ10-Finance/
├── pages/_index.tsx                  écran principal (tableau de bord + portefeuille + tontines + carnet)
├── pages/_index.module.css           styles responsive + thème sombre
├── components/FlowChart.tsx          graphique SVG sans dépendance
├── components/TontineChart.tsx       barres colorées des tontines, sans dépendance
├── components/LockScreen.tsx         écran de verrouillage + écran de démarrage
├── components/{Button,Input,Badge}   composants de base
├── lib/biometric.ts                   pont JS vers le plugin natif
├── lib/profile.ts                     profil local (nom, marque, devise, devise personnelle)
├── lib/currency.ts                    158 devises ISO, noms et symboles via Intl
├── lib/pdf.ts                         générateur PDF A4 sans dépendance
├── lib/share.ts                       partage natif ou téléchargement web
├── components/Onboarding.tsx          accueil de personnalisation en deux étapes
├── base.css                          palette clair/sombre, typographies, variables
├── images/cover_neutral*.webp        bannière neutre (1152 px et 1400 px)
└── android/
    ├── keystore.properties            identifiants de la clé de signature
    ├── elhadj10-release.jks           clé privée release (à sauvegarder)
    └── app/src/main/
        ├── java/com/elhadj10/finance/
        │   ├── MainActivity.java      FLAG_SECURE + enregistrement des plugins
        │   ├── BiometricAuthPlugin.java  invite d'empreinte native
        │   └── PdfSharePlugin.java    partage du PDF par ACTION_SEND + FileProvider
        └── res/                       icônes, splash, styles
            └── xml/backup_rules.xml   données exclues des sauvegardes
```

---

## 8. Sauvegardes et retour arrière

- `backups/EL-HADJ10-Finance-v1.0.apk` — version initiale (sans thème ni empreinte).
- `backups/EL-HADJ10-Finance-source-v1.0.tar.gz` — sources correspondantes.

```bash
adb install -r backups/EL-HADJ10-Finance-v1.0.apk
```

Les opérations déjà saisies sont conservées (mêmes clés de stockage).

---

## 9. Limites connues

- APK **release** non minifiée (`minifyEnabled false`, R8 laissé de côté pour éviter les régressions).
  Le poids vient d'`androidx.biometric` et d'androidx.fragment.
- Les polices DM Sans et Instrument Serif sont **embarquées** (woff2 locaux via `@fontsource`) :
  aucun réseau nécessaire, rendu identique hors connexion.
- `FLAG_SECURE` empêche aussi les captures d'écran volontaires (et l'enregistrement d'écran).
- L'acceptation d'une empreinte réelle ne peut pas être automatisée : l'invite, l'écran de verrouillage
  et le repli code ont été vérifiés, la validation finale se fait avec le doigt de l'utilisateur.
- Le rendu a été validé sur un Galaxy S24 (portrait ≈384 px, paysage ≈860 px) et sur une **Galaxy
  Tab A9+** (`SM-X210`, Android 16, 1200×1920) : accueil de personnalisation, devises, opération en
  naira, création de tontine, rotation paysage et mise à jour `adb install -r` sans perte de données.
- **PDF** : les polices Helvetica/WinAnsi couvrent le français et les symboles courants ; un nom ou
  un texte en écriture non latine (arabe, chinois…) apparaît avec des `?`. Les montants du PDF
  utilisent le code ISO de la devise (`1 250,50 EUR`) pour rester lisibles partout.

---

## 10. Sécurité

Tests exécutés sur l'APK installée après durcissement :

| Contrôle | Résultat |
|---|---|
| Permission `INTERNET` | absente de l'APK |
| `allowBackup` | désactivé (`flags=[ HAS_CODE ALLOW_CLEAR_USER_DATA ]`, plus de `ALLOW_BACKUP`) |
| Signature | `CN=OUSMANE KONE` (clé privée), plus de `CN=Android Debug` |
| `android:debuggable` | absent ; aucun socket `webview_devtools` exposé |
| Captures d'écran / apps récentes | écran noir (`FLAG_SECURE`) |
| Requêtes réseau de l'app | aucune — seules les ressources locales `https://localhost` |
| Injection HTML/JS | aucune (`dangerouslySetInnerHTML`, `innerHTML`, `eval` absents) |
| Composants exportés | activité du lanceur uniquement, `FileProvider` non exporté |
| Stockage | `localStorage`, fichiers `0600` dans la sandbox, exclus des sauvegardes |
| Polices | DM Sans et Instrument Serif chargées depuis les woff2 embarqués |
| Dépendances (production) | `npm audit --omit=dev` : 0 vulnérabilité (l'outillage de build reste en `devDependencies`) |
| Traces personnelles dans l'APK | aucune (`EL-HADJ10`, `EH10`, noms) : bandeau, icône et splash neutres |
| Partage de PDF | cache privé + `FileProvider`, lecture accordée au seul destinataire choisi ; aucune permission de stockage |

Mesures appliquées : build release signée, `FLAG_SECURE` (`MainActivity.java`), `allowBackup="false"`
avec `res/xml/backup_rules.xml` et `res/xml/data_extraction_rules.xml`, polices embarquées, permission
`INTERNET` retirée (`tools:node="remove"`).

Limites : le verrou protège l'affichage, pas le chiffrement du stockage — les données restent lisibles
sur un appareil rooté. Garder le débogage USB désactivé en usage courant, et conserver la clé de
signature hors du téléphone.

---

## 11. Licence

Code publié sous licence **MIT** — voir [`LICENSE`](LICENSE) ; dépôt public : https://github.com/El-hadj10/EL-HADJ10_Finance.
Copyright © 2026 OUSMANE KONE (El-hadj10).

En clair : utilisation, modification et redistribution autorisées, y compris à des fins commerciales,
à condition de conserver l'avis de copyright et le texte de la licence. Le logiciel est fourni
« en l'état », sans garantie d'aucune sorte.

Les dépendances tierces embarquées (React, Capacitor, `androidx.biometric`, `androidx.fragment`,
polices DM Sans et Instrument Serif) restent sous leurs licences respectives.

---

## 12. Compilation automatique (GitHub Actions)

`.github/workflows/android-release.yml` compile et signe l'APK release à chaque tag `v*`, vérifie sa
signature et l'attache à la release GitHub avec son empreinte md5. Déclenchement manuel possible
depuis l'onglet **Actions** (`Run workflow`).

`.github/workflows/web-check.yml` tourne à chaque `push` et `pull_request` : `npm ci`, vérification
des types (`tsc -b`) puis compilation du bundle Vite, sans signature ni APK — un push cassé est
signalé avant même de taguer.

Après chaque release publiée, le job **`Tableau des versions`** relance
[`scripts/update-versions.mjs`](scripts/update-versions.mjs) et commite le `README.md` sur `main`
uniquement si la section « Versions publiées » a bougé. Pour le relancer seul, sans compiler d'APK :
**Actions → APK release → Run workflow**, puis cocher `tableau_seulement`. Sur un tag, cette coche est
sans effet et le job suit la publication de la release.

Les quatre secrets ci-dessous sont à créer **une seule fois** sur le dépôt — la clé privée n'est
toujours pas committée :

```bash
cd EL-HADJ10-Finance/android
base64 -w0 elhadj10-release.jks | gh secret set KEYSTORE_BASE64 --repo El-hadj10/EL-HADJ10_Finance
gh secret set KEYSTORE_PASSWORD --repo El-hadj10/EL-HADJ10_Finance   # storePassword
gh secret set KEY_ALIAS         --repo El-hadj10/EL-HADJ10_Finance   # elhadj10
gh secret set KEY_PASSWORD      --repo El-hadj10/EL-HADJ10_Finance   # keyPassword
```

- Le workflow **échoue volontairement** si un secret manque, plutôt que de produire une APK non signée.
- Il refuse aussi le build si la permission `INTERNET` réapparaît dans le manifeste.
- `versionCode` / `versionName` sont **déduits du tag** : `v1.2.3` donne `versionName 1.2.3` et
  `versionCode 10203` (majeur × 10 000 + mineur × 100 + correctif). Le format imposé est
  `vMAJEUR.MINEUR.CORRECTIF` avec mineur et correctif < 100 ; un tag mal formé fait échouer le
  workflow, et le manifeste de l'APK est contrôlé contre le tag avant publication.
- Hors tag (build local, `workflow_dispatch` sur une branche), les valeurs par défaut de
  `android/app/build.gradle` (3.1.1 / 30101) s'appliquent : la compilation locale ne change pas.

---

## 13. Versions publiées

Ce tableau est **généré** depuis les releases GitHub, jamais saisi à la main : dates, tailles, versions
et empreintes md5 viennent de l'API, et la colonne « Contenu » du premier point de `CHANGELOG.md`.
La CI le régénère après chaque publication de release (job `Tableau des versions`) ; en local :

```bash
GH_TOKEN=$(gh auth token) node scripts/update-versions.mjs
```

Sans terminal, la même régénération est disponible dans **Actions → APK release → Run workflow**
avec l'option `tableau_seulement` cochée (aucun APK compilé, aucun tag requis).

<!-- VERSIONS:DEBUT -->
Tableau généré automatiquement depuis les releases GitHub : `GH_TOKEN=$(gh auth token) node scripts/update-versions.mjs`.

| Version | Publiée le (UTC) | `versionCode` | Taille de l'APK | md5 | Contenu (CHANGELOG) |
|---|---|---|---|---|---|
| [v3.1.1](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v3.1.1) | 08/12/2026 20:20 | 30101 | 4 026 556 o | `958bf1891f368d0484dd33f9c269a2dd` | Écran « À propos » accessible depuis la fenêtre « Mon profil » : version et numéro de buil… |
| [v3.1.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v3.1.0) | 08/12/2026 18:43 | 30100 | 4 025 584 o | `6562328dbc6597c8f7ee204ebdf8b6a7` | Bouton de partage PDF sur chaque entrée : opération, note, position du portefeuille et ton… |
| [v3.0.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v3.0.0) | 07/12/2026 20:56 | 30000 | 4 021 104 o | `26c141dab94e90c05f32e6238b2a2706` | Accueil de personnalisation au premier lancement en deux étapes : nom de l'utilisateur, no… |
| [v2.4.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v2.4.0) | 06/12/2026 16:32 | 20400 | 4 636 788 o | `3ab783a698634f206a10160385393c18` | Création d'une nouvelle tontine : nom, cotisation mensuelle en FCFA, durée de 1 à 60 mois… |
| [v2.3.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v2.3.0) | 06/12/2026 16:28 | 20300 | 4 635 184 o | `740c910eb135e239065574108a74a901` | Vue Tontines : ASSETOU (5e mois, démarrée en août 2026) et BINTOU (6e mois, démarrée en ju… |
| [v2.2.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v2.2.0) | 20/11/2026 20:01 | 20200 | 4 628 956 o | `891cce2bff7b89eab10834909a0fe24d` | Devise par position (€ ou $) : chaque ligne garde ses prix dans sa devise, et les totaux d… |
| [v2.1.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v2.1.0) | 20/11/2026 19:55 | 20100 | 4 628 576 o | `c993108cc9a18ccab89c615b3dba655a` | Champ compte de courtage facultatif sur chaque position (Trade Republic, Bourse Direct, De… |
| [v2.0.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v2.0.0) | 20/11/2026 19:50 | 20000 | 4 628 476 o | `5d79fe2103ae1b17772661226090a8aa` | Vue Portefeuille : positions d'actions (nom, symbole NVDA / ANT, quantité, prix d'achat, d… |
| [v1.1.0](https://github.com/El-hadj10/EL-HADJ10_Finance/releases/tag/v1.1.0) | 20/11/2026 19:35 | 10100 | 4 626 400 o | `7b0b9e9d624f2dd706344d855f618b13` | Workflow APK release : compilation et signature de l'APK à chaque tag v*, contrôle de la s… |
| `v1.0.0` (tag seul) | — | — | — | — | aucune release GitHub attachée |

Toutes ces APK partagent la même clé de signature (`CN=OUSMANE KONE`, SHA-256 `3d49acb1…`) :
elles s'installent les unes par-dessus les autres, dans l'ordre des `versionCode`.
<!-- VERSIONS:FIN -->
