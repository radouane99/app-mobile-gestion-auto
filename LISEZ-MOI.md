# AutoCarnet v3.23 (Gold Edition) — Modern Cockpit · Maroc

Application Android **100 % hors-ligne, sans compte, sans abonnement et respectueuse de la vie privée** (WebView + Java Natif), disponible en **Français**, **العربية / الدارجة المغربية** et **English** (mode clair & sombre, support RTL complet).

---

## 1. Fonctionnalités clés (v3.23 Gold Edition)

### Modern Cockpit & Suivi Intelligent (100 % Données Réelles)
- **⛽ Jauge Réservoir Virtuelle SVG :** estime les litres restants, l’autonomie (`km`) et les jours restants en ville uniquement à partir de vos vrais pleins complets, appoints et consommation réelle (`L/100 km`).
- **🎯 Calculateur Km Intelligent (`Du … au …`, Cette semaine, Semaine dernière, 7j, Mois) :** interpole automatiquement vos kilomètres et estime la dépense carburant **jour par jour**, même lorsque vous notez le compteur tous les 2 ou 3 jours (`🟢 Exact` / `🔵 Interpolé` / `🟠 Estimé`).
- **📈 Cockpit Hebdomadaire + Sparkline SVG + Eco-Score (/100) :** comparaison instantanée `Cette semaine vs S-1`, courbe douce des 7 derniers jours et score éco transparent basé sur vos vraies données.
- **📅 Calendrier Visuel Heatmap (1 → 31) :** vue mensuelle colorée (Ville vs Voyage + points Carburant & Dépenses) avec détail cliquable de chaque journée.
- **📊 Comparaison Mois vs Mois précédent :** évolution en `%` du coût réel, carburant, distance et `DH/km`.
- **🏙️ Séparation Ville / Quotidien vs Voyages :** tag 1 clic (`Ville` / `Voyage`), rythme quotidien médian non faussé par les longs voyages, et rappel doux Diesel Ville (`FAP / EGR`) après 21 jours sans autoroute.
- **🧭 Relevé Compteur en 1 seconde + Trajets Habituels (1 clic) :** saisie directe depuis l’accueil + boutons appris de votre vrai rythme quotidien avec annulation rapide (`Undo`).
- **🎛️ Accueil Personnalisable (`Personnaliser mon Accueil`) :** affichez ou masquez chaque bloc de l’écran d’accueil selon vos préférences.

### Notifications Natives Intelligentes & Direct Reply Android
- **⏰ Rappel Compteur Quotidien à votre heure choisie** (ou mode intelligent après 3 jours d’oubli) — silencieux si vous avez déjà noté votre compteur aujourd’hui, et reprogrammé automatiquement après redémarrage (`BOOT_COMPLETED`).
- **⚡ Réponse Directe (`Android Direct Reply`) + Bouton Trajet Habituel (`+XX km`) :** enregistrez votre compteur directement depuis la barre de notifications sans même ouvrir l’application !
- **🗓️ Résumé automatique du Dimanche soir (`Sunday Digest`)** + **⛽ Alerte Réservoir Estimé Bas (`< 20 %`)** + bouton **Test Direct Reply**.

### Gestion Totale, Coût Réel (`Mon bilan`) & Recherche Instantanée
- **Sélection libre de période :** Ce mois · 3 mois · Année · Depuis le début · **Période personnalisée (`Du … au …`)**.
- **Coût Réel (TCO) immédiat :** `DH / mois`, `DH / jour`, `DH / km` · répartition automatique Assurance **3 / 6 / 12 mois** (`÷ 6` ou `÷ 12`) et Vignette / Visite (`÷ 12`).
- **💰 Tirelire Auto (`شحال خاصني نخبي كل شهر؟`)** + **Prévision 90 jours** + **Donut SVG (Fixes vs Variables)**.
- **⛽ Analyse Stations & Économies Réelles :** identifie votre station la plus économique, votre fourchette min/max payée et les **DH économisés**.
- **🧮 Coût Réel d’un Trajet / Travail :** calcule le coût mensuel du trajet travail ou d’un voyage (+ péage Jawaz & partage covoiturage) avec vos vrais chiffres.
- **🔍 Recherche & Filtres par catégorie dans `Mes dépenses` :** filtrage instantané (`Carburant`, `Entretien`, `Papiers`, `Ville`, `Compteur`) avec **total en DH et Litres en direct**.
- **Exports complets :** PDF (mois/année), **Excel CSV (UTF-8 BOM)**, et partage **WhatsApp**.

### Sécurité Routière, Entretien & Outils Maroc (100 % Hors-Ligne)
- **🚨 Urgence Route (`SOS & Urgence`) :** partage de position **GPS sur WhatsApp en 1 clic**, appels directs (`19`, `177`, `15`, `5050` + numéro Assurance/Dépannage), Constat & Voyants.
- **🔧 Fiche Mécanicien Intelligente :** liste automatique des pièces à vérifier (Vidange, Pneus, Filtre gasoil, Plaquettes de freins — y compris depuis l’archive), anciens prix payés et envoi **WhatsApp**.
- **👮 Mode Contrôle Routier avec verrouillage biométrique / PIN**, **Amendes NARSA (`⚖️`)**, **Pass Jawaz (ADM)**, **Checklist Pré-Visite (12 points)**, **Voyants Tableau de Bord (16 SVG)**, **Parking GPS & Minuteur Anti-Sabot**, **Multi-Véhicules**, **Coffre-fort Code Radio & Clé**.
- **OCR hors-ligne (Tesseract LSTM)** + **Voix & Assistant Darija/FR** + **Cockpit Widget Android** + **Sauvegarde ZIP complète** + **AppLock biométrique/PIN**.

---

## 2. Architecture du Projet

```text
├── app/                     # Code Android (Java natif + WebView assets + OCR LSTM + res)
├── personal/                # Overlay édition personnelle (ma.autocarnet.radouane)
├── server/                  # Passerelle IA optionnelle (Python, 100 % facultative)
├── tests/                   # Suite complète de tests (JS, Java natif, Backup, Lock, Serveur)
├── tools/                   # Android SDK local, keystore local, clean-workspace.ps1
├── dist/                    # APKs signés prêts à installer (~8,2 Mo / ~8,7 Mo)
├── output/guide/            # Guide utilisateur PDF bilingue FR / AR-Darija (v3.23)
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
