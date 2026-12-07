# Personnalisation — EL-HADJ10 Finance 3.0

*Guide de l'accueil, du profil et des devises. Dernière mise à jour : 07/12/2026.*

L'application n'est plus liée à un nom : au premier lancement, elle demande à son utilisateur qui il
est, comment il veut appeler son espace et dans quelle monnaie il tient ses comptes. Tout reste sur le
téléphone — aucune requête réseau, aucun compte, aucun serveur.

---

## 1. Ce que l'accueil demande

L'accueil se présente en deux étapes, dans un écran émeraude et or qui reprend l'identité de
l'application.

### Étape 1 — vous

| Champ | Obligatoire | Usage |
|---|---|---|
| **Votre nom** | oui | Salutation du tableau de bord (« Bonjour Awa »), avatar à initiales, pied de page, barre latérale |
| **Nom de l'application** | oui (prérempli) | Barre latérale, barre supérieure, fil d'Ariane, titre de l'onglet et pied de page |
| **Votre devise personnelle** | non | Phrase affichée dans l'encadré « Votre devise » de la barre latérale (par défaut : « Votre argent, votre cap. ») |

Si le nom de l'application est laissé vide, il est déduit du prénom (« Awa » → « Awa Finance »).

### Étape 2 — votre monnaie

- **158 devises ISO 4217** proposées, triées par nom français.
- Recherche par **nom**, **code** ou **symbole** (« naira », « NGN », « ₦ »).
- Raccourcis pour les plus courantes : franc CFA (BCEAO et BEAC), euro, dollar, livre, naira, cedi,
  dirham, shilling, rand, dollar canadien, yuan, yen, roupie, dirham des Émirats, riyal, réal, franc
  suisse, dollar australien, dinar algérien, dinar tunisien, livre égyptienne, livre turque, rouble,
  peso mexicain, roupie indonésienne, roupie pakistanaise.
- Aperçu immédiat du rendu (« 1 250 000 FCFA », « 48,50 € », « 1 200 $ »).
- La liste vient d'`Intl.supportedValuesOf("currency")` et d'`Intl.DisplayNames` : elle suit le moteur
  du WebView. Un repli statique de 148 codes couvre les moteurs anciens.

Le bouton **« Entrer dans mon espace »** enregistre le profil et affiche l'application. Le profil
n'est jamais envoyé nulle part.

---

## 2. Modifier le profil plus tard

Deux accès, partout dans l'application :

- l'**icône réglages** (⚙) de la barre supérieure ;
- l'**avatar** (initiales) en haut à droite, ou la carte utilisateur en bas de la barre latérale.

La fenêtre « Personnaliser l'espace » permet de changer le nom, le nom de l'application, la devise
personnelle et la **devise principale**. Le changement de devise reformate immédiatement tous les
montants de l'interface ; **aucune valeur stockée n'est convertie ni réécrite** — c'est un changement
d'affichage, pas une opération de change.

---

## 3. Où la devise apparaît

- Cartes de trésorerie, revenus, dépenses, résultat net ;
- flux financiers et répartition des dépenses ;
- tableau des opérations et formulaire « Montant (…) » ;
- portefeuille : valeur, coût investi, plus-value, cours et saisies ;
- tontines : cotisation mensuelle, totaux versés/restants, graphique et grille des mois ;
- libellés d'accessibilité (« Cotisation mensuelle en … »).

Le formatage utilise les séparateurs français et le nombre de décimales de la devise (0 pour le franc
CFA, 2 pour l'euro ou le dollar, 3 pour le dinar koweïtien). Le symbole vient d'`Intl` en mode
`narrowSymbol` ; à défaut, le code ISO s'affiche (par exemple `KWD`, `MAD`, `CHF`), ce qui reste
lisible et sans ambiguïté.

---

## 4. Portefeuille multi-devises

Chaque position porte sa propre devise et, si elle diffère de la devise principale, son **taux de
conversion** :

```
1 USD = 0,92 EUR      → 2 × 165 USD = 303,60 €
1 USD = 600 XOF       → 2 × 165 USD = 198 000 FCFA
```

- Le taux est saisi à la main, position par position ; aucun cours n'est téléchargé.
- Une position dans la devise principale n'affiche pas de champ de taux.
- Les positions créées avant la 3.0 (devise `USD`, sans taux) utilisent l'ancien taux
  `elhadj10.finance.fx.v1` pour ne pas changer les valeurs affichées ; le modifier une fois dans la
  fiche de la position inscrit son taux propre.

---

## 5. Stockage et migration

| Clé | Contenu |
|---|---|
| `elhadj10.finance.profile.v1` | `{ name, appName, currency, tagline, createdAt }` |
| `elhadj10.finance.operations.v1` | opérations (inchangé) |
| `elhadj10.finance.notes.v1` | notes (inchangé) |
| `elhadj10.finance.positions.v1` | positions, avec `currency` (ISO) et `fx` facultatif |
| `elhadj10.finance.tontines.v1` | tontines (inchangé) |
| `elhadj10.finance.fx.v1` | ancien taux USD → EUR, conservé pour les positions antérieures |
| `elhadj10.finance.theme` | thème clair/sombre (inchangé) |

**Migration depuis la 2.4** : les clés existantes sont relues telles quelles. Le profil étant nouveau,
l'utilisateur existant passe une fois par l'accueil et choisit sa devise ; il doit choisir celle qui
correspond aux montants déjà saisis, car aucune conversion rétroactive n'est appliquée. Les tontines
ASSETOU et BINTOU déjà enregistrées restent visibles (elles ne sont plus recréées par défaut sur une
installation neuve).

---

## 6. Vérifications faites pour la 3.0

- **33 contrôles d'interface** dans un vrai Chromium (CDP) : accueil en deux étapes, recherche de
  devise, profil, opération en naira, rechargement, changement de devise (yen), thème sombre,
  création de tontine, position USD convertie, mobile 390 × 844 sans débordement, injection HTML
  neutralisée, migration 2.4, aucune exception ni erreur console, aucune requête externe.
- **158 devises** : noms et symboles vérifiés par `Intl` ; échantillon affiché dans l'app (XOF, XAF,
  KWD, BHD, JPY, USD, EUR, GBP, NGN, LAK, PGK, VND, MAD, KES, BRL, INR, AED, CHF).
- **Build** : `tsc -b` + Vite propres ; APK release signée 3,9 Mo, `versionCode 30000`,
  `versionName 3.0.0`, signature `CN=OUSMANE KONE`, permission `INTERNET` toujours absente.
- **Traces** : aucun « EL-HADJ10 », « EH10 » ou nom personnel dans le JavaScript ni dans le HTML
  embarqués ; le bandeau, l'icône et l'écran de démarrage sont neutres.

---

## 7. Limites connues

- La devise est un choix d'affichage : changer de devise ne convertit pas les montants historiques.
- Pas de taux de change automatique ; chaque position étrangère a son taux saisi à la main.
- Les icônes de l'application sont neutralisées, mais le nom du paquet reste `com.elhadj10.finance`
  (le changer casserait les mises à jour et effacerait les données).
- Sur un WebView très ancien sans `Intl.DisplayNames`, les devises s'affichent par leur code ISO.
