# AutoCarnet v3.18 — Édition Maroc · Gestion Totale de votre Voiture

Application Android **100 % hors-ligne, sans compte, sans abonnement et respectueuse de la vie privée** (WebView + Java Natif), disponible en **Français**, **العربية / الدارجة المغربية** et **English** (mode clair & sombre).

---

## 1. Fonctionnalités clés (v3.18)

### Gestion Totale & Coût Réel (`Mon bilan`)
- **Sélection libre de période :** Ce mois · 3 mois · Année · Depuis le début · **Période personnalisée (`Du … au …`)**.
- **Coût Réel (TCO) immédiat :** `DH / mois`, `DH / jour`, `DH / km` et distance parcourue.
- **Répartition automatique Assurance / Vignette / Visite :** choix **3 mois / 6 mois / 12 mois** pour l’assurance (et 12 mois pour Vignette & Visite) avec calcul automatique par mois (`÷ 6` ou `÷ 12`).
- **Tirelire Auto (`شحال خاصني نخبي كل شهر؟`) :** montant mensuel automatique à mettre de côté pour couvrir Assurance, Vignette, Visite, Vidange, Pneus et charges fixes sans surprise.
- **Prévision des 90 prochains jours :** liste automatique des prochaines échéances avec montant estimé.
- **Mبيان دائري SVG (Fixes vs Variables)** + courbe prix du carburant (`DH/L`) + **comparateur intelligent des stations marocaines** (`Afriquia`, `Shell`, `TotalEnergies`, `Winxo`, `Petrom`, `Ola Energy`, `Ziz`).
- **Exports complets :** PDF (mois/année), **Excel CSV (UTF-8 BOM)** pour toute période, et partage **WhatsApp**.

### Saisie Ultra-Simple & Automatique (Zéro jargon informatique)
- **Carburant en 2 clics :** saisissez uniquement le montant (`100 / 150 / 200 / 300 / 500 DH`) → les **litres sont calculés automatiquement** à partir du dernier prix/L de votre station.
- **OCR hors-ligne intelligent (Tesseract LSTM) :** photographiez le **compteur**, la **pompe** ou une **facture** → extraction et remplissage automatiques avec bouton de validation en 1 clic.
- **Saisie vocale 🎤 & phrase rapide Darija/FR :** dites ou tapez *« 200 mazout »* ou *« lavage 40 »* directement depuis l’accueil.
- **Charges fixes mensuelles en 1 clic :** gardien, crédit auto, abonnement GPS… validation en 1 tap chaque mois.
- **Carte Santé Voiture (🟢 / 🟠 / 🔴)** + **Tableau d’échéances en direct** (Vidange, Pneus avant/arrière, Assurance, Visite, Vignette liés au dernier compteur réel).

### Outils Pratiques Maroc (100 % Hors-Ligne)
- **Mode Contrôle Routier (`👮`) avec verrouillage d’écran biométrique / PIN** : affiche uniquement vos 5 papiers officiels (Permis, Carte grise, Assurance, Vignette, Visite) tout en cachant vos dépenses et réglages.
- **Constat & Accident (`🚨`)** : guide photo pas-à-pas + partage WhatsApp (photos incluses dans la sauvegarde ZIP).
- **Amendes & Points NARSA (`⚖️`)** : barème officiel 1re/2e/3e classe avec réductions 24h et 15 jours.
- **Pass Jawaz Autoroute (ADM)** : suivi du solde, recharges rapides et historique péages.
- **Checklist Pré-Visite Technique (12 points)** + **Simulateur Vignette DGI & Mutation Carte Grise (Barid Cash)**.
- **Voyants du Tableau de Bord (16 symboles SVG)** : Rouge (arrêt immédiat), Orange (contrôle), Info.
- **Parking GPS & Minuteur Anti-Sabot** : notifications Android natives 10 min avant expiration et à échéance.
- **Covoiturage / Partage Frais de Voyage** + **Bilan Annuel (Wrapped)** + **Multi-Véhicules** (jusqu’à 10 véhicules).
- **Coffre-fort Code Radio & Clé** + calculateur Pre-code Renault/Dacia hors-ligne (inclus dans ZIP).

### Sécurité, Sauvegardes & Natif Android
- **Sauvegarde ZIP complète** (données + toutes les photos + PDFs + coffre-fort + multi-véhicules) + sauvegarde automatique planifiée + rappel tous les 30 jours.
- **Verrouillage biométrique / PIN Android** (`AppLock` + `FLAG_SECURE`).
- **Widget écran d’accueil** + **4 App Shortcuts Android** (appui long sur l’icône : Carburant, Flash Km, Contrôle Routier, Parking).

---

## 2. Architecture du Projet

```text
├── app/                     # Code Android (Java natif + WebView assets + OCR LSTM + res)
├── personal/                # Overlay édition personnelle (ma.autocarnet.radouane)
├── server/                  # Passerelle IA optionnelle (Python, 100 % facultative)
├── tests/                   # Suite complète de tests (JS, Java natif, Backup, Lock, Serveur)
├── tools/                   # Android SDK local, keystore local, clean-workspace.ps1
├── dist/                    # APKs signés prêts à installer (~8,1 Mo / ~8,6 Mo)
├── output/guide/            # Guide utilisateur PDF bilingue FR / AR-Darija (v3.18)
├── build.ps1                # Compilation & signature dist/AutoCarnet.apk
└── build-personal.ps1       # Compilation & signature dist/AutoCarnet-Radouane.apk
```

---

## 3. Commandes Build & Tests

```powershell
# Compiler les APKs signés (v2 & v3)
.\build.ps1
.\build-personal.ps1

# Lancer tous les tests
node .\tests\js\tests-v35.cjs
.\tests\test-native.ps1
.\tests\test-backup.ps1
.\tests\test-lock.ps1
python .\tests\test-ai-server.py
```

---

## 4. Mise à jour sans perte de données
1. Dans votre AutoCarnet actuel : **⚙ Réglages → `↓ Exporter une sauvegarde`** (par sécurité).
2. **Ne désinstallez pas** l’ancienne application.
3. Installez le nouvel APK (`dist/AutoCarnet.apk` ou `dist/AutoCarnet-Radouane.apk`) → choisissez **Mettre à jour / Update**. Toutes vos opérations, photos et réglages sont conservés intactes.
