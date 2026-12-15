# Eaton xComfort

Pilotez depuis Gladys vos lumières, prises et capteurs de pièce sans fil Eaton xComfort, en local, via le pont xComfort.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Eaton xComfort** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse IP du pont** : l'adresse locale de votre pont xComfort (donnez-lui une adresse fixe dans votre box) ;
- **Clé d'authentification** : la clé inscrite sur l'étiquette du pont.

Enregistrez, puis utilisez **Tester la connexion**. Tout reste sur votre réseau local : aucun compte cloud n'est utilisé.

## Utilisation

Une fois connecté, les appareils du pont apparaissent dans l'onglet **Découverte** : actionneurs de commutation (prise), variateurs (lumière avec luminosité) et pièces avec capteur de température (température, humidité). Ajoutez-les, puis utilisez-les dans vos tableaux de bord et scènes.

## Scènes et tableaux de bord

- **Déclencheur** _État du pont modifié_ : se déclenche quand le pont devient joignable ou injoignable (variable `status`).
- **Action** _Tout éteindre_ : éteint toutes les lumières et prises xComfort allumées (sortie `count`).
- **Action** _Reconnecter le pont_ : ouvre une nouvelle session.
- **Widget** _Pont xComfort_ : connexion, nombre d'appareils, appareils allumés et bouton de reconnexion.

## Limites connues

La communication avec le pont suit la documentation communautaire du protocole xComfort et n'a pas encore été validée sur du matériel réel : signalez tout problème. Les volets et le chauffage ne sont pas encore gérés.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-eaton-xcomfort/issues).
