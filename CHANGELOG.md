# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
versions suivant [SemVer](https://semver.org/lang/fr/).

## [3.1.1] — 2026-12-08

Le franc CFA est désormais toujours présent et nommé explicitement, même si le WebView ne fournit pas son libellé ; l'application gagne un écran « À propos » et le projet passe sous licence MIT publique.

### Ajouté

- **Écran « À propos »** accessible depuis la fenêtre « Mon profil » : version et numéro de build,
  développeur, licence MIT, paquet, stockage local, absence d'accès réseau, liens vers le code source
  et la documentation.
- `license: MIT` déclaré dans `package.json` (le fichier `LICENSE` existait déjà).

### Corrigé

- **Franc CFA (BCEAO) et franc CFA (BEAC)** : noms explicites (`Franc CFA (BCEAO)`, `Franc CFA (BEAC)`,
  symbole `FCFA`) et ajout garanti à la liste, même quand `Intl.DisplayNames` renvoie seulement le
  code ISO. Le franc CFP est traité de la même façon.
- La liste ne filtre plus une devise dont le nom n'est pas fourni par le moteur ; seule l'unité de
  compte XSU est écartée.

### Modifié

- Version portée à **3.1.1 / `versionCode 30101`**.
- Dépôt GitHub rendu public sous licence MIT, avec la documentation.

## [3.1.0] — 2026-12-08

Chaque entrée peut maintenant être exportée en PDF et partagée par Mail, WhatsApp, Telegram ou tout autre service installé, depuis le sélecteur Android.

### Ajouté

- **Bouton de partage PDF sur chaque entrée** : opération, note, position du portefeuille et tontine.
  Le document A4 reprend la marque, les champs de l'entrée, les montants et la devise, avec pagination
  automatique pour les tontines longues.
- **Générateur PDF sans dépendance** (`lib/pdf.ts`) : en-tête émeraude et or, tableaux, pied de page,
  encodage WinAnsi (accents français et symboles courants), aucune bibliothèque ajoutée.
- **Partage natif** (`PdfSharePlugin.java`) : le PDF est écrit dans le cache privé puis exposé par
  `FileProvider` au sélecteur Android (`ACTION_SEND`), sans permission de stockage supplémentaire.
  Repli web : Web Share API, sinon téléchargement du fichier.
- `lib/share.ts` : pont entre le générateur et le partage (natif ou navigateur).

### Modifié

- Version portée à **3.1.0 / `versionCode 30100`**.
- README : partage PDF, structure des fichiers, sécurité du partage, valeurs de build.

## [3.0.0] — 2026-12-07

Première version personnalisable : l'application demande son nom, le nom de son espace et sa devise au premier lancement, puis parle la monnaie de l'utilisateur — toutes les devises du monde, sans réseau.

### Ajouté

- **Accueil de personnalisation au premier lancement** en deux étapes : nom de l'utilisateur, nom de
  l'application, devise personnelle facultative (phrase de la barre latérale), puis devise principale
  parmi **158 devises ISO 4217** avec recherche par nom, code ou symbole et raccourcis pour les plus
  courantes. Le profil est conservé localement (`elhadj10.finance.profile.v1`) et modifiable à tout
  moment par l'icône réglages ou l'avatar.
- **Devises du monde entier** dans toute l'interface : trésorerie, revenus, dépenses, graphiques,
  portefeuille, tontines et formulaires. Noms, symboles et nombre de décimales viennent d'`Intl`
  (franc CFA, naira, cedi, dirham, yen, won, roupie, réal, dinar koweïtien, kina, kip, vatu…), avec un
  repli statique si le moteur WebView est ancien.
- **Portefeuille multi-devises** : chaque position choisit sa devise parmi toutes les devises ISO et
  porte son propre taux de conversion vers la devise principale ; les anciennes positions en dollars
  sans taux reprennent l'ancien `elhadj10.finance.fx.v1`.
- **Tontines** : plus aucune tontine personnelle préremplie ; cotisation, totaux et graphiques libellés
  dans la devise principale.
- **Identité neutre** : nouveau bandeau `cover_neutral` (globe, pièces, graphique, aucun nom), emblème
  de lanceur doré (adaptatif et rond) et écran de démarrage neutre. Le nom de l'utilisateur vit
  désormais dans l'interface, plus dans les images.
- `PERSONNALISATION.md` : guide du profil, des devises et de la migration.
- `scripts/update-versions.mjs` : régénère le tableau « Versions publiées » du README depuis l'API
  GitHub (date, taille de l'APK, `versionCode` déduit du tag, md5 lu dans `md5.txt`), le résumé de
  chaque version venant du premier point de ce journal. Sans dépendance, Node 18+.
- Job CI `Tableau des versions` : après chaque release, il régénère le tableau et ne commite que si
  le README change. L'entrée `tableau_seulement` de `workflow_dispatch` le relance seul, sans APK.

### Modifié

- **Version 3.0.0 / `versionCode 30000`**, nom d'application Android « Finance » (neutre), titre du
  document et barre latérale personnalisés au démarrage.
- README : personnalisation, devises, portefeuille multi-devises, structure et identité visuelle ;
  §13 toujours généré automatiquement.
- `README.md` §13 : le tableau n'est plus saisi à la main ; il est encadré par les marqueurs
  `<!-- VERSIONS:DEBUT -->` / `<!-- VERSIONS:FIN -->` et inclut désormais les tags sans release.

### Conservé

- **Aucune donnée existante n'est modifiée** : opérations, notes, positions et tontines gardent leurs
  clés et leurs valeurs ; l'utilisateur existant repasse une fois par l'accueil pour choisir sa devise.
- Aucun accès réseau, permission `INTERNET` toujours absente, profil et finances sur l'appareil.

## [2.4.0] — 2026-12-06

### Ajouté

- **Création d'une nouvelle tontine** : nom, cotisation mensuelle en FCFA, durée de 1 à 60 mois, date de
  début, couleur de graphique (six palettes) et option de préremplissage des mois écoulés.
- **Modification** d'une tontine existante (nom, cotisation, durée, date, couleur) avec conservation des
  montants saisis et confirmation avant toute réduction de durée qui supprimerait des versements.
- **Suppression** d'une tontine avec confirmation, état vide dédié et persistance de la suppression
  (les tontines par défaut ne réapparaissent pas après rechargement).
- Graphiques adaptés aux durées variables : barres redimensionnées, libellés espacés automatiquement,
  info-bulle et ligne d'objectif conservées.
- Migration transparente des tontines 2.3 : `duration` (10 mois) et `tone` sont ajoutés au chargement
  sans toucher aux montants déjà saisis.

### Modifié

- Version locale portée à 2.4.0 / 20400.

## [2.3.0] — 2026-12-06

### Ajouté

- Vue **Tontines** : **ASSETOU** (5e mois, démarrée en août 2026) et **BINTOU** (6e mois, démarrée en
  juillet 2026), 10 mois chacune à **100 000 FCFA par mois**. Les mois écoulés sont préremplis ; chaque
  montant reste modifiable et les mois suivants se complètent dans une grille de dix cases par tontine.
- Deux graphiques en barres colorés (`components/TontineChart.tsx`) : versements mensuels, mois en cours
  cerclé d'or, mois à venir en pointillés, info-bulle tactile.
- Totaux versés, reste à verser et progression par tontine, bandeau global et bouton « Remplir les mois
  écoulés » pour réappliquer la cotisation aux mois passés.
- Clé de stockage `elhadj10.finance.tontines.v1`, validée au chargement.
- Entrée « Tontines » dans la navigation (avec compteur) et bouton dédié dans la barre supérieure.

### Modifié

- Version locale portée à 2.3.0 / 20300 (le workflow continue de déduire la version du tag).

## [2.2.0] — 2026-11-20

### Ajouté

- **Devise par position** (€ ou $) : chaque ligne garde ses prix dans sa devise, et les totaux du
  portefeuille sont ramenés en euros.
- Champ **taux de change** « 1 $ = … € » dans l'en-tête du portefeuille, saisi à la main et mémorisé
  (`elhadj10.finance.fx.v1`) ; aucune cotation téléchargée.

## [2.1.0] — 2026-11-20

### Ajouté

- Champ **compte de courtage** facultatif sur chaque position (Trade Republic, Bourse Direct, Degiro,
  Interactive Brokers…), affiché sur la carte et conservé localement ; les positions existantes restent
  valides, le champ est simplement vide.

## [2.0.0] — 2026-11-20

### Ajouté

- Vue **Portefeuille** : positions d'actions (nom, symbole `NVDA` / `ANT`, quantité, prix d'achat,
  date, cours actuel saisi à la main), avec valeur du portefeuille, coût investi et plus-value
  latente en euros et en pourcentage ; ajout, mise à jour du cours et suppression.
- Entrée « Portefeuille » dans la navigation (avec compteur) et bouton dédié dans la barre supérieure.
- Clé de stockage `elhadj10.finance.positions.v1`, validée au chargement comme les opérations et notes.

### Inchangé

- Aucun cours téléchargé, aucune permission `INTERNET` : la valorisation dépend des cours saisis.

## [1.1.0] — 2026-11-20

Aucun changement de comportement dans l'application : cette version installe l'outillage de
livraison et rend la version de l'APK dépendante du tag.

### Ajouté

- Workflow `APK release` : compilation et signature de l'APK à chaque tag `v*`, contrôle de la
  signature et de l'absence de la permission `INTERNET`, publication de l'APK et de son md5 dans la
  release GitHub.
- Workflow `Vérifications web` : `npm ci`, vérification des types (`tsc -b`) et compilation du bundle
  sur chaque push et pull request.
- Licence MIT, journal des modifications, description et topics du dépôt.

### Modifié

- `versionCode` / `versionName` sont déduits du tag (`vMAJEUR.MINEUR.CORRECTIF`) et transmis à Gradle
  par `-PappVersionCode` / `-PappVersionName` ; les builds locaux gardent les valeurs par défaut.

## [1.0.0] — 2026-11-20

Première version livrée : `com.elhadj10.finance`, `versionCode 1`.

### Ajouté

- **Vue générale** : bannière de marque, trésorerie disponible, revenus du mois,
  dépenses du mois, résultat net et marge, avec variation par rapport au mois précédent.
- **Saisie d'opérations** : libellé, montant, type (revenu/dépense), catégorie, date
  et détail facultatif, via une feuille modale adaptée au téléphone.
- **Flux financiers** : courbe SVG maison (`FlowChart`) sur 12 ou 6 mois, graduations
  automatiques et info-bulle tactile ; aucune dépendance de graphique.
- **Répartition des dépenses** : cumul par catégorie avec pourcentages.
- **Dernières opérations** : recherche, filtres Toutes / Revenus / Dépenses,
  suppression avec confirmation.
- **Carnet de notes** : notes libres datées (titre + texte), épinglage, recherche
  plein texte, filtres Toutes / Épinglées / Ce mois-ci.
- **Thème clair / sombre** : bascule manuelle, suivi de la préférence système au
  premier lancement, application avant le premier rendu (pas de flash), barres
  système et `theme-color` synchronisées.
- **Déverrouillage biométrique** : écran de verrouillage au lancement, repli sur le
  code de l'appareil, reverrouillage après 60 s en arrière-plan, désactivation
  automatique si aucune empreinte n'est enregistrée.
- **Interface responsive** : cartes empilées et tableau transformé en fiches sous
  900 px, mode compact en paysage (hauteur ≤ 520 px), zones sûres gérées.
- **Identité visuelle** : bannière `cover_finance` en WebP (1152 / 1400 px), icône
  du lanceur, splash vert `#0B2E21`, palette vert `#0B2E21` / or `#B99A54`,
  polices DM Sans et Instrument Serif embarquées.

### Sécurité et vie privée

- Aucune permission `INTERNET` : l'APK n'émet aucune requête réseau.
- `FLAG_SECURE` : captures d'écran et aperçu dans les apps récentes neutralisés.
- `allowBackup="false"` avec `backup_rules.xml` et `data_extraction_rules.xml` :
  aucune sauvegarde cloud ni transfert vers un autre appareil.
- APK release signée `CN=OUSMANE KONE`, `android:debuggable` absent, aucun socket
  `webview_devtools` exposé.
- Données stockées localement (`localStorage` du WebView), fichiers `0600` dans la
  sandbox de l'application.
- Aucune injection HTML/JS : ni `dangerouslySetInnerHTML`, ni `innerHTML`, ni `eval`.

### Technique

- React 19 + TypeScript + Vite 6, emballé avec Capacitor 8 ; Android
  `compileSdk`/`targetSdk` 36, `minSdk` 24 ; build Gradle sous JDK 17.
- Polices embarquées (`@fontsource`), aucune requête externe au premier rendu.
- APK release : 4 626 404 octets, md5 `a03ac309b4b7e6c3f73a1b93d238eba9`.
- Clé de signature et identifiants (`android/keystore.properties`,
  `android/elhadj10-release.jks`) volontairement hors dépôt : à sauvegarder à part,
  sans eux aucune mise à jour ne peut être installée par-dessus l'application.
