# Moodboard 1.5.0-beta.4

Première bêta publique de **Go Fuck Yourself, All the Names Are Already Taken. It’s Just a Fucking Moodboard.** L’interface affiche **Moodboard · MB**.

## Télécharger

- Mac Intel et Apple Silicon, macOS 13 minimum : `Moodboard-1.5.0-beta.4-mac-universal.dmg`. Ouvrez le DMG et glissez l’application dans Applications. Cette bêta n’est pas notarialisée ; ne désactivez pas les protections du système.
- Installation sur votre serveur : `Moodboard-1.5.0-beta.4-sources-completes.zip`, avec le client construit et le [guide Docker/HTTPS](https://github.com/wirdman03/go-fuck-yourself-all-the-names-are-already-taken-its-just-a-fucking-moodboard/blob/main/docs/INSTALLATION-SERVEUR.md).
- Client web à héberger : `Moodboard-1.5.0-beta.4-web.zip`.
- HTML local pour Chrome/Edge : `Moodboard-1.5.0-beta.4.html`.
- Empreintes des fichiers : `SHA256SUMS`.

## Fonctionnalités

Projets locaux, sauvegarde automatique et copie de secours, images/vidéos/documents, notes/listes/checklists, canevas et piles, styles et déplacements, connexion à plusieurs serveurs, invitations, droits de projet et conservation des copies synchronisées reçues. Les corrections de corbeille, de stockage et de détection du mode Dock sont incluses. Le README présente des captures réalisées avec des données fictives.

Les versions Mac et web fonctionnent en local ou comme clients de serveurs. Le service de partage est une installation séparée. Les sources et licences sont publiques ; aucun compte, projet utilisateur, jeton ou paramètre d’infrastructure personnelle n’est inclus.

## Validation et limites

Le workflow reconstruit les applications depuis ce commit, exécute les 28 tests du service et vérifie les fichiers avant publication. Le paquet Mac est universel x86_64/arm64. Cette version reste une bêta. Le partage n’est pas chiffré de bout en bout ; l’administrateur du serveur peut lire les fichiers hébergés. Consultez README, RELEASE_NOTES et SECURITY avant une utilisation en production.
