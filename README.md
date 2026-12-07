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

Im Buch liegen zwei Märchen: „Prinzessin Frieda und der verlorene Mondstern“ und „Wie Maumi zu Frieda kam“. Beide stehen im Inhaltsverzeichnis und lassen sich von dort aufschlagen.

1. Lege einen Ordner an: `maerchen/03-kurzname/` (zweistellige Nummer, dann ein kurzer Name).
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
    "02-maumi",
    "03-kurzname"
  ]
}
```

`cover` ist das Titelbild des ganzen Buches (Querformat, etwa 4:3, ohne Schrift; oben im Himmel ist Platz für den Titel). Ein Eintrag darf statt eines Strings auch ein Objekt sein: `{ "folder": "03-kurzname", "title": "Optionaler Titel" }`. Fehlt `title`, gilt der Titel aus `story.json`.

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

Jede Seite ist eine **Doppelseite**: links der Text, rechts das Bild. Der erste Buchstabe des Textes wird durch `initials/{BUCHSTABE}.jpg` ersetzt und fließt als Drop Cap in den Absatz. Beginnt der Satz mit einem Anführungszeichen oder einem Satzzeichen, bleibt dieses Zeichen in der Zeile stehen, und die Initiale nimmt den nächsten Buchstaben. Aus „Heute …“ wird so das H als Initiale und daneben „eute …“. Der Buchstabe erscheint nicht doppelt. Fehlt die Datei, erscheint ein schlichter goldener Buchstabe als Ersatz.

### Bewegtes Bild auf der rechten Seite

Statt des Standbilds kann eine Seite ein kurzes, stummes Video zeigen. Dafür gibt es zwei optionale Felder, Pfade relativ zum Märchenordner:

```json
{
  "page": 9,
  "text": "Beim letzten Ton …",
  "image_description": "Der Stern steigt in den Nachthimmel.",
  "initial": "B",
  "image": "page-09.jpg",
  "video": "videos/page-09.mp4",
  "poster": "videos/page-09-poster.jpg"
}
```

- `video` — die Datei, zum Beispiel `videos/page-09.mp4`. Ohne dieses Feld bleibt die Seite beim Standbild `image`.
- `poster` — das Standbild, solange das Video nicht läuft und während des Umblätterns. Am besten das erste Bild der Aufnahme. Fehlt es, nimmt das Buch `image`.

Lege die Dateien in `maerchen/NN-name/videos/`. Das Video soll ohne Ton sein, H.264, im Hochformat wie die Bilder (3:4) und mit `faststart` gespeichert, damit es auf dem iPad schnell anläuft. Es läuft stumm in einer Schleife, ohne Knöpfe und ohne Vollbild. Beim Blättern siehst du das Standbild; das Video spielt erst, wenn die Doppelseite liegt, und hält an, sobald du weiterblätterst. Es läuft immer nur das Video der offen liegenden Seite. Vorgeladen wird nur das Video der nächsten Doppelseite, die übrigen bleiben ungeladen. Ist „Weniger Bewegung“ eingeschaltet, bleibt das Standbild. Blockiert das iPad das automatische Abspielen (etwa im Energiesparmodus), reicht ein Tippen auf das Bild — ein Abspielknopf erscheint nicht.

Zum Nachsehen auf dem Gerät: `?debug=1` an die Adresse hängen, den Titel „Friedas Märchenbuch“ gedrückt halten, oder fünfmal darauf tippen. Die Anzeige bleibt über dem Buch, nennt die Build-Nummer und zuerst den Film der offenen Seite (`t2p1` ist Seite 1 von Märchen 2). Ein Tipp auf die Anzeige klappt die übrigen Filme auf. Es liegen immer nur der offene Film und der der nächsten Doppelseite als Video-Element im Dokument. Umblättern per Tippen geht nur am äußeren Seitenrand; auf dem Bild selbst tippen blättert nicht.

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
