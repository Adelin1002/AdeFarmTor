# AdeFarm Tor

Boutique en ligne (front-end pur, sans backend) pour la vente de coqs,
poules, poussins et œufs frais à Madagascar. Panier, favoris,
recherche, filtres, fiche produit détaillée, discussion par produit
et commande avec récapitulatif WhatsApp — le tout persisté en
`localStorage`.

## Structure du projet

```
adefarmtor/
│
├── index.html         ← Page boutique (accueil)
├── produit.html         ← Fiche produit détaillée
│
├── style.css             ← Design complet (moderne, responsive)
├── app.js                 ← Logique commune (panier, checkout, header...)
├── detail.js                ← Logique de la fiche produit
├── comments.js                ← Espace de discussion par produit
│
├── data/
│   └── products.js         ← Catalogue des produits
│
├── images/                    ← Photos des produits
│
├── videos/                       ← Résumés vidéo (générés depuis les photos)
│   └── product-<id>.mp4
│
└── README.md
```

## Utilisation

Ouvre `index.html` dans un navigateur (double-clic, ou un petit
serveur local type `npx serve .`). Aucune installation requise.

## Fonctionnalités

### Boutique (index.html)
- Recherche en direct, filtres par catégorie (Coqs / Poules / Œufs /
  **Poussins**), tri (prix croissant/décroissant, nom), compteur de
  résultats.
- Catégories cliquables (section « Catégories » + liens du footer)
  qui filtrent réellement la boutique.
- Panier, favoris, commande, confirmation WhatsApp.
- Notifications (toasts), retour en haut, en-tête avec ombre au
  scroll, navigation active au défilement (scrollspy).

### Fiche produit détaillée (produit.html)
Accessible de trois façons depuis une carte produit :
- **double-clic sur la photo** ;
- le bouton loupe qui apparaît au survol de la photo ;
- un clic sur le nom du produit.

Elle affiche :
- Photo en grand (clic pour zoomer en plein écran) ou icône si aucune
  photo n'est encore disponible.
- **Résumé vidéo** de l'animal : une courte vidéo (effet de zoom
  doux, 5 s) générée automatiquement à partir de la photo du produit.
  Si aucune vidéo n'existe encore pour un produit (cas des poussins,
  en attendant de vraies photos/vidéos), un message « Vidéo bientôt
  disponible » s'affiche à la place — rien n'est jamais inventé.
- Prix, stock, description complète, caractéristiques (catégorie,
  type, race, origine, disponibilité).
- Sélecteur de quantité + ajout au panier, favoris, partage
  (WhatsApp ou copie du lien).
- Produits similaires (même catégorie).
- **Espace de discussion** : chaque produit a son propre fil
  d'échange (nom + message). Les messages sont sauvegardés en local
  sur l'appareil du visiteur, avec horodatage, et un compteur
  d'avis apparaît aussi sur la carte produit de la boutique.

## Bon à savoir sur la discussion et les avis

Le site étant 100 % front-end (pas de serveur), les messages postés
dans l'espace de discussion sont enregistrés dans le `localStorage`
du navigateur de chaque visiteur : ils ne sont donc visibles que sur
l'appareil qui les a écrits, pas partagés entre tous les visiteurs du
site. Pour un vrai forum public partagé entre tous les clients, il
faudrait brancher un petit backend (ou un service comme Firebase/
Supabase) — la structure du code (`CommentsStore` dans `comments.js`)
est prête pour être remplacée par de vrais appels réseau le jour où
ce sera nécessaire.

## Ajouter un vrai produit poussin (photo + vidéo)

1. Ajoute la photo dans `images/`.
2. Dans `data/products.js`, renseigne le champ `image` du produit
   poussin concerné (au lieu de `null`).
3. Génère sa vidéo de résumé avec ffmpeg (ou toute autre vidéo de ton
   choix, tant qu'elle porte le bon nom) :

   ```bash
   ffmpeg -loop 1 -i images/ta-photo.jpg \
     -vf "scale=1280:-2,crop=1280:720,zoompan=z='min(zoom+0.0018,1.18)':d=125:s=1280x720:fps=25,format=yuv420p" \
     -t 5 -c:v libx264 -pix_fmt yuv420p -movflags +faststart \
     videos/product-<id>.mp4
   ```

## Personnalisation rapide

- Numéro WhatsApp et frais de livraison : en haut de `app.js`, objet
  `CONFIG`.
- Catalogue (dont les nouveaux champs optionnels `breed`/`origin`
  utilisés sur la fiche produit) : `data/products.js`.
- Couleurs / typographies : variables CSS en haut de `style.css`.
