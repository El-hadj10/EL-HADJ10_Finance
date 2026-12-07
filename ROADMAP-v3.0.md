# Feuille de route — cotations en direct (après la v3.0)

État au 07 décembre 2026 : la **v3.0.0** est livrée — personnalisation au premier lancement, 158
devises, portefeuille multi-devises, identité visuelle neutre — et les données restent hors réseau.
Le plan ci-dessous (cotations en direct) n'est **pas** dans la 3.0 : il est repoussé à une version
ultérieure, la première qui **ouvrirait le réseau**. Rien n'est commencé : ce fichier évite de
repartir de zéro le jour où on s'y met.

## Objectif

Remplacer la saisie manuelle des cours par une récupération **à la demande** des cotations
(Nvidia `NVDA`, Anthropic `ANT`) et, si possible, des taux de change vers la devise principale.

Non-objectifs : passer des ordres, streaming temps réel, compte utilisateur, synchronisation cloud.

## Décision à prendre

Choisir un fournisseur, puis créer une clé gratuite.

| Fournisseur | Gratuit | Fraîcheur annoncée | Appel direct depuis le WebView | Remarques |
|---|---|---|---|---|
| **Finnhub** | 60 appels/min | temps réel US (limité) | oui (CORS) | candidat principal ; usage personnel uniquement |
| **Twelve Data** | 800 crédits/jour, 8/min | temps réel US inclus | oui (CORS) | couvre aussi le FX → taux USD/EUR automatique |
| Alpha Vantage | 25 req/jour | fin de journée | oui | trop limité |
| FMP / Massive / Marketstack | 250/j, 5/min, 100/mois | fin de journée | oui | écartés |

Réserves constatées le 20/11/2026 :

- les offres gratuites divergent sur la fraîcheur réelle (certaines sources annoncent ~20 min de
  différé sur le plan gratuit de Finnhub) ;
- **couverture de `ANT` non confirmée** chez ces fournisseurs — à tester avec une clé avant de
  concevoir quoi que ce soit dessus ;
- le Gravity Index ne référence aucun fournisseur de données de marché (recherche revenue vide),
  la comparaison ci-dessus vient donc de sources publiques, pas d'un catalogue vérifié.

## Contraintes de sécurité

- Clé API **jamais dans l'APK ni dans le dépôt** : saisie par l'utilisateur, stockage local
  (`elhadj10.finance.quotes.v1`), effaçable. Une clé embarquée serait extractible du binaire.
- HTTPS uniquement, hôtes limités au fournisseur retenu (allowlist), aucune URL contenant la clé
  écrite dans les logs.
- `FLAG_SECURE`, `allowBackup=false`, verrou biométrique : inchangés.
- Hors ligne par défaut : le réseau ne s'active que si une clé est saisie **et** sur action explicite.

## Travaux prévus

1. **Manifeste** — `EL-HADJ10-Finance/android/app/src/main/AndroidManifest.xml` : remplacer
   `<uses-permission android:name="android.permission.INTERNET" tools:node="remove" />` par la
   permission réelle, et ajouter un `network_security_config` (cleartext interdit).
2. **Garde-fou CI** — `.github/workflows/android-release.yml`, étape `Vérifier l'APK` (~ligne 127) :
   elle refuse aujourd'hui toute APK contenant `INTERNET`. À remplacer par un contrôle d'allowlist
   d'hôtes et une vérification qu'aucune clé API en clair ne se trouve dans l'APK. Le job
   `Tableau des versions` n'a pas à bouger : il ne lit que l'API GitHub et ne compile rien.
3. **Client de cotations** — nouveau `lib/quotes.ts` : `fetch` avec timeout, cache, erreurs typées,
   aucune dépendance ajoutée. Un seul appel par actualisation (`symbols=NVDA,ANT`).
4. **Réglages** — champ de saisie de la clé, choix du fournisseur, bouton « Tester la connexion ».
5. **Portefeuille** — bouton « Actualiser les cours », horodatage de la dernière mise à jour, états
   chargement / erreur / hors ligne, repli sur le cours saisi à la main, mention de la source.
6. **Taux USD/EUR** — récupération automatique si le fournisseur l'expose (Twelve Data le fait),
   sinon le champ manuel actuel reste la référence.
7. **Documentation** — README §2 et §10 à réécrire (« aucun accès réseau » ne sera plus vrai),
   nouvelle section confidentialité (ce qui sort : symbole + clé, rien d'autre), CHANGELOG `[3.0.0]`.
8. **Version** — `3.0.0` / `versionCode 30000`, tag `v3.0.0`, release CI comme d'habitude.

## Ordre conseillé

1. tester `NVDA` et `ANT` avec une clé jetable (`curl`), noter la fraîcheur réelle ;
2. écrire `lib/quotes.ts` + les réglages, sans toucher au manifeste (donc testable seulement en web) ;
3. activer la permission et adapter le garde-fou CI **dans le même commit** ;
4. build, installation sur le S24, vérifier qu'aucune autre destination réseau n'est contactée ;
5. tag `v3.0.0`.

## Questions ouvertes

- Finnhub (temps réel, FX à confirmer) ou Twelve Data (quota plus large, FX inclus) ?
- Garder un historique des cours récupérés pour tracer la valeur du portefeuille dans le temps ?
- Clé invalide ou quota épuisé : rester silencieux ou afficher une bannière explicite ?
- Faut-il brider les actualisations (une par minute maximum) pour ne pas consommer le quota ?
