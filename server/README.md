# Partage Moodboard — première version

Le serveur est facultatif. L’application reste utilisable sans compte pour ses projets locaux. La création propose Local ou En ligne ; ce choix ou le bouton de partage n’envoie que le projet sélectionné. Une fois partagé, **le serveur est la version officielle**. Les invités n’ont pas besoin de serveur. Les copies présentes sur leurs ordinateurs servent à la consultation et à la récupération, sans renvoi automatique d’un brouillon après une panne. Le partage n’est pas chiffré de bout en bout : l’administrateur du serveur peut lire les archives.

## Démarrer sans Docker

Node.js 22 ou plus récent est nécessaire. Le serveur utilise Nodemailer pour les invitations par e-mail. Depuis la racine des sources :

```sh
npm ci --prefix server --omit=dev
DATA_DIR=/chemin/prive/moodboard-data node server/main.mjs
```

Ouvrir `http://127.0.0.1:18930`, choisir un dossier local, puis **Paramètres → Serveur et amis → Initialiser mon serveur**. Renseigner l’adresse ci-dessus, le code du fichier `DATA_DIR/setup-token`, un nom, une adresse e-mail, un identifiant et un mot de passe d’au moins 12 caractères. Le premier compte devient administrateur et ce code est supprimé après utilisation. Aucun secret n’est écrit dans les journaux. Les autres comptes se créent uniquement sur invitation.

## Démarrer avec Docker Compose

Depuis la racine des sources (le HTML construit est inclus) :

```sh
docker compose up -d --build
docker compose exec sharing cat /data/setup-token
```

La seconde commande affiche un code privé à saisir dans le formulaire d’initialisation, jamais à publier ou à envoyer aux invités. Les données sont dans le volume nommé `projects`, les sauvegardes dans `backups`. Ne pas utiliser `docker compose down -v` pour une mise à jour : cela supprimerait ces volumes.

## Accès à distance

Configurer `PUBLIC_ORIGIN=https://moodboard.votre-domaine.example` avant le démarrage et installer un reverse proxy HTTPS vers le port local 18930. Le proxy doit conserver le header Host correspondant à PUBLIC_ORIGIN. L’écoute publiée par Compose reste sur 127.0.0.1 ; aucune modification de routeur, DNS, tunnel, VPN ou pare-feu n’est réalisée par ce paquet. Un HTTPS fonctionnel est nécessaire pour l’accès au dossier depuis le navigateur. L’accès privé par VPN est également possible, avec une adresse HTTPS appropriée.

Le HTML local et celui servi par l’hôte utilisent le même éditeur. Pour rejoindre depuis le fichier HTML, coller le lien privé dans **Paramètres → Accepter un lien et créer mon compte invité**. Depuis le lien HTTPS, le fragment d’invitation est repris dans l’interface puis retiré de l’adresse. Aucune invitation n’est acceptée par un simple GET ou par une prévisualisation du lien. Le client conserve ses projets et données de récupération localement : dossier choisi dans le DMG ou Chrome/Edge, stockage du site dans Safari/Firefox HTTPS.

## Amis, projets et retrait des accès

1. L’hôte crée un lien d’ajout en ami, valable 7 jours et une seule utilisation.
2. Le destinataire accepte le lien avec un nouveau compte ou son compte existant sur ce serveur.
3. Le propriétaire choisit un projet local et le partage sur le serveur. Être amis n’ouvre aucun projet.
4. Il invite un ami à ce projet avec un accès lecture ou modification. L’ami accepte cette seconde invitation depuis ses paramètres.
5. L’invité ouvre le projet partagé dans la même application. Il peut retirer sa liaison et créer une version locale indépendante ; celle-ci ne modifie plus le projet partagé.
6. Le propriétaire peut révoquer une invitation, retirer un accès ou arrêter le partage. Les copies déjà reçues ne peuvent pas être effacées à distance.

Les amis et les comptes sont propres à chaque serveur, sans annuaire central ni fédération entre serveurs. Il est possible de se connecter à un autre serveur ; les projets liés à un compte déconnecté restent consultables et ne sont plus modifiables tant que ce compte n’est pas reconnecté.

## Version en ligne, pannes et concurrence

Les clients 1.4 utilisent un document Yjs commun persistant sur le serveur. Ils envoient les changements après une courte pause et recherchent les autres changements toutes les secondes. Les textes partagés, les propriétés de cartes et les lignes de listes fusionnent les modifications simultanées. Les positions et attributs simples suivent la résolution de concurrence de Yjs ; un changement structurel qui violerait le format du projet est refusé en conservant la copie locale. La version officielle reste celle du serveur, même si les clients en possèdent un cache.

Les fichiers sont transmis une fois à `PUT /api/projects/:id/assets/:sha256`, puis les changements Yjs à `POST /api/projects/:id/updates`. Lecture et téléchargement restent soumis aux droits du projet. `GET /api/projects/:id/live` renvoie l’état commun ; le téléchargement d’archive matérialise le document actuel avec les originaux. Les anciennes routes PUT d’archive conservent leur contrôle de révision HTTP409 et mettent à jour ce même document, mais les anciens clients n’ont pas de coédition automatique.

Une coupure bloque les nouvelles modifications d’un projet partagé. Les changements non confirmés sont conservés en récupération et ne sont pas envoyés automatiquement à la reconnexion. Les projets personnels locaux restent modifiables hors connexion. Le cache d’un invité révoqué ne peut pas être effacé à distance.

L’état collaboratif est limité à 6 Mio encodés par projet et chaque mise à jour à 2 Mio. Les quotas comptent l’état collaboratif, les versions d’archives et les médias référencés. Il n’y a pas de curseurs distants ni de présence instantanée dans cette version.

## Stockage et sauvegardes

`state.json` contient comptes, mots de passe dérivés avec scrypt, empreintes des sessions et invitations, amitiés, droits et index de versions. Les premières versions et les écritures par les anciens clients sont des fichiers immuables dans `archives/`. Le document collaboratif actuel est dans l’index (`live`) et ses originaux immuables, vérifiés par SHA-256, dans `assets/` ; les frappes ne dupliquent pas les médias. Les mises à jour de l’index sont atomiques, sérialisées et précédées de `state.previous.json`. Un seul processus peut utiliser un dossier de données. Une panne ne doit pas déclencher de restauration automatique d’un ancien index, qui pourrait rétablir d’anciens accès.

Sauvegarde cohérente pendant que le serveur fonctionne, vers un nouveau dossier :

```sh
node server/backup.mjs /chemin/moodboard-data /autre-disque/sauvegarde-unique
```

Avec Compose :

```sh
docker compose exec sharing node server/backup.mjs /data /backups/sauvegarde-unique
```

Le script capture un index puis copie et vérifie les archives et médias immuables auxquels il fait référence, ainsi que le document collaboratif actuel contenu dans cet index. Les sessions sont expirées dans la sauvegarde. Copier ensuite cette sauvegarde sur un support distinct. Pour restaurer, arrêter le service, préserver le dossier actuel et utiliser la sauvegarde comme nouveau DATA_DIR ; les utilisateurs devront se reconnecter. Aucun planificateur de sauvegarde n’est installé automatiquement.

Limites par défaut : archive de 64 Mio, stockage de versions de 2 Gio. `MAX_ARCHIVE_MIB` et `QUOTA_MIB` permettent de les adapter au serveur (le format local reste limité à 512 Mio). Les versions ne sont pas effacées automatiquement ; un quota atteint bloque les nouveaux envois en préservant l’historique. Cette première version n’inclut ni récupération de mot de passe par courriel, ni MFA, ni interface de purge des versions. Avant une ouverture publique, qualifier le proxy HTTPS, les limites et les sauvegardes sur l’hôte concerné.

## Références techniques

- [Node.js crypto — scrypt](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback)
- [Docker Compose](https://docs.docker.com/compose/)
- [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) : les appels du fichier HTML ont l’origine `null`, autorisée sans cookies et avec un jeton Bearer. Les autres origines web étrangères sont refusées. Les connexions mémorisées restent propres au client : stockage local du navigateur pour le web, stockage chiffré du système pour le DMG. Aucun mot de passe de connexion n’est conservé.

## Invitation directe à un projet

Le propriétaire peut créer un lien privé via `POST /api/projects/:id/links`, avec un rôle `read` ou `edit`. Son jeton est conservé haché, expire après 7 jours et n’est utilisable qu’une fois. L’inscription avec ce jeton ou son acceptation explicite depuis un compte existant crée l’amitié avec le propriétaire et donne accès au seul projet visé. Ouvrir le lien par GET ne l’accepte pas. La révocation, l’arrêt du partage et le contrôle du rôle restent appliqués côté serveur. Les routes historiques d’amitié puis d’invitation séparée restent compatibles.

Les participants autorisés d’un projet peuvent voir son propriétaire et ses autres participants autorisés. Cette liste ne représente pas des connexions en direct ni une présence en ligne. Aucun projet extérieur à leurs droits n’est révélé.

## Profil et invitations par e-mail (1.3)

Paramètres est placé en bas de la barre latérale, au-dessus du profil. Le bouton du profil permet de changer le nom affiché, le pseudo de connexion, l’e-mail et la photo. L’identité interne du compte et les droits sur les projets ne changent pas. Une photo est recadrée en JPEG 256 × 256 ; les autres participants voient le nom, le pseudo et la photo, jamais l’e-mail. Les nouveaux comptes exigent un e-mail unique sur ce serveur ; les anciens comptes restent utilisables et peuvent compléter leur profil. Cette version ne vérifie pas la propriété d’une adresse e-mail et ne propose pas de réinitialisation de mot de passe par e-mail.

**Chaque serveur utilise son propre compte SMTP, sans service d’envoi central.** L’administrateur ouvre Paramètres → E-mails, indique hôte, port, TLS direct ou STARTTLS obligatoire, adresse d’expédition, identifiant et mot de passe d’application si le fournisseur l’exige. « Vérifier et enregistrer » effectue une connexion SMTP authentifiée, sans envoyer de message. Les certificats TLS sont vérifiés ; aucun mode sans chiffrement ou de contournement TLS n’est proposé. Laisser le mot de passe vide conserve celui déjà enregistré. Désactiver l’envoi supprime cette configuration.

La configuration est enregistrée uniquement dans `DATA_DIR/smtp.json` (permissions 0600), et copiée par le script de sauvegarde : protéger aussi les sauvegardes. Le mot de passe SMTP n’est jamais renvoyé au client, intégré au HTML ni écrit dans les logs. Seul l’administrateur peut modifier cette configuration. Les autres membres peuvent seulement consulter son état et l’adresse d’expédition.

Dans Partager, le propriétaire choisit un destinataire et Lecture/Modification, puis « Envoyer l’invitation ». Le serveur crée et envoie un lien à usage unique limité à ce projet, réservé à l’adresse saisie. Le lien n’est pas une invitation générale à tous les projets. L’envoi est limité à cinq invitations par minute et par propriétaire, un envoi à la fois. Le texte et le lien sont construits par le serveur, sans pièce jointe ni contenu distant. Un échec d’envoi révoque le lien et affiche une erreur ; l’interface ne prétend jamais que le destinataire a reçu un message sur la seule base d’un accusé SMTP.

Sans configuration SMTP, les invitations par lien restent disponibles. Le compte d’envoi et l’accès réseau HTTPS/VPN du destinataire sont à choisir par l’administrateur ; aucun DNS, tunnel, relais ou port n’est créé automatiquement.

## Suspendre, reprendre et gérer les autorisations

`DELETE /api/projects/:id` suspend le partage sans supprimer le contenu ; les invitations et accès invités sont retirés. Le propriétaire reprend le même projet avec `POST /api/projects/:id/resume`, puis réinvite les personnes souhaitées. Aucun accès ancien n’est restauré automatiquement. `PUT /api/projects/:id/members/:user` change Lecture/Lecture-écriture pour un membre existant ; ces routes sont réservées au propriétaire du projet.

Seul l’administrateur du serveur peut accorder à un ami la création de projets hébergés : `PUT /api/friends/:user/permissions`, corps `{"canCreateProjects":true|false}`. Les nouveaux comptes invités ne disposent pas de cette autorisation par défaut. L’accès à un projet existant reste indépendant.

Une base 1.3 est lue sans suppression des données. Le document collaboratif et les originaux séparés sont initialisés depuis l’archive actuelle au premier usage. **Ne pas rétrograder ensuite le serveur en 1.3 en réutilisant le volume actif** : cette ancienne version ne sait pas matérialiser les changements collaboratifs récents. Conserver une sauvegarde avec sa version de serveur ; tout repli doit d’abord exporter la dernière version actuelle des projets, sans restauration silencieuse d’un ancien état.

## Projets et clients web 1.5

`POST /api/projects/:id/trash` retire un projet de l’espace actif, révoque invitations et participants et garde ses données. Seul le propriétaire peut le restaurer avec `POST /api/projects/:id/restore` ; la restauration reste suspendue et ne rétablit aucun invité. Les données dans la corbeille comptent toujours dans le quota. `POST /api/projects/:id/leave` retire uniquement le participant courant et ses invitations nominatives. Les clients 1.5 conservent alors la dernière copie reçue en local, indépendamment du serveur. Une panne réseau ne simule pas ce retrait.

Le serveur sert `/manifest.webmanifest`, `/sw.js` et `/icons/icon-{192,512}.png` depuis `dist/web`. HTTPS et la racine du domaine sont nécessaires hors de localhost. Le cache du service worker exclut API, invitations et médias privés. `ALLOWED_CLIENT_ORIGINS` autorise explicitement les origines des autres clients web (séparées par des virgules), sans changer l’authentification ni les droits des projets. Par défaut seul le site du serveur et les clients locaux `Origin: null` sont autorisés ; les requêtes authentifiées utilisent un Bearer spécifique à ce serveur, sans cookies.

L’administration du serveur reste possible depuis la PWA. L’installer dans Safari ou Chrome n’installe pas Node/Docker sur cet ordinateur ; le serveur continue à être un déploiement indépendant. En local Safari/Firefox utilisent un espace de fichiers géré dans IndexedDB, exportable au même format `.moodboard`. L’effacement des données du site efface aussi cet espace ; conserver des exports indépendants.
# Public reverse proxies

Optional private observation export: set `TELEMETRY_FILE` to a private path in
the data volume. A small atomic JSON snapshot is refreshed every five seconds.
It contains HTTP payload counters and authenticated account activity expiring
after 60 seconds. It never exports tokens, passwords, email addresses, request
URLs, document names or content. Activity includes background synchronization;
it is not a foreground-presence signal. The file has no HTTP route and is not
included in project exports or coherent backups. Expose it only through a
dedicated read-only collector, never a public static directory.

By default the authentication rate limit uses the TCP peer. For a dedicated reverse
proxy, optionally set `TRUSTED_PROXY_IP` to its **exact** TCP address as seen by the
application (including the Docker bridge gateway when using a host proxy). Make
that address stable with a dedicated network. Keep the backend port bound to
loopback, inaccessible to clients and unrelated containers. Do not trust a whole
private subnet.

The proxy must **overwrite** `X-Moodboard-Client-IP` with its own connection's
remote address; never forward a client-supplied value. For Caddy, use
`header_up X-Moodboard-Client-IP {remote_host}` inside `reverse_proxy`.
Only the configured TCP peer can supply this header. A missing/invalid single IP
from that peer fails authentication with 403; other peers cannot use the header
to evade throttling. Do not enable this setting on a backend reachable directly
from clients. `ALLOWED_CLIENT_ORIGINS` remains a separate, explicit origin list.

