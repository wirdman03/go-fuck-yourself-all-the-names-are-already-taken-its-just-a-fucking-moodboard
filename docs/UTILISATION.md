## Notes et textes libres (1.5.0-beta.8)

Le bouton **Note / Texte libre** de la barre inférieure ouvre deux choix. **Note** affiche un petit titre facultatif et un corps de texte indépendant en dessous ; cliquez directement dans la grande zone pour écrire. Le titre peut rester vide sans être remplacé par un nom imposé. **Texte libre** garde une seule zone, utile pour les grandes inscriptions sans bandeau.

Le renommage dans la barre latérale change le titre d’une note et conserve son corps. Pour un texte libre, il modifie sa première ligne. Le menu contextuel d’une carte texte permet de passer d’un mode à l’autre ; le contenu est conservé.

## Renommer, sortir d’un canevas et annuler (1.5.0-beta.7)

Dans la barre latérale, utilisez le crayon ou double-cliquez sur un nom pour le modifier ; F2 fonctionne aussi sur un élément ayant le focus. Entrée valide, Échap abandonne. Le renommage d’une carte texte modifie sa première ligne et conserve le reste du texte.

Pour sortir une carte ou plusieurs cartes sélectionnées d’un canevas imbriqué, choisissez **Sortir du canevas** dans le menu contextuel. Vous pouvez également les déposer sur le canevas parent dans la barre latérale ou sur le bouton de retour. Les médias et les liens internes de la sélection sont conservés.

**⌘Z** sur Mac ou **Ctrl+Z** sur PC annule une modification du plan. **⌘⇧Z** ou **Ctrl+Y** la rétablit. Les deux boutons de la barre inférieure proposent les mêmes actions. Dans un champ texte, ces raccourcis conservent le fonctionnement habituel de l’éditeur de texte.

L’historique reste disponible pendant la session, séparément pour chaque projet (50 étapes, 8 Mio maximum par projet). Il ne remplace pas les sauvegardes. Les modifications distantes sur d’autres propriétés restent conservées. Si un autre participant a modifié la même propriété depuis votre action, l’annulation est refusée pour préserver son travail. Un rechargement remet l’historique à zéro.

## Reprendre un projet partagé (1.5.0-beta.6)

La connexion au serveur et l’état des modifications du projet sont distincts. Après une interruption, Moodboard compare la copie locale, sa dernière version confirmée et celle du serveur. Si le serveur n’a pas changé, ou s’il a déjà reçu les mêmes modifications, la synchronisation peut reprendre après une sauvegarde locale.

Si les deux versions ont changé, le projet indique « Modifications locales à reprendre ». Cliquez Reprendre le projet : l’option Conserver ma copie et ouvrir le serveur enregistre votre travail dans une copie locale indépendante puis ouvre la version en ligne. Le contenu du serveur n’est pas remplacé. Les anciennes copies locales et les médias restent conservés.

Le numéro de version est visible sous votre profil et dans Paramètres → À propos. Il identifie le client chargé sur cet appareil ; chaque application doit charger sa mise à jour séparément.

## Repères d’alignement (1.5.0-beta.5)

Quand vous déplacez une carte ou une sélection, des repères bleus apparaissent près des bords ou des centres des autres cartes. Une légère aimantation aide à les aligner. La tolérance reste identique à l’écran quel que soit le zoom. Maintenez Alt pour un déplacement entièrement libre. Les repères disparaissent quand vous relâchez la carte.

## Édition des cartes (1.5.0-beta.4)

Une carte texte possède une seule zone éditable. Cliquez dans le texte puis sur le bouton de mise en forme de la barre du bas pour choisir police, taille, couleur, gras, alignement horizontal et position verticale. Un texte vidé reste vide. Les anciens titres et descriptions sont présentés ensemble, sans perte de texte.

Cliquez sur le pourtour d’une carte pour la sélectionner. ⌘C/⌘V sur Mac ou Ctrl+C/Ctrl+V sur PC en crée une copie indépendante, avec ses piles, sous-canevas, styles, liens internes et références de médias. Cela fonctionne entre les projets du même stockage local. Entre deux installations, exportez/importez le fichier .moodboard pour transférer aussi les médias. Dans un champ texte, les raccourcis copient et collent du texte normalement.

Supprimer (ou Retour arrière sur Mac) retire la sélection. Le menu contextuel propose aussi Supprimer la sélection. Supprimer un canevas retire ses sous-canevas et cartes, tandis que les fichiers médias déjà stockés ne sont pas effacés par cette action. Les copies de secours de projet restent disponibles.

Le canevas permet des positions négatives : aucune butée à gauche ou en haut. Maintenez Maj hors d’un champ texte pour déplacer le plan avec la main, puis relâchez pour retrouver l’outil précédent. Utilisez l’outil Sélection multiple ou Ctrl/⌘ pour sélectionner plusieurs cartes.

## Version 1.5 — projets, plusieurs serveurs et application web

- **Accueil** affiche tous les projets ; **Projets** seulement ceux en local ; **En ligne** agrège les projets accessibles sur les serveurs connectés. Un filtre d’un autre onglet ne masque plus une création locale.
- **Sélectionner** permet de choisir un ou plusieurs projets puis de les supprimer après confirmation. La corbeille restaure les projets locaux ou ceux dont on est propriétaire sur le serveur. Quitter un projet invité ne supprime pas celui de son propriétaire. La corbeille conserve les fichiers et compte toujours dans le stockage ; elle n’est pas une purge définitive.
- Chaque serveur garde sa propre connexion et son catalogue. Ouvrir un projet sélectionne son serveur ; aucun jeton n’est envoyé à une autre adresse. Les sessions natives sont mémorisées chiffrées avec le trousseau système. Les sessions web sont mémorisées dans le stockage de ce navigateur : se déconnecter sur un appareil partagé.
- Chaque projet reçu en ligne possède une **copie locale synchronisée**, médias reçus compris. Une suppression ou un retrait d’accès confirmé la transforme automatiquement en projet local indépendant, sans la supprimer sur cet appareil. Une panne ou une expiration de session laisse le projet partagé en consultation en attendant la reconnexion. Les changements non confirmés sont préservés. Fichier permet aussi de créer une copie indépendante volontairement et d’exporter un `.moodboard` portable pour une clé USB, un e-mail ou une réimportation. Aucune suppression distante ne peut effacer des copies déjà reçues.
- Les paramètres gardent une taille fixe et un corps défilant. Barre de l’éditeur : titre, état, participants, Fichier, Enregistrer, Partager.

### Application web installable

`python3 scripts/build.py` produit toujours l’édition locale autonome `dist/Moodboard.html`, et aussi `dist/web/` / `dist/Moodboard-web.zip` pour un hébergement HTTPS à la racine d’un site. Le manifeste, les icônes existantes et le service worker permettent l’installation depuis Chrome ou **Safari → Fichier → Ajouter au Dock** sur Mac. Le serveur Docker sert ces fichiers lui-même. Un simple hébergement statique suffit également pour le client.

La version web peut créer des projets locaux et rejoindre **un ou plusieurs serveurs existants** ; le navigateur n’exécute pas le service Node/Docker. Un administrateur peut gérer son serveur existant depuis ce même client web.

Chrome/Edge permettent de choisir un dossier local. Safari/Firefox utilisent le stockage local de l’application dans le navigateur avec sauvegarde automatique et copie de secours ; l’interface l’explique avant de commencer. Exporter régulièrement un `.moodboard` ailleurs est nécessaire pour survivre à l’effacement des données du site, à une désinstallation ou au changement de domaine/navigateur. Les dossiers des applications natives et les stockages des navigateurs ne sont pas fusionnés automatiquement. Un fichier HTML ouvert via `file://` ne peut pas être installé comme PWA.

Le service worker ne conserve que l’interface et ses icônes. Il ne met pas les réponses API, invitations ou médias privés dans le cache HTTP. La consultation hors ligne d’un projet partagé se fait avec la dernière version déjà reçue ; les projets locaux restent modifiables.

Pour connecter la PWA hébergée sur A à un serveur B, l’administrateur de B doit autoriser **l’origine HTTPS exacte** de A dans `ALLOWED_CLIENT_ORIGINS` (origines séparées par une virgule). Cette liste n’accorde aucun droit de compte ou de projet. Les origines étrangères restent refusées par défaut ; aucune option générique `*` ni désactivation de TLS n’est ajoutée. Le client de bureau et le HTML local restent compatibles avec les serveurs autorisant déjà l’origine `null` sans cookies.

# Moodboard — local et partage auto-hébergé

Nom complet du projet : **Go Fuck Yourself, All the Names Are Already Taken. It’s Just a Fucking Moodboard.** L’application affiche **Moodboard**, avec le monogramme **MB — 01, Imbriqué doux**, choisi par son créateur. Le nom complet est accessible dans **Paramètres → À propos**. L’identité est définie dans `src/brand.json` et l’icône dans `src/brand-icon.png` ; la construction l’intègre dans le HTML, sans téléchargement externe.

Le nom est une boutade sur la difficulté à trouver un nom de projet disponible ; il ne vise aucune personne ni aucun groupe. *The name is a tongue-in-cheek rant about naming a project when every name seems taken. It is not directed at any person or group.*

Application locale autonome : un fichier HTML, un dossier de projets choisi par la personne, aucun serveur et aucun compte obligatoires. Un service facultatif permet le partage sur le serveur choisi par son utilisateur. L’interface existante (projets, canevas, piles, notes, images, documents, liens, listes, couleurs, police et placement) est conservée.

## Utiliser

1. Installer **Moodboard** depuis le paquet **Mac universel (Intel et Apple Silicon, macOS 13 minimum)** ou le paquet Windows proposé dans la release, puis ouvrir l’application. L’édition HTML reste disponible : ouvrir `dist/Moodboard.html` dans **Chrome ou Edge sur ordinateur**.
2. Au premier lancement, lire la bienvenue. Dans le navigateur, l’étape d’installation facultative précède le stockage ; elle n’apparaît pas dans une application déjà installée. Le DMG et Chrome/Edge permettent de choisir un dossier dédié, par exemple `Documents/Moodboard`. Safari HTTPS reprend automatiquement son stockage local.
3. Autoriser la lecture et l’écriture de ce dossier dans le dialogue du navigateur. L’application ne peut écrire que dans les emplacements ainsi autorisés.
4. Retrouvez les conseils d’installation dans Paramètres → À propos. Safari : Fichier → Ajouter au Dock ; Chrome : Installer lorsque le navigateur le propose.
5. Créer un projet ou utiliser **Ouvrir** pour reprendre un fichier `.moodboard`.
6. Attendre l’état **Enregistré dans le dossier de projets** avant de fermer.

Le dossier est mémorisé et se rouvre automatiquement si son autorisation est toujours valide. Le bouton **Ouvrir « nom du dossier »** apparaît seulement si une nouvelle autorisation est nécessaire ; il évite de rechercher à nouveau le dossier. Les projets de l’accueil sont relus depuis les fichiers de ce dossier. Le menu **Fichier → Ouvrir un autre dossier de projets** change d’espace sans déplacer ni effacer l’ancien.

L’application de bureau embarque son propre moteur : aucun navigateur, Node ou Docker n’est nécessaire pour ses projets locaux. Les paragraphes suivants concernent uniquement l’édition HTML.

Safari et Firefox n’exposent pas le sélecteur donnant l’écriture automatique dans un dossier choisi. La version HTTPS utilise leur stockage local. Cette possibilité ne concerne pas le fichier HTML ouvert avec file://. Il n’est pas nécessaire de lancer Python, Node, Docker ou un serveur pour utiliser le HTML.

Le raccourci est un alias vers le fichier HTML, pas une installation indépendante : garder le fichier d’origine au même endroit. Sur macOS, Safari sait ajouter des pages web au Dock, mais cette version est un fichier local et Safari ne fournit pas l’accès au dossier nécessaire à l’enregistrement automatique. Utiliser Chrome ou Edge pour le raccourci et la sauvegarde locale.

## Partage facultatif sur un serveur privé

Une seule application pour tous. À la création, choisissez **Sur cet ordinateur** ou **En ligne**. Un projet en ligne est envoyé seulement au serveur connecté, après ce choix explicite. Les projets locaux restent sur cet ordinateur. Dans **Paramètres → Serveur et amis**, on peut connecter un serveur existant, créer un compte invité avec un lien d’ajout en ami, ou initialiser son propre serveur.

Être amis ne donne aucun accès automatique aux projets. Le propriétaire choisit un projet, confirme l’envoi de ce projet et de ses médias, puis invite les amis souhaités en lecture ou en modification. Le destinataire accepte cette invitation séparée. Il n’a besoin d’aucun serveur personnel. Les liens d’amitié sont à usage unique, révocables et expirent après sept jours. Les comptes et les amis sont propres au serveur de l’hôte, sans service central obligatoire.

**Pour un projet partagé, la version officielle est celle du serveur.** Les modifications sont envoyées automatiquement avec un contrôle de révision ; les autres clients vérifient les mises à jour chaque seconde. La perte de connexion bloque les nouvelles modifications du projet partagé. Les changements non confirmés restent disponibles en récupération et ne sont pas automatiquement envoyés au retour du réseau. Une version en cache permet la consultation, tandis que les projets personnels locaux restent utilisables hors connexion.

La coédition Yjs fusionne les changements de texte, de cartes et de listes. Une modification structurelle incompatible est refusée en préservant la copie locale. Les médias sont transmis une fois et les changements partagés sont persistés ; les curseurs distants ne sont pas inclus. Un utilisateur qui a déjà reçu des fichiers peut les exporter ; le retrait d’un accès ne les efface pas à distance.

Le service Node autonome, Docker Compose, les conditions d’accès HTTPS, les limites et le script de sauvegarde cohérente sont détaillés dans [server/README.md](../server/README.md). Aucun service n’est installé ou exposé automatiquement en ouvrant le HTML. L’administrateur du serveur peut lire les projets hébergés ; il ne s’agit pas d’un chiffrement de bout en bout.

## Ce qui est enregistré

Le dossier choisi contient un fichier d’identification `.moodboard-espace.json`, puis un sous-dossier `moodboard-<nom>-<identifiant>` par projet. Chaque sous-dossier contient :

- `projet.moodboard` : le plan, ses canevas et piles, les textes, styles, couleurs, icônes, positions et tailles, ainsi que les octets des images et documents.
- `projet.secours.moodboard` : une copie indépendante et vérifiée de la version précédente. Au premier enregistrement, les deux fichiers contiennent le projet initial complet.

Les imports sont conservés sans limite de 15 Ko et sans retirer les médias lors de la fermeture. Limites de cette première version : 128 Mo par fichier, 512 Mo par archive projet, 10 000 entrées par archive, 2 000 canevas et 50 000 cartes dans l’espace. Les fichiers ne sont pas chiffrés ; les projets non partagés ne sont pas envoyés sur Internet. Les projets partagés sont transférés uniquement au serveur que la personne connecte explicitement.

L’enregistrement automatique intervient après une courte pause de saisie. `⌘S` / `Ctrl+S` force l’enregistrement du projet actif. L’indicateur de succès attend la fermeture et la relecture vérifiée des deux fichiers. L’échec d’une écriture reste visible et ne passe pas silencieusement pour une réussite.

Une mémoire de travail locale du navigateur (IndexedDB) accélère les ouvertures et conserve des brouillons et versions de récupération. Elle est interne : le dossier choisi reste l’emplacement de travail et de transport. Si un brouillon est plus récent que les fichiers du dossier après une interruption, l’application demande lequel reprendre. Un verrou et un contrôle de révision empêchent deux fenêtres de remplacer silencieusement leurs modifications.

## Images, vidéos et fichiers originaux

Le bouton **Image ou vidéo** de la barre du bas ouvre deux choix. La vidéo est ajoutée comme carte déplaçable et redimensionnable, avec titre, description, lecteur natif (lecture, pause et plein écran) et téléchargement. Elle peut être placée dans une pile ou un canevas. Les aperçus imbriqués affichent un pictogramme vidéo sans lancer de lecture automatique.

Les octets du fichier importé sont inclus dans le `.moodboard`, ses sauvegardes et, pour un projet partagé, la version envoyée au serveur. La lecture dépend des codecs du navigateur : MP4 et WebM compatibles sont conseillés ; les autres fichiers conservés restent téléchargeables même si leur lecture échoue. Aucun transcodage ni service vidéo externe n’est utilisé. La limite locale reste de 128 Mio par fichier et 512 Mio par projet ; les limites du serveur peuvent être plus basses. Le client et le serveur doivent tous deux être à jour pour reconnaître les cartes vidéo.

Un **clic droit sur une image, une vidéo ou un document importé → Télécharger le fichier original** restitue ses octets et son nom de fichier d’importation, indépendamment du titre de la carte. Cette action reste disponible en lecture seule. Dans le menu d’une sélection multiple, le téléchargement concerne le fichier sur lequel le clic droit a été fait. Les anciennes illustrations de démonstration sans fichier importé n’offrent pas cette action.

## Récupérer et transporter

- **Fichier → Restaurer une version précédente** affiche les versions locales disponibles ; la version en cours est conservée avant restauration.
- **Fichier → Télécharger une copie de secours** ou **Exporter une copie** produit un fichier portable avec ses médias.
- **Ouvrir** accepte un `.moodboard` normal ou sa copie `.secours.moodboard` et importe le projet dans le dossier actif. Un projet déjà présent propose une copie indépendante ou un remplacement explicite avec récupération possible.
- Si le fichier principal d’un projet est endommagé au démarrage, l’application propose une copie valide. Avant restauration, elle conserve le principal sous `projet.endommage-<date>.moodboard`.
- Si un fichier principal est modifié depuis une autre application pendant l’édition, l’écriture automatique s’arrête et préserve ce fichier ainsi que la dernière bonne copie de secours.

Les deux fichiers sont dans le même sous-dossier : une copie sur un autre disque ou Time Machine reste nécessaire pour couvrir la perte du disque entier.

Les anciens médias temporaires du prototype ne peuvent pas être recréés. La reprise de l’ancien aperçu conserve les plans et textes accessibles ; les pièces qui n’avaient jamais été conservées doivent être réimportées. Aucun ancien projet n’est effacé automatiquement.

## Format portable

Un `.moodboard` est une archive ZIP standard sans compression, contenant `project.json`, éventuellement `backup.json`, et les médias dans `assets/<SHA-256>`. Le format est versionné (`moodboard-local`, version 1), sans adresse `blob:` enregistrée, sans code exécutable. Les médias sont dédupliqués par contenu. La lecture vérifie les chemins, les tailles, le CRC ZIP, les SHA-256, les références des cartes et les imbrications avant de modifier l’espace courant. Le fichier peut également être inspecté par un outil ZIP ordinaire.

## Construire et vérifier

La construction utilise Python 3 et Node uniquement pour vérifier la syntaxe ; aucune dépendance à télécharger.

```sh
python3 scripts/build.py
npm ci --prefix server --omit=dev
node --test tests/core.test.cjs tests/disk.test.cjs tests/sharing.test.mjs tests/mail.test.mjs tests/collaboration.test.mjs
```

`src/editor.template.js` contient l’éditeur ; le marqueur `LOCAL_CONTROLLER` reçoit `src/local-controller.js` à la construction. `local-core.js` gère le format et les transactions ; `local-disk.js` gère les écritures et les copies vérifiées. `sharing-controller.js` gère le serveur facultatif et `server/` contient son service autonome. Les tests navigateur `tests/browser-*.js` sont exécutables avec Playwright CLI. Les dossiers de qualification contiennent uniquement des fichiers synthétiques.

Le HTML final intègre tous les scripts, styles et icônes. Sa politique de contenu autorise HTTPS et les adresses de test localhost pour le partage facultatif ; aucun projet local n’est envoyé tant qu’aucun serveur n’a été connecté ; la PWA ne télécharge que son interface pour son installation. Les tests utilisent exclusivement des utilisateurs, projets, images et documents fictifs. Aucun service privé, caméra ou média réel n’est requis par la recette.

## Références et ressources

- Accès au dossier choisi : [documentation officielle Chrome](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access).
- Transactions et validation de fin d’écriture : [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IDBTransaction/complete_event).
- Interface réimplémentée pour cet éditeur. Illustrations d’exemple issues du projet Inkadra / Last Train : référence exacte et licence AGPL-3.0 dans `vendor/inkadra-attribution.json` et `vendor/inkadra-LICENSE.txt`.
- Icônes Lucide intégrées ; licence dans `vendor/lucide-LICENSE.txt`.

Pas de publication GitHub effectuée par cette livraison.

## Licence et code source

L’application est distribuée sous **AGPL-3.0-only** ; voir `LICENSE` et `THIRD_PARTY_NOTICES.md`. Les licences tierces restent conservées. Le menu **Paramètres → À propos → Code source et licences** télécharge le code correspondant à cette version, même hors connexion. Le serveur fournit également `/source.zip`. Les projets et médias des utilisateurs ne sont pas soumis à la licence du logiciel.

## Applications de bureau

Les scripts `npm run dist:mac` et `npm run dist:win` produisent les paquets à partir de `package-lock.json`, après `npm ci` et `npm run build:web`. Le paquet Mac est universel : un seul installateur contient les moteurs Intel x86_64 et Apple Silicon arm64. Le moteur Electron est isolé : pas d’accès Node dans la page, navigation limitée à l’application embarquée, et accès aux fichiers via le sélecteur natif. Le workflow GitHub construit les artefacts sur Mac et Windows ; il ne publie rien automatiquement.

Ces premières distributions ne sont pas signées par un certificat commercial ni notariées. Le système peut demander une autorisation manuelle d’ouverture. Ne pas désactiver les protections du système. La version HTML reste utilisable pour les personnes qui préfèrent leur navigateur.

La qualification effective et les limites de plateforme figurent dans `dist/verification.json`. Une compilation d’un installateur ne constitue pas un test d’exécution sur une machine du système correspondant.

## Accès direct, glisser-déposer et connexion mémorisée (1.3)

- **Nouveau projet** propose Local ou En ligne. En ligne exige une connexion au serveur ; la boîte Partager s’ouvre après la création confirmée. Un envoi qui échoue conserve le projet local sans le présenter comme publié.
- **Enregistrer**, **Partager**, l’état du projet et les participants sont accessibles dans la barre de l’éditeur. Local est neutre ; la synchronisation confirmée est verte, l’envoi est ambre, et une perte de connexion ou un conflit est rouge. Un état vert ne représente pas la présence en ligne des participants.
- L’accueil et le filtre **En ligne** affichent les projets autorisés du compte, même avant leur première ouverture sur cet ordinateur. Les copies locales déjà liées ne sont pas affichées deux fois.
- Le bouton **Partager** montre les participants autorisés et leurs droits, permet d’inviter un ami, ou crée un lien privé de projet à usage unique. Ce dernier permet à une nouvelle personne de créer son compte, d’accepter l’amitié et de rejoindre **ce seul projet**, avec le droit choisi. Il expire après 7 jours et peut être révoqué. Les autres projets restent privés.
- Déposer plusieurs images, vidéos et documents depuis Finder ou l’explorateur les conserve avec leurs octets originaux. Le point de dépôt détermine la position, la pile ou le canevas destinataire. Les projets `.moodboard` peuvent être déposés pour être ouverts. Les dossiers complets ne sont pas importés récursivement et le dépôt est refusé en consultation.
- Dans l’application de bureau, le jeton de connexion est chiffré avec **safeStorage** et le coffre du système (Trousseau sur Mac), dans les données privées de l’application. Le mot de passe n’est pas enregistré. Après fermeture complète, le dossier autorisé et le compte sont retrouvés automatiquement tant que la session serveur reste valide (7 jours). Une session expirée demande une nouvelle authentification avec l’adresse et l’identifiant préremplis ; une simple panne conserve le jeton et réessaie automatiquement. **Déconnecter ce serveur** supprime la connexion mémorisée.
- L’édition HTML conserve le jeton dans la session de l’onglet seulement ; l’adresse et l’identifiant peuvent être mémorisés, mais le paquet générique ne stocke pas le jeton en clair pour persister une session de navigateur. Si le coffre système est indisponible, l’application ne passe pas à un stockage de secret en clair et affiche l’impossibilité de mémoriser la connexion.

La passerelle native expose seulement trois opérations de gestion de cette connexion. Elle valide l’émetteur et la structure des données ; elle ne donne aucun accès Node, chemin arbitraire ni lecture générale de fichiers à la page.

## Profil et e-mails

Paramètres se trouve en bas à gauche, au-dessus du profil. Le profil d’un compte en ligne (nom, pseudo, photo et e-mail privé) est retrouvé sur les appareils connectés au même serveur. Un nouveau compte en ligne exige un e-mail ; les comptes existants peuvent le compléter sans perdre leurs projets. Les projets locaux restent utilisables sans compte.

Chaque administrateur peut configurer **son propre compte d’envoi SMTP** dans Paramètres → E-mails, puis les propriétaires envoient les invitations depuis Partager. Sans SMTP, le partage par lien reste disponible. Voir `server/README.md` pour les paramètres, la confidentialité et les limites. Aucun compte e-mail commun n’est fourni par Moodboard.

## 1.4 — partage réversible et coédition

Le bouton d’état Local/En ligne bascule directement le stockage partagé, sans ouvrir la boîte d’invitation. Pour le propriétaire, passer en local suspend le projet sur le serveur et retire les accès et invitations invités ; la version serveur reste conservée. Remettre en ligne réactive le même projet et envoie les changements locaux, sans rétablir les anciens invités. Un invité ne peut pas réactiver le projet d’un propriétaire. Un accès retiré peut être conservé comme copie locale indépendante.

**Partager** affiche l’état du projet, la recherche parmi ses amis, une invitation en un clic et la création d’un lien pour une nouvelle personne. **Participants** permet au propriétaire de changer immédiatement Lecture/Lecture-écriture ou de retirer un accès ; le propriétaire n’est pas rétrogradable par un invité. À l’accueil, chaque carte propose une molette, un indicateur Local/En ligne et les avatars des participants autorisés.

Dans Paramètres → Amis, le propriétaire du serveur autorise séparément un ami à créer de nouveaux projets sur ce serveur. Par défaut, un compte invité peut rejoindre et modifier les seuls projets autorisés, pas créer des projets hébergés. Cette autorisation n’ouvre aucun autre projet. La suppression de l’autorisation ne détruit pas les projets qu’il possède déjà.

Les clients 1.4 utilisent **Yjs** pour fusionner les changements simultanés de texte, de propriétés de cartes et de lignes de listes. Les changements sont envoyés après une courte pause et recherchés toutes les secondes ; le serveur conserve un document commun persistant. Les fichiers originaux sont envoyés une fois et référencés par SHA-256 : chaque frappe ne recrée pas toutes les archives médias. La connexion reste nécessaire pour éditer un projet partagé. Un envoi non confirmé lors d’une coupure reste en récupération et n’est pas renvoyé automatiquement au retour. Des changements structurels incompatibles (par exemple un lien vers une carte supprimée) sont refusés sans écraser la copie de travail.

Toutes les personnes qui coéditent doivent utiliser la version 1.4 ou plus récente. Les anciennes routes d’archives restent disponibles pour les clients précédents, avec contrôle de révision ; ces clients ne bénéficient pas de la fusion collaborative. Pas de curseurs distants, de présence temps réel ou de serveur public activé par défaut.

Une adresse e-mail de profil n’autorise pas l’application à utiliser cette boîte. L’envoi automatique nécessite le compte SMTP du serveur ; le nom de l’invitant apparaît dans l’expéditeur et les réponses sont adressées à son e-mail de profil. L’adresse technique d’expédition reste celle autorisée par le compte SMTP. Sans SMTP, le lien privé peut toujours être envoyé avec n’importe quelle messagerie.

Pour modifier l’adaptateur collaboratif : `npm ci --prefix server`, puis `node scripts/build-collaboration.mjs` et `python3 scripts/build.py`. La construction vérifie le manifeste du bundle embarqué ; aucun CDN ou service de collaboration externe n’est requis.
