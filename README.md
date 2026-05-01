# AutoMatch – Tinder für Autos

Ein „Tinder für Autos": Vergleiche zwei Autos, wähle deinen Favoriten, und das System lernt deine Vorlieben kennen und empfiehlt dir personalisierte Autos.

## Features

- **40 Autos** mit präzisen Spezifikationen
- **ELO-Algorithmus** lernt deine Vorlieben nach jedem Vergleich
- **Gefilterte Commons-Fotos** mit lokaler Wagen-Grafik als Fallback
- **Intelligente Empfehlungen** basierend auf Kategorie, PS und Preis
- **Filter** nach Karosserieform, Leistung und Preis
- **Tastatursteuerung**: ← → Pfeiltasten zum Wählen
- **Responsive Design** für Desktop und Mobile
- **Offline-fähig** mit lokalen Wagenbildern als Fallback
- **localStorage** speichert Präferenzen dauerhaft

## Seiten

| Datei | Beschreibung |
|-------|-------------|
| `index.html` | Startseite mit Filteroptionen |
| `compare.html` | Vergleichsseite (Kernfeature) |
| `profile.html` | Ergebnisse & Empfehlungen |

## Dateistruktur

```
CAR Website/
├── index.html          Startseite mit Filtern
├── compare.html        Vergleichsseite
├── profile.html        Profil & Empfehlungen
├── css/
│   └── style.css       Alle Styles (Design-System)
├── js/
│   ├── cars.js         Auto-Datenbank (40 Autos)
│   ├── engine.js       ELO-Präferenzalgorithmus
│   └── app.js          Seitencontroller
└── README.md
```

## Algorithmus

Der ELO-Algorithmus berechnet nach jedem Vergleich:

1. **ELO-Rating** pro Auto (Start: 1000) – wird nach jedem Gewinn/Verlust angepasst
2. **Kategorien-Tracking** – welche Karosserieformen werden bevorzugt?
3. **PS-Durchschnitt** – gleitender Mittelwert der bevorzugten Leistung (α=0,3)
4. **Preis-Durchschnitt** – gleitender Mittelwert des bevorzugten Preises (α=0,3)

**Match-Score** (0–99%):
- Kategorie-Übereinstimmung: 0–40 Punkte
- PS-Nähe: 0–30 Punkte
- Preis-Nähe: 0–30 Punkte
- ELO-Bonus: ±10 Punkte

## Technologien

- Reines **Vanilla JS** – keine Frameworks
- **CSS Custom Properties** für das Design-System
- **Wikimedia Commons + lokaler SVG-Renderer** mit Filter gegen Logos, Menschen und Gebäude
- **localStorage** für persistente Datenspeicherung
- **Google Fonts** (Inter)

## Deployment

Das Projekt kann direkt auf **GitHub Pages** deployed werden – keine Build-Schritte erforderlich.

## Auto-Kategorien

| Kategorie | Deutsch |
|-----------|---------|
| coupe | Coupé |
| cabrio | Cabrio |
| suv | SUV |
| sportwagen | Sportwagen |
| limousine | Limousine |
| kombi | Kombi |
| elektro | Elektro |
| van | Van |
| pickup | Pickup |
