# AutoMatch - Tinder fuer Autos

Vergleiche zwei Autos, waehle deinen Favoriten, und das System lernt daraus dein persoenliches Auto-Profil.

## Features

- **200 Autos** mit kuratierten Daten und Kategorien
- **ELO-Algorithmus** fuer persoenliche Empfehlungen
- **Lokale Bildassets** statt langsamer Runtime-Bildsuche
- **Responsive Images** mit `src`, `srcset`, festen Dimensionen und Lazy Loading
- **SVG-Fallback** fuer fehlende Fahrzeugfotos
- **Persistentes Profil ohne Login** per `localStorage` im jeweiligen Browser
- **Sicherheitsheader** fuer Vercel ueber `vercel.json`

## Seiten

| Datei | Beschreibung |
| --- | --- |
| `index.html` | Startseite mit Filtern und gespeicherten Fortschrittshinweisen |
| `compare.html` | Vergleichsseite |
| `profile.html` | Profil, Statistiken und Empfehlungen |
| `image-credits.html` | Bildnachweise |

## Bilder

Die Website fuehrt zur Laufzeit keine Wikimedia-/Wikipedia-Bildsuche mehr aus. Fahrzeugbilder werden lokal aus `assets/cars/` geladen. Das Vorbereitungstool kann offline fuer den Build echte Commons-Kandidaten pruefen und als lokale WebP-Dateien speichern:

```bash
node tools/prepare-car-images.mjs
node tools/generate-local-car-svgs.mjs
```

Falls keine echte Datei vorbereitet ist, nutzt die Website ein lokales SVG-Asset. `generate-local-car-svgs.mjs` haelt `js/cars.js` auf die vorhandenen lokalen Assets synchron. Credits stehen in `assets/cars/credits.json` und werden auf `image-credits.html` angezeigt.

## Profil-Speicherung

Jeder Browser sieht sein eigenes Profil. Ohne Login wird nichts zwischen verschiedenen Geraeten oder Browsern synchronisiert. Wer im selben Browser zurueckkommt, sieht seinen gespeicherten Stand automatisch wieder, solange `localStorage` nicht geloescht wurde und kein privater Modus verwendet wird.

## Validierung

Wichtige Checks:

- `CARS.length === 200`
- eindeutige IDs
- alle Pflichtfelder vorhanden
- Kategorien nur aus dem erlaubten Set
- sichtbare Bilder laden lokal oder fallen lokal zurueck
- keine Runtime-Requests an Commons/Wikipedia

## Deployment

Das Projekt ist statisch und kann auf Vercel oder GitHub Pages deployed werden. Fuer Vercel sind Clean URLs, Routen und Sicherheitsheader in `vercel.json` definiert.
