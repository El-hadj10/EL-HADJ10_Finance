# EL-HADJ10 — Finance (projet)

Source de l'application Android. La documentation complète (installation, fonctionnalités,
sauvegardes, limites) se trouve dans le `README.md` du dossier parent, à côté de l'APK.

Pile : React 19 + TypeScript + Vite 6, emballé avec Capacitor 8 pour Android.

## Contenu

- `pages/_index.tsx` — écran principal : tableau de bord (totaux, graphique, opérations), portefeuille
  d'actions (devise par position, compte de courtage, cours saisis à la main), tontines (création,
  modification et suppression ; cotisation, durée, date, couleur et montants mensuels éditables) et
  carnet de notes.
- `pages/_index.module.css` — styles responsive (mobile < 900 px, paysage court) et retouches du thème sombre.
- `components/FlowChart.tsx` — graphique en aire en SVG natif (courbe monotone, info-bulle tactile).
- `components/TontineChart.tsx` — barres colorées des tontines (mois versés, en cours, à venir), sans dépendance.
- `components/LockScreen.tsx` — écran de verrouillage par empreinte et écran de démarrage.
- `components/{Button,Input,Badge}` — composants de base.
- `lib/biometric.ts` — pont vers le plugin natif `BiometricAuth`.
- `src/main.tsx` — point d'entrée : importe les polices locales (`@fontsource`) puis `base.css`.
- `base.css` — palette clair/sombre, typographies, variables globales.
- `android/app/src/main/java/com/elhadj10/finance/BiometricAuthPlugin.java` — invite biométrique native
  (`androidx.biometric`), repli sur le code de l'appareil.

## Données

Aucune donnée de démonstration : l'application démarre vide et n'affiche que les opérations saisies.
Tout est stocké localement dans le WebView :

- `elhadj10.finance.operations.v1` — opérations (`id, name, detail, date, amount, kind, tag`).
- `elhadj10.finance.notes.v1` — notes (`id, title, body, date, pinned`).
- `elhadj10.finance.positions.v1` — positions (`id, ticker, broker, currency, name, quantity, buyPrice, buyDate, price`).
- `elhadj10.finance.tontines.v1` — tontines (`id, name, monthly, startDate, duration, tone, amounts`), un montant par mois ; les données 2.3 sont migrées au chargement.
- `elhadj10.finance.fx.v1` — taux « 1 $ = … € » saisi à la main, utilisé pour les totaux en euros.
- `elhadj10.finance.theme` — `light` / `dark` (absente = préférence du système).

## Compilation

```bash
npm install
npm run build            # tsc -b && vite build
npx cap sync android

cd android
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64   # JDK 17 requis
export ANDROID_HOME=$HOME/Android/Sdk
./gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

L'APK release est signée avec `android/elhadj10-release.jks` (identifiants dans
`android/keystore.properties`). `./gradlew assembleDebug` reste utilisable pour déboguer le WebView.

Après toute modification de `capacitor.config.ts`, refaire `npx cap sync android` avant de compiler.

## Sécurité

- Aucune permission réseau : `INTERNET` retirée du manifeste (`tools:node="remove"`), polices locales.
- `allowBackup=false` + `res/xml/backup_rules.xml` et `data_extraction_rules.xml`.
- `FLAG_SECURE` dans `MainActivity.java` : captures d'écran et aperçu des apps récentes bloqués.
- APK release signée (clé RSA 4096) ; `android:debuggable` et le débogage WebView sont absents.
