# Eaton xComfort

Steuern Sie Ihre kabellosen Eaton xComfort Lichter, Schalter und Raumsensoren lokal über die xComfort Bridge in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Eaton xComfort** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **IP-Adresse der Bridge**: die lokale Adresse Ihrer xComfort Bridge (vergeben Sie ihr im Router eine feste Adresse);
- **Authentifizierungsschlüssel**: der Schlüssel auf dem Etikett der Bridge.

Speichern Sie und nutzen Sie dann **Verbindung testen**. Alles bleibt in Ihrem lokalen Netzwerk: es wird kein Cloud-Konto verwendet.

## Nutzung

Nach der Verbindung erscheinen die Geräte der Bridge im Tab **Entdeckung**: Schaltaktoren (Schalter), Dimmer (Licht mit Helligkeit) und Räume mit Temperatursensor (Temperatur, Luftfeuchtigkeit). Fügen Sie sie hinzu und nutzen Sie sie in Dashboards und Szenen.

## Szenen und Dashboards

- **Auslöser** _Bridge-Status geändert_: wird ausgelöst, wenn die Bridge erreichbar oder nicht mehr erreichbar wird (Variable `status`).
- **Aktion** _Alles ausschalten_: schaltet alle eingeschalteten xComfort-Lichter und -Schalter aus (Ausgabe `count`).
- **Aktion** _Bridge neu verbinden_: öffnet eine neue Sitzung.
- **Widget** _xComfort Bridge_: Verbindung, Anzahl der Geräte, eingeschaltete Geräte und eine Schaltfläche zum Neuverbinden.

## Bekannte Einschränkungen

Die Kommunikation mit der Bridge folgt der Community-Dokumentation des xComfort-Protokolls und wurde noch nicht auf echter Hardware geprüft: bitte melden Sie jedes Problem. Rollläden und Heizung werden noch nicht unterstützt.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-eaton-xcomfort/issues).
