# AutoCarnet v3.20 — Modern Cockpit Edition · Maroc

Application Android **100 % hors-ligne, sans compte, sans abonnement et respectueuse de la vie privée** (WebView + Java Natif), disponible en **Français**, **العربية / الدارجة المغربية** et **English** (mode clair & sombre).

---

## 1. Nouveautés & Fonctionnalités clés (v3.20)

### Modern Cockpit & Suivi Intelligent (100 % Données Réelles)
- **⛽ Jauge Réservoir Virtuelle SVG :** estime les litres restants, l’autonomie (`km`) et les jours restants en ville uniquement à partir de vos vrais pleins complets, appoints et consommation réelle (`L/100 km`).
- **🎯 Calculateur Km Intelligent (`Du … au …`, Cette semaine, Semaine dernière, 7j, Mois) :** interpole automatiquement vos kilomètres et estime la dépense carburant jour par jour, même lorsque vous notez le compteur tous les 2 ou 3 jours (badges transparents `🟢 Exact` / `🔵 Interpolé` / `🟠 Estimé`).
- **📈 Cockpit Hebdomadaire + Sparkline SVG + Eco-Score (/100) :** comparaison instantanée `Cette semaine vs S-1`, courbe douce des 7 derniers jours et score éco transparent basé sur vos vraies données.
- **🏙️ Séparation Ville / Quotidien vs Voyages :** tag 1 clic (`Ville` / `Voyage`), rythme quotidien médian non faussé par les longs voyages, et prévision réaliste du mois de votre prochaine vidange / pneus.
- **🧭 Relevé Compteur en 1 seconde + Trajets Habituels (1 clic) :** saisie directe depuis l’accueil + boutons appris de votre vrai rythme quotidien (ex. `Travail A/R`, `Centre-ville`) avec annulation rapide (`Undo`).
- **🅿️ Dépenses Centre-Ville en 1 clic (`Gardien 5 DH`, `Parking 10 DH`, `Lavage 30 DH`)** avec barre **Annuler (8 s)** + **rappel doux Diesel Ville (FAP / EGR)** après 21 jours sans autoroute.
- **🔔 Rappel Compteur Natif Intelligent (3 jours) :** notification Android discrète uniquement si aucun relevé n’a été saisi depuis 3 jours.

### Gestion Totale & Coût Réel (`Mon bilan`)
- **Sélection libre de période :** Ce mois · 3 mois · Année · Depuis le début · **Période personnalisée (`Du … au …`)**.
- **Coût Réel (TCO) immédiat :** `DH / mois`, `DH / jour`, `DH / km` et distance parcourue.
- **Répartition automatique Assurance / Vignette / Visite :** choix **3 mois / 6 mois / 12 mois** pour l’assurance (et 12 mois pour Vignette & Visite) avec calcul automatique par mois (`÷ 6` ou `÷ 12`).
- **Tirelire Auto (`شحال خاصني نخبي كل شهر؟`) :** montant mensuel automatique à mettre de côté pour couvrir Assurance, Vignette, Visite, Vidange, Pneus, abonnements actifs et charges fixes.
- **Prévision des 90 prochains jours** + **Graphique Donut SVG (Fixes vs Variables)** + **comparateur intelligent des stations marocaines** (`Afriquia`, `Shell`, `TotalEnergies`, `Winxo`, `Petrom`, `Ola Energy`, `Ziz`).
- **Exports complets :** PDF (mois/année), **Excel CSV (UTF-8 BOM)** pour toute période, et partage **WhatsApp**.

### Saisie Ultra-Simple, Entretien & Outils Maroc (100 % Hors-Ligne)
- **Carburant en 2 clics :** tapez juste le montant (`100 / 150 / 200 / 300 / 500 DH`) → les **litres sont calculés automatiquement**.
- **OCR hors-ligne intelligent (Tesseract LSTM)** + **Saisie vocale 🎤 & Assistant Darija/FR** (*« chhal dert had semaine »*, *« chhal dert mn 24/11 l 02/12 »*, *« 200 mazout »*).
- **Tableau d’échéances en direct :** Vidange, Pneus, Filtre gasoil, Plaquettes de freins, Assurance, Visite technique et Vignette reliés à votre dernier compteur réel (avec prise en charge de l’archive historique).
- **Mode Contrôle Routier (`👮`) avec verrouillage biométrique / PIN**, **Constat & Accident (`🚨`)**, **Amendes NARSA (`⚖️`)**, **Pass Jawaz (ADM)**, **Checklist Pré-Visite (12 points)**, **Voyants Tableau de Bord (16 SVG)**, **Parking GPS & Minuteur Anti-Sabot**, **Multi-Véhicules**, **Coffre-fort Code Radio & Clé**.
- **Cockpit Widget écran d’accueil** (compteur réel, dépenses du mois, km semaine, reste vidange, raccourcis directs) + **Sauvegarde ZIP complète** (données, photos, PDFs, trajets, multi-véhicules) + **AppLock biométrique/PIN**.

---

## 2. Architecture du Projet

```text
├── app/                     # Code Android (Java natif + WebView assets + OCR LSTM + res)
├── personal/                # Overlay édition personnelle (ma.autocarnet.radouane)
├── server/                  # Passerelle IA optionnelle (Python, 100 % facultative)
├── tests/                   # Suite complète de tests (JS, Java natif, Backup, Lock, Serveur)
├── tools/                   # Android SDK local, keystore local, clean-workspace.ps1
├── dist/                    # APKs signés prêts à installer (~8,15 Mo / ~8,66 Mo)
├── output/guide/            # Guide utilisateur PDF bilingue FR / AR-Darija (v3.20)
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
3. Installez le nouvel APK (`dist/AutoCarnet.apk` ou `dist/AutoCarnet-Radouane.apk`) → choisissez **Mettre à jour / Update**. Toutes vos opérations, photos, PDFs et réglages sont conservés intacts.
