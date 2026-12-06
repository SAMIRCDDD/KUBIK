# KUBIK — NIGHTKUB & POWERKUB

Site officiel : https://kubikgroup.fr
Dépôt : https://github.com/SAMIRCDDD/KUBIK

## Pages actives

- `index.html` : présentation de KUBIK et découverte des deux solutions.
- `nightkub.html` : produit NIGHTKUB, nouveau nom de l’offre pour les lieux de nuit.
- `powerkub.html` : location de batteries POWERKUB, informations et visuels issus de la plaquette fournie.
- `collections.css` : identité et mise en page des collections.
- `styles.css` : composants de base et formulaire existants.
- `app.js` : menus, fenêtres de contact et formulaire Google Sheets.

## Publication

Vercel est relié à la branche `main`. Le build `node build.mjs` copie une liste explicite de fichiers publics dans `dist`. Ne pas publier la racine du dépôt comme site statique : elle contient les archives.

URLs publiques : `/`, `/nightkub`, `/powerkub`.
Les anciennes URL `/nightbox` et `/nightbox.html` redirigent vers `/nightkub`.
Les anciennes URL hôtels renvoient temporairement à l’accueil. KUBOX et les anciens médias sont conservés dans `archive/2026-10`, hors du dossier publié.

La vidéo sous l’ancien nom est remplacée par une image NIGHTKUB portant le nouveau nom. La vidéo originale est conservée dans les archives.

## Contact et formulaire

contact@kubikgroup.fr · +33 7 59 55 68 67
Le lien WhatsApp Business et le Google Apps Script existants sont conservés. Le formulaire d’accueil propose la solution ; les formulaires produits la pré-sélectionnent. Le champ Message du Google Sheet contient NIGHTKUB ou POWERKUB et le type de lieu, sans changer le schéma du backend.

## Validation — 6 décembre 2026

- Build statique, références locales et ancres vérifiés.
- Contrôle visuel ordinateur et mobile (390 px et 320 px).
- Menus, formulaires, fermeture des fenêtres et FAQ vérifiés.
- Schéma du formulaire vérifié localement sans envoyer de fausse demande au Google Sheet.
- Médias sous l’ancien nom exclus de la publication.

Les mentions légales restent à compléter avec les informations de l’entreprise.
