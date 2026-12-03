## 1.5.0-beta.8 — Notes avec titre et contenu

- Le bouton Note / Texte libre permet de choisir une note avec petit titre facultatif et corps de texte, ou une inscription libre sans bandeau de titre.
- La zone du corps de note remplit la place disponible et reste directement cliquable, même vide.
- Le renommage latéral d’une note change uniquement son titre. Son contenu reste indépendant et enregistré.
- Les anciennes cartes ayant encore un titre et un texte les présentent séparément. Les textes libres déjà créés restent sans titre ; le menu contextuel permet d’ajouter un petit titre ou de revenir au texte libre sans perdre le contenu.
- Vérification Safari et Chrome : saisie réelle, titre effacé, annulation, sauvegarde et réouverture.

## 1.5.0-beta.7 — Hiérarchie et annulation

- Renommer les canevas, piles et cartes directement dans la barre latérale : crayon, double-clic sur le nom ou F2. Entrée valide ; Échap annule.
- Sortir une carte ou une sélection vers le canevas parent par le menu contextuel, ou la déposer sur son parent dans la barre latérale ou sur le bouton de retour.
- Annuler et rétablir les changements du plan avec les boutons et les raccourcis ⌘Z / ⌘⇧Z sur Mac, Ctrl+Z / Ctrl+Y sur PC, également dans le menu natif Mac.
- Historique de session par projet, limité à 50 étapes et à 8 Mio. Les changements distants sur d’autres propriétés sont conservés ; une annulation incompatible avec une modification concurrente est refusée.
- L’édition des champs texte garde son annulation native. Les suppressions et déplacements de groupes peuvent être annulés avec leurs références de médias.

## 1.5.0-beta.6 — Reprise du partage et repère de version

- Le blocage de modifications locales après une interruption n’est plus présenté comme une panne du serveur.
- Reprise automatique lorsque le serveur est resté identique à la dernière version confirmée, ou qu’il a déjà reçu les changements dont la confirmation a été perdue. Une copie de secours locale est écrite avant la reprise.
- Si le serveur et la copie locale ont divergé, le bouton Reprendre le projet conserve une copie locale indépendante avant d’ouvrir la version en ligne. Aucune version distante n’est remplacée par cette action.
- Le numéro de version est affiché sous le profil sur l’accueil et dans le plan, ainsi que dans À propos.
- Recette navigateur sur données fictives : interruption avant envoi, changements concurrents des deux côtés, confirmation réseau perdue et réouverture du projet.

## 1.5.0-beta.5 — Repères d’alignement

- Lignes de repère pendant le déplacement d’une carte ou d’un groupe, pour les bords et les centres horizontaux et verticaux.
- Aimantation légère dans une tolérance de quatre pixels à l’écran, adaptée au zoom ; Alt permet de déplacer sans repères ni aimantation.
- Les repères disparaissent au relâchement, à l’annulation ou au changement d’outil.
- Comprend toutes les corrections d’édition de la bêta 4 ci-dessous.

## 1.5.0-beta.4 — Édition des cartes

- Carte texte à zone unique, sans titre imposé ; titre et note des anciens projets restent affichés ensemble jusqu’à leur édition.
- Gras, taille, couleur et centrage horizontal/vertical du texte, conservés dans les sauvegardes et les aperçus.
- Déplacement et redimensionnement au-delà de l’origine du canevas, y compris vers la gauche et le haut.
- Copier/coller les cartes et sélections avec les raccourcis natifs (⌘C/⌘V sur Mac, Ctrl+C/Ctrl+V sur PC), piles et canevas imbriqués compris. Les médias restent référencés dans le stockage de l’installation ; pour un transfert entre installations, utiliser un export .moodboard.
- Suppression au clavier et par le menu ; la suppression d’un canevas retire aussi son contenu et son arborescence. L’édition de texte conserve son comportement natif.
- Maj maintenu active temporairement la main ; relâcher Maj revient à l’outil précédent. La sélection multiple reste accessible via son outil et Ctrl/⌘.
- Comptes toujours propres à chaque serveur ; aucune identité commune entre serveurs annoncée dans cette version.

# Moodboard — first downloadable beta

The same editor is provided as an offline HTML file, a desktop application and an optional self-hosted sharing service.

## 1.5.0-beta.3

- Public GitHub links for source, Mac downloads and the self-hosting guide.
- Complete Docker/HTTPS deployment example with a dedicated proxy network and explicit client-IP trust.
- Browser and desktop editions link to the same project documentation; native external links are limited to the configured repository, guide and release.

## 1.5.0-beta.2

- Received local copies can be moved to trash without reconnecting their former server. Suspended sharing and missing or already trashed remote projects no longer block local removal.
- The confirmation distinguishes local and server trash; local-only removal is available for synchronized copies. Background synchronization is excluded while deleting.
- Safari reopens its app-managed workspace automatically after onboarding. Existing browser storage is recovered even when separate onboarding metadata is absent.
- Desktop and web editions both support local work and connections to self-hosted servers. Neither requires the user to operate a server. Hosting remains a separate Node/Docker service.

## Included

- Local projects with native folder choice, automatic saving, portable archives and an independently readable previous backup.
- Free-positioned canvases, nested canvases, piles, notes, images, videos, documents, links, lists and checklists, with resizing and text styling.
- Video playback using the built-in engine/browser; original images, videos and documents can be downloaded from their context menu.
- Optional self-hosted server: accepted friendship invitations, separate project invitations, read/edit permissions, revocation, authoritative server versions and recovery of concurrent drafts.
- AGPL-3.0-only application license, preserved third-party notices and corresponding source available directly from the application.

## Desktop installation

On Intel or Apple Silicon Macs with macOS 13 or newer, open the **mac-universal** DMG and drag Moodboard to Applications. The same application contains both x86_64 and arm64 executables, including support for Intel MacBook Pro models from 2019. Open the application and choose a dedicated project folder. No browser or Node installation is required for the desktop editor.

On Windows, the setup executable installs the application and optional shortcuts; the separately named portable executable runs without installing it. Native Windows execution must be qualified on Windows before that build is promoted from experimental to supported. This compatibility update supplies the universal Mac package; the previous Windows beta remains a separate experimental download.

The initial beta.1 Mac download contained only arm64 and could not run on Intel Macs. Beta.2 corrects the packaging and makes universal Mac builds the default for future releases. Native Apple Silicon execution and Intel execution through Rosetta are qualified separately; Rosetta testing is not a physical Intel Mac test. No server migration or project conversion is required for this packaging correction.

These binaries are not commercially signed or notarized; an operating-system approval may be required. Do not disable system security protections. An unsigned build is not a notarized release.

## Server installation

The source/download package includes Docker Compose and a standalone Node service. See `server/README.md`. A real instance requires a reachable HTTPS address, storage and backups. A private VPN-hosted address is reachable only by people with access to that VPN. The package does not automatically change DNS, router rules, public tunnels or a firewall.

The installed instance is initialized by its owner using a private first-run code. Only invitees can subsequently create accounts. The server's administrator can read hosted files; no end-to-end encryption is provided.

## Scope and limits

This is a beta, not a guarantee against all failures. Shared changes use persistent Yjs collaboration; live cursors are not included. Shared editing pauses on loss of access or connectivity. Unconfirmed changes are kept for explicit recovery, not automatically replayed after a failure. User-imported media remain subject to their owners' rights and browser codec support.

The downloaded HTML edition requires Chrome or Edge for user-selected folder writes; the HTTPS PWA additionally supports browser-managed local files in Safari/Firefox. Native desktop data are separate from browser caches, but `.moodboard` archives and chosen project folders remain portable. Always let pending saves finish before switching between applications using the same folder.

## 1.3.0 beta — everyday workflows

Adds multi-file drop into canvases and piles, visible Save and Share actions, online/local creation choice, actual synchronization status and authorized participants in the editor, direct project invitation links, and remote projects on the home screen. Remembered authorized directories reopen automatically. Desktop sessions are encrypted using the OS secret store, survive full application restarts while valid, and are removed on explicit logout. Existing local archives and server projects are retained. The server update is backward compatible with the previous clients; direct project invitations require the updated client.

- Paramètres déplacé en bas de la barre latérale ; profil nom, pseudo, photo et e-mail privé.
- Nouveaux comptes avec e-mail obligatoire, anciens comptes conservés.
- Invitations par e-mail via le SMTP propre à chaque serveur, configuration administrateur, TLS vérifié, rôle/projet/destinataire limités et erreur explicite si envoi impossible. Aucun compte d’envoi configuré par défaut.

## 1.4.0 beta — partage et coédition

- Local/En ligne en un clic ; suspension et reprise du même projet, sans restaurer les invités retirés.
- Partager pour chercher/inviter ses amis et créer un lien ; Participants pour gérer les droits et retraits.
- Paramètres de projet, indicateur de stockage et avatars à l’accueil ; onglet Amis pour l’autorisation de création sur le serveur.
- Coédition Yjs persistante : textes, propriétés et listes ; fichiers originaux transmis une fois. Sauvegarde complète du document et des médias séparés.
- À propos et code source dans Paramètres. Exemples génériques. Les projets réels existants ne sont pas renommés.
- Identité de l’invitant et Reply-To personnel pour le SMTP du serveur ; le profil seul ne connecte pas une boîte e-mail.
- Accès public non activé. Mise à jour coordonnée des clients nécessaire pour la coédition ; pas de rétrogradation vers 1.3 sur un volume déjà utilisé par la coédition.

## 1.5.0 beta — projets, copies synchronisées et client web installable

- Accueil / Projets locaux / En ligne ; filtre réinitialisé ; catalogues de plusieurs serveurs et sélection du bon compte à l’ouverture.
- Sélection multiple et suppression confirmée ; corbeilles locale/serveur ; départ d’un projet invité ; restauration sans rétablir les invités.
- Copie locale synchronisée conservée automatiquement après suppression ou retrait d’accès confirmé, modifiable comme projet indépendant. Panne et expiration de session distinctes ; export/import des médias originaux.
- Fenêtre des paramètres de taille fixe ; Fichier / Enregistrer / Partager réordonnés.
- Comparaison canonique des contenus pour éviter une fausse récupération liée à l’ordre des clés internes.
- PWA avec manifeste et service worker limité à l’interface ; Safari/Firefox avec stockage local géré et export portable, Chrome/Edge avec dossier choisi. Connexions web multi-origines sur liste explicitement autorisée.
- L’installation native reste distincte de l’hébergement du serveur. L’ouverture publique du VPS nécessite sa configuration séparée.
