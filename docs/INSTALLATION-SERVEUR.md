# Installer Moodboard sur votre serveur

Ce guide installe le service de partage et la version web. Les participants peuvent utiliser le web, l’application du Dock ou le DMG ; seul l’hôte installe ce service. Chaque serveur possède ses comptes, ses invitations et ses projets. Aucun service central ni abonnement Moodboard n’est nécessaire.

## 1. Choisir l’installation

| Besoin | Installation |
| --- | --- |
| Travailler seul en local | DMG ou client web ; aucun serveur |
| Rejoindre un projet | Client et invitation ; aucun serveur personnel |
| Héberger à plusieurs chez soi ou sur un VPS | Service Docker ci-dessous, stockage et HTTPS |

Prévoyez Docker avec Compose v2, un serveur Linux compatible, de la place pour vos médias et leurs sauvegardes, et un nom de domaine pointant vers ce serveur. Le quota initial est de 2 Gio, ajustable. Un accès privé par VPN est aussi possible ; dans ce cas, chaque invité doit pouvoir joindre l’adresse choisie.

## 2. Récupérer le projet

Sur GitHub, ouvrez **Releases** et téléchargez l’archive de sources complètes de la version souhaitée. Décompressez-la et placez-vous dans son dossier `moodboard`. Elle contient le client construit, le service et les configurations Docker. Ne copiez aucun dossier de données ou projet d’une autre personne.

Vous pouvez aussi cloner le dépôt. Si `dist/Moodboard.html` est absent, reconstruisez les fichiers avec Node.js 22+ et Python 3 :

```sh
npm ci --prefix server
python3 scripts/build.py
```

## 3. Configurer l’adresse et le quota

```sh
cp .env.example .env
```

Éditez `.env` avec vos propres valeurs :

```dotenv
PUBLIC_ORIGIN=https://moodboard.example.org
MOODBOARD_VERSION=1.5.0-beta.3
MAX_ARCHIVE_MIB=64
QUOTA_MIB=10240
ALLOWED_CLIENT_ORIGINS=
```

Remplacez `moodboard.example.org` par votre vrai nom de domaine. `PUBLIC_ORIGIN` est l’adresse HTTPS complète, sans chemin, utilisée par les invités. Le quota de cet exemple est de 10 Gio ; il peut être augmenté plus tard en modifiant la valeur puis en recréant seulement ce service. Une archive envoyée au serveur est limitée ici à 64 Mio.

Créez l’enregistrement DNS vers votre serveur. Pour cette configuration directe, n’intercalez pas un autre proxy ou CDN sans adapter la chaîne de confiance. Autorisez les ports TCP 80 et 443 vers Caddy. Ne publiez aucun port de l’application, de données ou d’administration. Si ces ports sont déjà utilisés par un proxy sur votre serveur, utilisez plutôt la variante de la section suivante.

## 4. Démarrer Docker avec HTTPS

Depuis la racine du projet :

```sh
docker compose --env-file .env -f deploy/compose.https.yaml config --quiet
docker compose --env-file .env -f deploy/compose.https.yaml up -d --build
docker compose --env-file .env -f deploy/compose.https.yaml ps
```

Caddy obtient et renouvelle le certificat quand le domaine et les ports sont joignables. Seul Caddy expose des ports ; Moodboard reste sur le réseau Docker dédié. Le proxy écrase l’adresse client fournie par le visiteur, et l’application ne fait confiance qu’à son IP fixe. Ce paramétrage évite que tous les utilisateurs partagent le même compteur de tentatives de connexion.

Le réseau d’exemple utilise `172.30.73.0/24`. S’il est déjà utilisé sur votre hôte, choisissez un autre sous-réseau et modifiez ensemble les deux IP et `TRUSTED_PROXY_IP` dans `deploy/compose.https.yaml`.

Pour diagnostiquer un démarrage :

```sh
docker compose --env-file .env -f deploy/compose.https.yaml logs --tail 80 sharing proxy
```

### Si vous avez déjà un proxy HTTPS

Utilisez le `compose.yaml` de la racine, qui publie uniquement `127.0.0.1:18930`. Le proxy existant doit conserver le Host public, Origin, Authorization, les méthodes et les chemins. La référence [server/README.md](../server/README.md#public-reverse-proxies) détaille la validation de l’adresse client. Ne donnez confiance ni à toute une plage privée ni à un en-tête fourni par Internet. Le mode Docker + Caddy ci-dessus configure ces paramètres pour un nouveau serveur dédié.

## 5. Créer le premier compte

```sh
docker compose --env-file .env -f deploy/compose.https.yaml exec sharing cat /data/setup-token
```

Ce code est privé. Ouvrez votre adresse HTTPS, puis **Paramètres → Connexion → Initialiser mon serveur**. Saisissez l’adresse, le code, votre nom, votre e-mail, votre pseudo et votre mot de passe personnel d’au moins 12 caractères. Le code devient inutilisable après la création du premier compte. Ne créez pas un compte public de démonstration sur cette installation.

Si le fichier n’existe plus et qu’un compte a déjà été créé, utilisez **Me connecter** avec ce compte. Il n’est pas nécessaire de réinitialiser le serveur.

## 6. Inviter des personnes

Créez un projet en ligne ou mettez un projet local en ligne. Ouvrez **Partager**, choisissez un ami ou créez un lien d’invitation limité au projet, puis choisissez Lecture ou Modification. Chaque personne utilise son propre compte. Être ami ne donne pas accès automatiquement à tous les projets.

Pour les e-mails automatiques, l’administrateur configure le compte SMTP de son serveur dans **Paramètres → E-mails**. Sans SMTP, le lien d’invitation reste utilisable. Renseigner un e-mail de profil seul ne donne pas à l’application le droit d’envoyer des e-mails avec ce compte.

Un client web hébergé sur un autre domaine doit être autorisé par son origine HTTPS exacte dans `ALLOWED_CLIENT_ORIGINS`. Ce réglage ne remplace ni la connexion ni les droits sur les projets.

## 7. Préserver les données

Les volumes `projects`, `backups`, `caddy_data` et `caddy_config` sont propres à cette installation. Les projets et médias sont dans `projects`. Ne lancez jamais `docker compose down -v` pour une mise à jour : l’option `-v` détruit les volumes.

Créer une sauvegarde cohérente pendant le fonctionnement, avec un nom unique :

```sh
docker compose --env-file .env -f deploy/compose.https.yaml exec sharing node server/backup.mjs /data /backups/avant-mise-a-jour-01
```

Ce script vérifie les fichiers et retire les sessions de la sauvegarde. Copiez ensuite cette sauvegarde hors de ce serveur, par exemple dans un dossier local neuf :

```sh
mkdir sauvegarde-exportee
docker compose --env-file .env -f deploy/compose.https.yaml cp sharing:/backups/avant-mise-a-jour-01/. sauvegarde-exportee/
```

Les sauvegardes peuvent contenir les identifiants SMTP. Conservez-les privées et chiffrées. Aucun envoi hors site ni planificateur n’est activé automatiquement par ce guide.

## 8. Mettre à jour et restaurer

Pour mettre à jour, sauvegardez l’état actuel, récupérez la nouvelle version dans le même emplacement, préservez `.env`, puis utilisez les mêmes nom de projet Compose et volumes :

```sh
docker compose --env-file .env -f deploy/compose.https.yaml up -d --build
docker compose --env-file .env -f deploy/compose.https.yaml ps
```

Vérifiez la connexion, l’ouverture d’un projet et le téléchargement d’un fichier. Un retour à une ancienne image ne doit pas restaurer silencieusement d’anciens comptes ou droits. Ne réutilisez pas une ancienne version de serveur sur un volume devenu incompatible.

Pour restaurer, utilisez une copie cohérente produite par le script et la version du serveur correspondante. Préservez le volume actuel. L’exemple suivant importe le contenu de `sauvegarde-exportee` dans un **nouveau** volume ; il refuse d’écrire si ce volume contient déjà des fichiers :

```sh
docker compose --env-file .env -f deploy/compose.https.yaml stop sharing
docker volume create moodboard-projects-restored
docker run --rm --network none --user 0 --read-only \
  --mount type=bind,src="$(pwd)/sauvegarde-exportee",dst=/restore,readonly \
  --mount type=volume,src=moodboard-projects-restored,dst=/data \
  node:24-bookworm-slim sh -c 'test -z "$(ls -A /data)" && cp -a /restore/. /data/ && chown -R 1000:1000 /data'
```

Créez un fichier `deploy/restore.override.yaml` contenant :

```yaml
volumes:
  projects:
    name: moodboard-projects-restored
    external: true
```

Puis démarrez le serveur avec les deux fichiers :

```sh
docker compose --env-file .env -f deploy/compose.https.yaml -f deploy/restore.override.yaml up -d --no-deps sharing
```

Les utilisateurs devront se reconnecter. Vérifiez l’ouverture d’un projet et de ses fichiers. Conservez l’ancien volume intact jusqu’à cette validation. Continuez à utiliser le fichier d’override pour cette installation restaurée ; l’oublier remonterait l’ancien volume. La référence [server/README.md](../server/README.md) décrit le contenu sauvegardé.

## Ce que cette bêta ne fait pas

L’administrateur peut lire les fichiers hébergés ; le partage n’est pas chiffré de bout en bout. Les e-mails de profil ne sont pas vérifiés, la récupération de mot de passe par e-mail et le MFA ne sont pas fournis. Les corbeilles et l’historique occupent toujours de la place. Les copies déjà téléchargées par un invité ne peuvent pas être effacées à distance.

Références : [Docker Compose](https://docs.docker.com/compose/), [Caddy HTTPS](https://caddyserver.com/docs/automatic-https), [configuration du proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).
