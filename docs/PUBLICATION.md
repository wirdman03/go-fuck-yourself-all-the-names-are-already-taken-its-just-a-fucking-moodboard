# Construire et publier Moodboard

## Contenu du dépôt

Le dépôt contient le client, son logo, les bibliothèques et leurs licences, le service de partage, Docker, les tests, les scripts et la documentation. Il ne contient aucun compte, projet utilisateur, sauvegarde, code d’initialisation, configuration SMTP, adresse d’infrastructure personnelle ou clé privée.

Le DMG est un **fichier de release**, pas un fichier à committer dans Git. Les archives des sources complètes incluent le client construit pour pouvoir démarrer Docker immédiatement. Une archive de code source générée par GitHub peut nécessiter la reconstruction de `dist/`.

## Définir les liens publics

Après avoir créé le dépôt GitHub, configurez son URL réelle :

```sh
python3 scripts/configure-publication.py https://github.com/VOTRE-COMPTE/VOTRE-DEPOT --tag v1.5.0-beta.3
python3 scripts/build.py
```

Le bouton **Installer sur votre serveur · GitHub** ouvre le guide de ce dépôt. **GitHub · code et documentation** ouvre sa page d’accueil. **Télécharger l’application Mac** ouvre la release configurée. L’absence d’URL configurée masque ces liens plutôt que de publier une fausse adresse ; le téléchargement du kit complet reste disponible.

## Tests et construction

```sh
npm ci --prefix server
python3 scripts/build.py
npm test
```

Pour le Mac, sur macOS :

```sh
npm ci
npm run dist:mac
```

Le DMG et le ZIP universels sont produits sous `desktop-release/`, pour Intel et Apple Silicon. Ils ne sont pas notarialisés par ce processus. Le workflow `release-build.yml` construit les paquets et fournit des artefacts. Le workflow `publish-release.yml` reconstruit et publie une bêta sur demande manuelle, ou lorsque le message d’un commit poussé sur main contient `[publish release]`. Ses droits d’écriture sont limités à ce job de publication. Il utilise le jeton éphémère fourni par GitHub Actions, sans mot de passe personnel. Ne réutilisez pas un tag déjà publié ; augmentez la version pour une nouvelle release.

## Fichiers de la release

Créez une release correspondant au tag de la version, puis joignez :

- `Moodboard-VERSION-mac-universal.dmg` ;
- le ZIP Mac si vous le distribuez ;
- `Moodboard-VERSION-sources-completes.zip`, obtenu à partir de `dist/Moodboard-source.zip` ;
- `Moodboard-web.zip` et `Moodboard.html` si vous distribuez ces éditions ;
- `SHA256SUMS`, avec les empreintes exactes des fichiers joints.

Vérifiez le téléchargement depuis la page publique. Ne remplacez pas silencieusement le contenu d’un ancien fichier de release : utilisez une nouvelle version. Aucun identifiant SMTP, compte utilisateur ou sauvegarde n’est nécessaire pour distribuer l’application.

## Publication d’une mise à jour web

Reconstruisez le client après avoir configuré les liens du dépôt. Déployez les seuls fichiers construits ou une nouvelle image du service. Conservez le dossier de données et une sauvegarde cohérente ; ne réinitialisez pas le serveur et ne supprimez pas ses volumes pour modifier un lien dans l’interface.
