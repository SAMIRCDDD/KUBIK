# KUBIK — NIGHTKUB & POWERKUB

Site officiel : https://kubikgroup.fr
Dépôt : https://github.com/SAMIRCDDD/KUBIK

## Pages actives

- `index.html` : accueil épuré « Découvrez nos offres », accès NIGHTKUB et POWERKUB.
- `nightkub.html` : produit NIGHTKUB, nouveau nom de l’offre pour les lieux de nuit.
- `powerkub.html` : location de batteries POWERKUB, informations et visuels issus de la plaquette fournie.
- `collections.css` : identité et mise en page des collections.
- `styles.css` : composants de base et formulaire existants.
- `app.js` : menus, fenêtres de contact et validation du formulaire.
- `api/contact.js` : fonction Vercel de validation et transmission à Google Apps Script.
- `mentions-legales.html`, `conditions-utilisation.html` : informations légales.

## Publication

Vercel est relié à la branche `main`. Le build `node build.mjs` copie une liste explicite de fichiers publics dans `dist`. Ne pas publier la racine du dépôt comme site statique : elle contient les archives.

URLs publiques : `/`, `/nightkub`, `/powerkub`.
Les anciennes URL `/nightbox` et `/nightbox.html` redirigent vers `/nightkub`.
Les anciennes URL hôtels renvoient temporairement à l’accueil. KUBOX et les anciens médias sont conservés dans `archive/2026-10`, hors du dossier publié.

La vidéo sous l’ancien nom est remplacée par une image NIGHTKUB portant le nouveau nom. La vidéo originale est conservée dans les archives.

## Contact et formulaire

contact@kubikgroup.fr · +33 7 59 55 68 67
Le lien WhatsApp Business et le Google Apps Script existants sont conservés. Les formulaires des pages produits pré-sélectionnent la solution. Le champ Message du Google Sheet contient NIGHTKUB ou POWERKUB et le type de lieu, sans changer le schéma du backend.

## Validation — 6 décembre 2026

- Build statique, références locales et ancres vérifiés.
- Contrôle visuel ordinateur et mobile (390 px et 320 px).
- Menus, formulaires, fermeture des fenêtres et FAQ vérifiés.
- Schéma du formulaire vérifié localement sans envoyer de fausse demande au Google Sheet.
- Médias sous l’ancien nom exclus de la publication.

## Audit technique — 6 décembre 2026

- Images WebP responsive ; originaux PNG conservés hors publication.
- Polices WOFF2 locales ; aperçus sociaux 1200 × 630 et icônes navigateur/mobile.
- CSP, protection contre l’intégration en iframe, nosniff, politique de référent et cache statique.
- Formulaire sur `/api/contact` avec validation serveur, honeypot et protection contre les formules de tableur.
- Aucun outil analytics ni traceur facultatif installé.
- Aucune suppression de données ou tâche automatique créée.

La fonction accepte `APPS_SCRIPT_URL` et `CONTACT_SHARED_SECRET` comme variables **serveur**. Ne jamais placer un secret dans le code ou le dépôt. Le schéma Google existant est conservé. Le limiteur en mémoire est local à chaque instance ; une limite distribuée peut être configurée au niveau Vercel Firewall.

```sh
node build.mjs
node --test tests/contact.test.cjs
python3 scripts/check_site.py
```

Les tests utilisent une réponse Google simulée et ne créent aucune ligne dans le vrai tableau.

Pour régénérer les assets (hors déploiement), installer Pillow et fonttools[woff] dans un environnement Python isolé, puis lancer `python scripts/optimize_assets.py`. Les fichiers générés sont versionnés ; Vercel n’a pas besoin de ces dépendances Python.

La politique de confidentialité reste à finaliser, notamment sa durée de conservation. Les mentions légales utilisent les informations de l’entreprise fournies par son représentant ; le téléphone de l’hébergeur et le numéro de TVA, s’il est applicable, restent à confirmer.

