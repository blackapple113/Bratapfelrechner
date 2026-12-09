# Bratapfelrechner

Mobile Kasse für den Weihnachtsmarktstand. [Kasse über raw.githack öffnen](https://raw.githack.com/blackapple113/Bratapfelrechner/master/index.html)

Ein Tipp auf ein Produkt legt eine Portion auf den Bon. Zusätze gelten für die ausgewählte Portion. Das Minus auf dem Bon entfernt eine Portion. Die 10er-Karte für Bratapfelpunsch kostet 35 € und wird ohne Becherpfand verkauft.

Quittensaft kostet 4 € und wird wie Bratapfelpunsch mit Becherpfand sowie optional Amaretto oder Calvados verkauft. Sobald Punsch oder Quittensaft auf dem Bon steht, wählt man bei **10er-Karte** mit Minus und Plus, wie viele Getränke darüber bezahlt werden. Ein Kartenfeld deckt den jeweiligen Getränkepreis. Pfand und Zusätze werden separat berechnet. Bei unterschiedlichen Getränkepreisen werden die ältesten passenden Getränke zuerst eingelöst. Der Kartenkauf kostet ursprünglich 35 €. Die Karte und ihr Restbestand werden am Stand kontrolliert.

Bei einem Deckel kann die Karte bereits beim Buchen einer Runde oder erst bei der gemeinsamen Abrechnung eingesetzt werden. Der Verlauf zeigt die eingelösten Kartenfelder. Bereits vor dieser Änderung gebuchte Runden behalten ihren Betrag einschließlich Pfand. Dieses Pfand lässt sich bei der Abrechnung als Rückgabe abziehen.

## Deckel

1. Eine Bestellung wie gewohnt zusammenstellen. Unten **Auf Deckel** wählen. Die Vorschau zeigt den Betrag für den Deckel und das separat zu berechnende Pfand. Den Gruppennamen antippen, um die Runde ohne Pfand zu buchen. Pfandrückgaben werden separat abgerechnet.
2. Für die erste Runde einer neuen Gruppe den Namen eingeben und **Anlegen & buchen** wählen. Die Bestätigung zeigt den Betrag der Runde und den neuen Deckelstand.
3. Zum Kassieren unter **Deckel** den Gruppennamen antippen. Jede Runde zeigt das separat erfasste Pfand und lässt sich aufklappen. Auch nach der Abrechnung bleibt es pro Runde im Verlauf sichtbar. Bei Bedarf den gegebenen Barbetrag eintragen und **Deckel abrechnen** wählen. Die Gruppe erscheint mit ihrer Gesamtrechnung im Verlauf.

Offene Deckel und die letzten 50 abgerechneten Bestellungen bleiben im Browser auf diesem Gerät gespeichert. Für eine Schicht dieselbe Website bzw. dieselbe lokale Datei im selben Browser verwenden. Ein gewöhnlicher Bon wird beim Buchen oder Abschließen gespeichert.

Auf Tablets im Querformat erscheint der Verlauf neben der Kasse. In der Verlaufsspalte lässt sich **Links** oder **Rechts** auswählen. Über **Verlauf** unten in der Kasse lässt sich die Spalte aus- und wieder einblenden. Die Auswahl wird im Browser gespeichert.

## Preise einstellen

Über das Zahnrad oben lassen sich Produktpreise, Zusätze und Pfand ändern. Die Preise werden im Browser der jeweiligen Kasse gespeichert. Bereits abgeschlossene Bestellungen und gebuchte Deckelrunden behalten ihre ursprünglichen Preise. Ein noch offener Bon wird mit den neuen Preisen berechnet. Online- und Offline-Kasse verwalten ihre Einstellungen jeweils getrennt.

## Offline verwenden

In den Einstellungen **Offline-Datei herunterladen** wählen und die **Bratapfelrechner.html** speichern und die Datei im Browser öffnen. Sie enthält Kassenlogik, Styles und Bilder und funktioniert ohne Internet. Der Download enthält die Anwendung. Offene Deckel und Verlauf gehören zum Speicher der jeweils geöffneten Kasse.

## Entwickeln und veröffentlichen

```sh
npm install
npm run build
```

Die Quellen liegen in `src/`. Der Build kompiliert Tailwind nach `dist/style.css`, erzeugt den Einstieg `index.html` für raw.githack und packt dieselben Quellen und Produktbilder in `dist/Bratapfelrechner.html`. Zum Veröffentlichen Quellen und Build-Ausgaben gemeinsam in das Repository übernehmen. Zum lokalen Testen kann das Projektverzeichnis statisch ausgeliefert werden, etwa mit `python3 -m http.server`.
