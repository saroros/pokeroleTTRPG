# PokéTTRPG Team Builder

Web-App für unsere Pokérole-Runde: Trainer & Teams verwalten, Kämpfe tracken, würfeln.
Live: https://pokerole-ttrpg.vercel.app/

## Funktionen

- **Trainer** – Charakterbogen (Attribute, soziale Werte, Backstory), Items & Pokécoins mit Autosave, Trainer-Level.
- **Pokémon** – aus der [PokéAPI](https://pokeapi.co/) anlegen (Name oder Nr.), Team (max. 6) / Box / Friedhof,
  Typen + Schwächen/Resistenzen, Würfelwerte mit Modifikatoren, KP, Zustände, Notizen, Showdown-Export.
- **Level-up & Attacken** – „▲ Level-up“ zeigt neu lernbare Attacken (NEU-Badge); bei 4 Attacken wählt man,
  welche ersetzt wird. Andere Attacken (TM, Tutor) per Freitext.
- **Entwicklung** – mögliche Entwicklungen inkl. Bedingung („ab Lv 16“, „mit Feuerstein“…). Level, Spitzname,
  Attacken, Modifikatoren und erlittener Schaden bleiben erhalten. Regionalformen werden beibehalten.
- **Würfeln (optional)** – auf der Trainerseite sind Würfelwerte und Attacken klickbar, auf der
  Spielleitungs-Seite gibt es einen freien Würfler – falls mal keine echten Würfel da sind.
- **Kampf-Übersicht** (`/fight`) – für Spieler & Spielleitung: farbiges Trainer-Label pro Pokémon (Trainer der Spielleitung als „Gegner“), wer kämpft, wer am Zug ist, wie viele KP. Initiative per Drag & Drop oder „Nach Init sortieren“, Rundenzähler,
  „Nächster Zug“ (überspringt KO-Pokémon), KP direkt eintippen oder mit −/+ ändern, Zustände,
  aufklappbare Attacken-Übersicht. Gewürfelt wird am Tisch. Wilde Pokémon hinzufügen.
  **Status-Effekte**: Bei „Nächster Zug“ wird Schaden automatisch abgezogen (Verbrennung/Gift 2,
  schweres Gift 2, 3, 4 …). Paralyse halbiert Init und ordnet das Pokémon automatisch neu ein,
  Verbrennung −1 Würfel auf physische Attacken, Erinnerungen für Paralyse-, Aufwach- (d20 ≥ 11)
  und Auftau-Wurf. Alle Zahlen & Texte anpassbar in `lib/conditions.ts`.
  **Verteidigung**: Buttons „🛡 Def“ / „✨ SpDef“ würfeln pro Punkt einen d4 (3 = −1, 4 = −2 Schaden)
  und zeigen den Abzug direkt an.
  Die Seite aktualisiert sich alle paar Sekunden, damit alle am Tisch dasselbe sehen.
- **Handy-Ansicht** (bis 700 px) – Tab-Navigation, eine Karte pro Zeile, grosse Knöpfe, Schubladen in voller Breite;
  im Kampf wird mit ↑ ↓ statt Drag & Drop umsortiert. CSS: letzter Block in `app/globals.css`.
- **Wetter & Feld** (Kampf) – Sonne, Regen, Sandsturm, Hagel sowie Elektro-, Gras-, Nebel- und Psychofeld. Effekte
  stehen für alle sichtbar oben; Attacken-Würfel passen sich an (z. B. Sonne: Feuer +1, Wasser −1), Sandsturm/Hagel
  (2 Schaden) und Grasfeld (+1 KP) wirken automatisch zu Beginn des Zugs. „Kampf beenden“ setzt alles zurück.
  Werte anpassen: `lib/battle-env.ts`.
- **Statuswert-Stufen** (Kampf, „▼ Details“) – Atk, Def, SpAtk, SpDef, Init je −3…+3, ±1 Würfel pro Stufe
  (Attacken, Verteidigungs-d4, Init inkl. automatischer Neusortierung). Stufen enden, wenn das Pokémon den Kampf verlässt.
- **Spielleitung** (`/dm`) – alle Teams mit KP & Zuständen auf einen Blick, Pokémon direkt in den Kampf
  schicken, Teams heilen, **Geld verteilen** (an alle Spieler oder einzelne Trainer, negativ = abziehen). Eigene Trainer (Gegner, Arenaleiter, NPCs) anlegen: 🔒 erscheinen sie nur hier, nicht
  auf der Startseite und nicht in der Shop-Auswahl; per Knopf für die Spieler sichtbar machen oder wieder verstecken.
- **Shop** (`/shop`) – Trainer wählen, einkaufen; das Geld wird abgezogen, die Items landen im Inventar.
  Die Spielleitung steuert unter `/dm/shop`: Shop offen/zu, Kategorien (Bälle: Poké-, Super-, Hyper- & Meisterball; Tränke, Status-Items, TMs,
  Entwicklungs-Items, Mega-Steine, Trage-Items, Sonstiges) ein/aus, Preis für ganze Kategorien oder einzelne
  Items, eigene Items anlegen. Start-Katalog mit deutschen Namen & Bildern aus der PokéAPI (`lib/shop-catalog.ts`).
- **Pokémon-Karten** – Werte & Attacken sind eingeklappt (mit Kurzvorschau), per Klick oder „Alle aufklappen“ sichtbar; bei neu lernbaren Attacken klappt „Attacken“ automatisch auf.
- **Inventar** (Trainerseite, Button „🎒 Inventar“ fährt von rechts herein; alphabetisch je Kategorie, TMs mit Nummer wie „TM126 Donnerblitz“) – Anzahl +/🗑, Tränke & Status-Items am Pokémon anwenden (werden automatisch
  abgezogen), TMs beibringen (TMs bleiben erhalten; nur Pokémon, die die Attacke per TM lernen können),
  Items tragen lassen. Entwicklungs-Items werden beim Entwickeln verbraucht.
- **Getragenes Item & Mega** – jedes Pokémon hat einen Item-Slot. Mit passendem Mega-Stein „💎 Mega-Entwickeln“
  (auch im Kampf); „Kampf beenden“ verwandelt automatisch zurück.
- **Item-Effekte (TTRPG-Version)** – getragene Items zeigen ihren Effekt auf der Karte und im Kampf und wirken
  automatisch: Überreste (+2 KP pro Zug), Giftschleim (Gift: +2, sonst −2), Leben-Orb (+1 Schadenswürfel),
  Wahlband/-glas (+1 phys./spez.), Wahlschal (+2 Init, Reihenfolge passt sich an), Offensivweste (+1 d4 SpDef),
  Evolith (+1 d4 Def/SpDef, wenn noch entwicklungsfähig), Fokusgurt (bei vollen KP mit 1 KP überleben),
  Tsitrubeere/Sinelbeere (heilen 5/3 KP bei ≤ halben KP), Prunusbeere (heilt neuen Status sofort).
  Werte anpassen: `lib/held-effects.ts`.
- **Showdown-Export** – inkl. `@ Item`, EVs 84 überall & IVs 31; Mega-Pokémon als Basisform.

Es gibt bewusst kein Login – der Link wird nur in der Gruppe geteilt.

## Würfelregeln (siehe `lib/rules.ts`)

| Was | Regel |
| --- | --- |
| Würfelstufe eines Werts | Basiswert → Stufe 1–10 (≤40 = 1, ≤60 = 2, ≤80 = 3, ≤99 = 4, dann je +10 eine Stufe) + Modifikator |
| KP | Stufe × 5 + 10 |
| Treffer | 1d20 ≥ DC; DC = 21 − Genauigkeit/5 (abgerundet auf 10er). 20 = kritisch, 1 = Patzer |
| Schaden | (Stufe der Attacken-Power)d6. Mit Ziel wird der Typ-Multiplikator als Vorschlag verrechnet |
| Wert würfeln | (Würfelstufe)d6 |
| Verteidigung | pro Punkt Def (physisch) bzw. SpDef (speziell) ein d4: 1–2 nichts, 3 = −1, 4 = −2 Schaden |

## Technik

Next.js 16 (App Router, Server Actions) · React 19 · Prisma 7 + PostgreSQL · Zod.

```
app/
  actions/        Server Actions: trainer.ts, pokemon.ts, fight.ts, dice.ts
  components/     geteilte UI (TypeBadge, HpBar, Würfel-Buttons, Würfel-Popup …)
  trainer/[slug]/ Trainerseite (PokemonCard, EvolutionPanel, Charakterbogen …)
  fight/          Kampf-Tracker (FightBoard, FightLog)
  dm/             Spielleitung
lib/
  rules.ts        Würfelstufen, DC, KP
  pokeapi.ts      PokéAPI-Zugriff inkl. Entwicklungen
  dice.ts         Würfeln (serverseitig)
  types.ts        geteilte Typen, Labels, Typ-Farben
prisma/           Schema & Migrationen
```

Schriften: **Jersey 10** (Pixelfont) nur für Titel & grosse Zahlen (`h1–h3`, Klasse `.pixel`),
**Inter** für alles andere.

## Lokal entwickeln

```bash
npm install
# .env mit DATABASE_URL anlegen (z. B. per `vercel env pull .env`)
npx prisma migrate deploy   # Migrationen anwenden
npx prisma generate
npm run dev
```

### Neue Migrationen

Schema in `prisma/schema.prisma` ändern, dann `npx prisma migrate dev --name beschreibung`.
**Vor dem Deploy** die Migration auf der Produktions-DB ausführen: `npx prisma migrate deploy`
(mit der Produktions-`DATABASE_URL`). Migrationen möglichst additiv halten (neue Spalten mit Default),
damit die alte Version während des Deploys weiterläuft.
