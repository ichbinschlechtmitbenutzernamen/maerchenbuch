# Friedas Märchenbuch

Ein statisches Bilderbuch fürs iPad im Querformat. Aufgeschlagen liegt es wie ein richtiges Buch auf dem Tisch: links der Text mit einer gemalten Initiale, rechts das Bild. Umblättern geht mit dem Finger, mit einem Tipp an den Rand oder mit den Pfeiltasten.

Die Seite ist für GitHub Pages gedacht: Branch `main`, Ordner `/` (Root). Es gibt keinen Build-Schritt.

## Lokal ansehen

Im Projektordner einen kleinen Webserver starten (ein Doppelklick auf `index.html` reicht nicht, weil die Märchen per `fetch` geladen werden):

```bash
python3 -m http.server 8080
```

Dann im Browser `http://localhost:8080` öffnen. Das Fenster quer stellen, etwa 1180×820 oder 1366×1024. Zum Home-Bildschirm auf dem iPad: Teilen → „Zum Home-Bildschirm“. Die App öffnet sich ohne Safari-Leiste.

## Bedienung

- **Cover:** von rechts nach links streichen, auf das Cover tippen oder die Pfeiltaste rechts.
- **Vorwärts:** von der unteren rechten Ecke nach links streichen, rechts tippen oder `→`.
- **Zurück:** umgekehrt streichen, links tippen oder `←`. Auf der ersten aufgeschlagenen Seite schließt sich das Buch wieder.
- **Inhaltsverzeichnis:** ein Märchen antippen, dann springt das Buch dorthin.
- **Hochformat:** ein Hinweis bittet, das Gerät zu drehen.

## Ein neues Märchen hinzufügen

1. Lege einen Ordner an: `maerchen/02-kurzname/` (zweistellige Nummer, dann ein kurzer Name).
2. Darin:
   - `story.json` (Aufbau siehe unten)
   - `page-01.jpg`, `page-02.jpg`, … ein Bild pro Seite, Hochformat, am besten 3:4 (zum Beispiel 864×1152)
   - `initials/A.jpg`, `initials/B.jpg`, … quadratische Initialen auf warmem Pergament. Buchstaben, die schon in `01-mondstern/initials/` liegen, kannst du übernehmen. Für einen neuen Anfangsbuchstaben brauchst du eine eigene Datei.
3. Trag den Ordner in `maerchen/index.json` ein:

```json
{
  "title": "Friedas Märchenbuch",
  "cover": "01-mondstern/cover.jpg",
  "tales": [
    "01-mondstern",
    "02-kurzname"
  ]
}
```

`cover` ist das Titelbild des ganzen Buches (Querformat, etwa 4:3, ohne Schrift; oben im Himmel ist Platz für den Titel). Ein Eintrag darf statt eines Strings auch ein Objekt sein: `{ "folder": "02-kurzname", "title": "Optionaler Titel" }`. Fehlt `title`, gilt der Titel aus `story.json`.

Mehr ist nicht nötig. Kein Build, keine weitere Liste im Code.

### `story.json`

```json
{
  "book": "Friedas Märchenbuch",
  "title": "Titel des Märchens",
  "pages": [
    {
      "page": 1,
      "text": "Es war einmal …",
      "image_description": "Kurzer Satz für das Bild, wird als Alternativtext gelesen.",
      "initial": "E",
      "image": "page-01.jpg"
    }
  ]
}
```

Jede Seite ist eine **Doppelseite**: links der Text, rechts das Bild. Der erste Buchstabe des Textes wird durch `initials/{BUCHSTABE}.jpg` ersetzt und fließt als Drop Cap in den Absatz. Fehlt die Datei, erscheint ein schlichter goldener Buchstabe als Ersatz.

Danach baut das Buch von selbst:

1. Cover
2. Inhaltsverzeichnis
3. je Märchen eine Titelseite, dann die Doppelseiten, dann eine Seite „Ende“ mit Rückweg zum Verzeichnis

## Technik

- Reines HTML, CSS und JavaScript, alles im Repository.
- Umblättern: [StPageFlip](https://github.com/Nodlik/StPageFlip) 2.0.7 (MIT), lokal unter `vendor/page-flip/`.
- Schriften: Cormorant Infant und Fraunces, SIL Open Font License, lokal unter `fonts/` (Lizenz: `fonts/OFL.txt`).
- Keine Tracker, keine Werbung, keine externen CDNs.
- Suchmaschinen: `robots.txt` verbietet alles, zusätzlich `<meta name="robots" content="noindex, nofollow">`.
