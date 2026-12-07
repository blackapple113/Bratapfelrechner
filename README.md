# Bratapfelrechner

Mobile Kasse für den Weihnachtsmarktstand. [Kasse über raw.githack öffnen](https://raw.githack.com/blackapple113/Bratapfelrechner/master/index.html)

Ein Tipp auf ein Produkt legt eine Portion auf den Bon. Zusätze gelten für die ausgewählte Portion. Das Minus auf dem Bon entfernt eine Portion. Die 10er-Karte für Bratapfelpunsch kostet 35 € und wird ohne Becherpfand verkauft.

## Deckel

1. **Deckel** antippen, Gruppennamen eingeben und **Öffnen** wählen.
2. Eine Bestellung wie gewohnt zusammenstellen. Unter **Deckel** bei der Gruppe **Bon buchen** antippen. Die Kasse ist sofort wieder frei für die nächste Bestellung. Auch Pfandrückgaben können auf den Deckel gebucht werden.
3. Zum Kassieren unter **Deckel** den Gruppennamen antippen. Jede Runde lässt sich aufklappen. Bei Bedarf den gegebenen Barbetrag eintragen und **Deckel abrechnen** wählen. Die Gruppe erscheint mit ihrer Gesamtrechnung im Verlauf.

Offene Deckel und die letzten 50 abgerechneten Bestellungen bleiben im Browser auf diesem Gerät gespeichert. Für eine Schicht dieselbe Website bzw. dieselbe lokale Datei im selben Browser verwenden. Ein gewöhnlicher Bon wird beim Buchen oder Abschließen gespeichert.

## Offline verwenden

Mit dem Download-Pfeil oben in der Kasse die **Bratapfelrechner.html** speichern und die Datei im Browser öffnen. Sie enthält Kassenlogik, Styles und Bilder und funktioniert ohne Internet. Der Download enthält die Anwendung. Offene Deckel und Verlauf gehören zum Speicher der jeweils geöffneten Kasse.

## Entwickeln und veröffentlichen

```sh
npm install
npm run build
```

Die Quellen liegen in `src/`. Der Build kompiliert Tailwind nach `dist/style.css`, erzeugt den Einstieg `index.html` für raw.githack und packt dieselben Quellen und Produktbilder in `dist/Bratapfelrechner.html`. Zum Veröffentlichen Quellen und Build-Ausgaben gemeinsam in das Repository übernehmen. Zum lokalen Testen kann das Projektverzeichnis statisch ausgeliefert werden, etwa mit `python3 -m http.server`.
