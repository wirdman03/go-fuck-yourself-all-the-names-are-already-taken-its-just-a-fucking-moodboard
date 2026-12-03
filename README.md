# Moodboard · MB

<!-- PUBLIC_LINKS -->
[GitHub](https://github.com/wirdman03/go-fuck-yourself-all-the-names-are-already-taken-its-just-a-fucking-moodboard) · [Téléchargements Mac et sources](https://github.com/wirdman03/go-fuck-yourself-all-the-names-are-already-taken-its-just-a-fucking-moodboard/releases/tag/v1.5.0-beta.3) · [Installer son serveur](https://github.com/wirdman03/go-fuck-yourself-all-the-names-are-already-taken-its-just-a-fucking-moodboard/blob/main/docs/INSTALLATION-SERVEUR.md)
<!-- /PUBLIC_LINKS -->

Un moodboard libre pour organiser ses idées : images, vidéos, documents, notes, liens, listes, checklists, piles et canevas imbriqués.

**Utilisez-le seul sur votre ordinateur, ou partagez certains projets sur votre propre serveur.** Les applications Mac et web permettent toutes deux le travail local et la connexion à plusieurs serveurs. Aucun serveur personnel n’est nécessaire pour rejoindre un projet partagé.

## Un aperçu

![Un canevas Moodboard avec images, notes, checklist et palette de couleurs](docs/images/canevas.png)

Disposez vos idées librement sur un canevas et regroupez les cartes en piles.

![L’accueil Moodboard avec trois projets locaux](docs/images/accueil.png)

Retrouvez vos projets sur l’accueil ; les onglets séparent les projets locaux et ceux de vos serveurs.

*Captures de l’application avec des projets fictifs. Visuels de démonstration originaux générés par IA : céramique, paysage et composition graphique. Aucune donnée utilisateur réelle n’est montrée.*

## Relier les cartes et imbriquer des canevas

Les cartes ne servent pas seulement à stocker des images. **Reliez-les** pour organiser une idée, montrer des associations ou construire un parcours visuel : choisissez l’outil **Relier deux cartes** dans la barre du bas, puis cliquez sur les deux cartes à connecter.

Un **canevas peut contenir d’autres canevas**. Gardez une vue d’ensemble du projet, puis ouvrez un canevas pour disposer librement ses détails. Sa carte affiche un aperçu du plan qu’il contient ; double-cliquez dessus ou utilisez son bouton d’ouverture pour entrer dans ce plan. La barre latérale permet de retrouver la même hiérarchie.

Une **pile** regroupe également les cartes, mais les range automatiquement en colonnes. Vous pouvez ainsi combiner les liens, les canevas libres et les piles dans le même projet.

![Deux liens entre les cartes et un canevas contenant un autre canevas](docs/images/liens-et-canevas.png)

Dans cet exemple fictif, une intention est reliée à une planche de matières, puis à une décision. La planche contient elle-même un canevas « Détails & choix ».

## Télécharger et commencer

- **Mac Intel ou Apple Silicon** : ouvrez l’onglet **Releases** de ce dépôt et téléchargez le fichier `Moodboard-1.5.0-beta.3-mac-universal.dmg`. macOS 13 minimum. Ouvrez le DMG puis glissez Moodboard dans Applications.
- **Safari ou Chrome** : ouvrez l’adresse HTTPS de votre serveur ou celle de la personne qui vous invite. Safari sur Mac : **Fichier → Ajouter au Dock**. Chrome propose **Installer** lorsqu’il reconnaît l’application.
- **HTML local** : le fichier `dist/Moodboard.html` fonctionne hors ligne dans Chrome ou Edge.
- **Installer son serveur** : suivez le [guide complet Docker + HTTPS](docs/INSTALLATION-SERVEUR.md). L’installation du client ne crée pas automatiquement un serveur.

Les téléchargements et leurs sommes SHA-256 sont fournis dans Releases. Cette bêta Mac n’est pas notarialisée ; ne désactivez pas les protections de votre système. Les builds Windows restent expérimentaux tant qu’ils n’ont pas été vérifiés sur Windows.

## Ce que vous pouvez faire

- Créer des projets, déplacer et redimensionner les cartes, sélectionner plusieurs éléments et les aligner.
- Relier des cartes entre elles pour organiser des idées et afficher leurs associations.
- Imbriquer des canevas dans d’autres canevas, avec aperçu du plan et navigation dans la hiérarchie.
- Ranger dans des piles, ouvrir des canevas, personnaliser les icônes, couleurs et textes.
- Importer des images, vidéos et documents et télécharger leurs fichiers originaux.
- Enregistrer automatiquement, retrouver une copie de secours, exporter un projet portable `.moodboard`.
- Rejoindre plusieurs serveurs, inviter des participants et choisir Lecture ou Modification.
- Conserver la dernière copie synchronisée reçue si un partage est retiré ; les fichiers déjà téléchargés restent sur votre appareil.

## Stockage et collaboration

Les projets locaux restent sur l’appareil. L’application Mac utilise le dossier choisi. Safari utilise le stockage du site ; effacer les données du site ou désinstaller sa web app peut supprimer ses projets locaux. Exportez une copie indépendante pour les conserver ailleurs. Safari, l’application du Dock et le DMG ne fusionnent pas automatiquement leurs espaces locaux.

Sur un projet partagé, le serveur héberge la version commune. Une panne laisse la dernière copie reçue en consultation ; les modifications non confirmées sont préservées pour récupération. Les projets locaux indépendants restent modifiables. Un retrait d’accès confirmé conserve la copie reçue comme projet local. L’administrateur du serveur peut lire les fichiers hébergés : ce service n’est pas chiffré de bout en bout.

## Documentation

- [Installer sur son serveur, HTTPS, premier compte, sauvegarde et restauration](docs/INSTALLATION-SERVEUR.md)
- [Utilisation et détails des formats](docs/UTILISATION.md)
- [Référence technique du serveur et SMTP](server/README.md)
- [Construire les versions et publier une release](docs/PUBLICATION.md)
- [Versions et limites](RELEASE_NOTES.md)
- [Sécurité](SECURITY.md)
- [Licences des ressources tierces](THIRD_PARTY_NOTICES.md)

## Développer

Node.js 22 ou plus récent et Python 3 sont nécessaires pour reconstruire le client. Les bibliothèques du navigateur sont fournies dans `vendor/`.

```sh
npm ci --prefix server
python3 scripts/build.py
npm test
```

Pour la version Mac, installez également les dépendances de la racine avec `npm ci`, puis utilisez `npm run dist:mac` sur un Mac. Le paquet généré est universel.

## Licence et nom

Logiciel libre **AGPL-3.0-only**. Les contenus des utilisateurs restent leur propriété. Les ressources tierces conservent leurs licences et leurs attributions.

Nom complet : **Go Fuck Yourself, All the Names Are Already Taken. It’s Just a Fucking Moodboard.** C’est une boutade sur les noms de projets déjà pris, sans viser une personne ou un groupe. L’interface affiche simplement **Moodboard · MB**.
