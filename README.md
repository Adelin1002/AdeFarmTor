# AdeFarm Tor 2.0

Boutique en ligne pour la vente de coqs, poules, poussins et œufs
frais à Madagascar. Panier, favoris, recherche, filtres, fiche
produit détaillée, avis par produit et commande avec récapitulatif
WhatsApp.

Le catalogue, les commandes et les avis sont stockés dans
**Supabase** (base de données + stockage des photos). Le panier et
les favoris restent en `localStorage`, sur l'appareil du visiteur.

## Structure du projet

```
adefarmtor/
│
├── index.html        ← Page boutique (accueil)
├── produit.html       ← Fiche produit détaillée + panier + commande
│
├── style.css              ← Design complet (moderne, responsive)
├── app.js                  ← Logique de index.html (produits, panier,
│                              favoris, recherche, filtres, commande)
│
└── README.md
```

`app.js` est chargé uniquement par `index.html`. `produit.html` est
autonome : tout son JavaScript (chargement du produit, panier,
commande, avis) est écrit directement dans la page, dans une balise
`<script type="module">`, pour pouvoir utiliser `import` avec le
client Supabase.

## Backend (Supabase)

Le projet est connecté à Supabase avec la clé publique `anon` (sans
risque à exposer côté client), définie en haut de `app.js` et de
`produit.html` :

```
URL : https://dbxsekobebluktlwpvcd.supabase.co
```

### Tables utilisées

| Table          | Rôle                                                         |
|----------------|---------------------------------------------------------------|
| `products`     | Catalogue (nom, prix, stock, catégorie, type, photo, etc.)   |
| `orders`       | Commandes passées (nom client, téléphone, adresse, total…)   |
| `order_items`  | Détail des produits commandés par commande                   |
| `comments`     | Avis par produit (`product_id`, `name`, `content`, `created_at`) |

Les tables `orders`, `order_items` et `comments` doivent être créées
manuellement dans le **SQL Editor** de Supabase (scripts complets
plus bas). Sans elles, le site retombe automatiquement sur un
stockage local (commandes et avis visibles uniquement sur
l'appareil du visiteur).

### Stockage (Storage)

Les photos des produits sont stockées dans un bucket public nommé
`images`. Le champ `image` de la table `products` peut contenir :
- un simple nom de fichier (`coq-masira-mainty.jpg`),
- un chemin relatif (`images/coq-masira-mainty.jpg`),
- ou une URL Supabase déjà complète.

Dans les trois cas, le code résout automatiquement l'URL publique
finale (`getStorageUrl()` dans `app.js`, `resolveImageUrl()` dans
`produit.html`).

### Créer les tables (`orders`, `order_items`, `comments`)

À coller dans le SQL Editor de Supabase si les tables n'existent pas
encore (adapté à un `products.id` de type `int8`/`bigint`).

#### `orders` et `order_items`

Utilisées par le tunnel de commande (`app.js` et `produit.html`) :

```sql
create table if not exists public.orders (
    id                bigint generated always as identity primary key,
    order_number      text not null unique,
    customer_name     text not null,
    customer_phone    text not null,
    customer_address  text,
    customer_city     text,
    customer_email    text,
    customer_note     text,
    subtotal          numeric not null default 0,
    delivery_fee      numeric not null default 0,
    total             numeric not null default 0,
    status            text not null default 'pending',
    created_at        timestamptz not null default now()
);

create table if not exists public.order_items (
    id          bigint generated always as identity primary key,
    order_id    bigint not null references public.orders (id) on delete cascade,
    product_id  bigint references public.products (id) on delete set null,
    quantity    integer not null,
    unit_price  numeric not null,
    total       numeric not null,
    created_at  timestamptz not null default now()
);

create index if not exists order_items_order_id_idx
    on public.order_items (order_id);

create index if not exists order_items_product_id_idx
    on public.order_items (product_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- lecture publique (facultatif, à retirer si les commandes ne
-- doivent pas être lisibles par n'importe qui via la clé anon)
create policy "Lecture publique des commandes"
    on public.orders
    for select
    to anon
    using (true);

create policy "Lecture publique des lignes de commande"
    on public.order_items
    for select
    to anon
    using (true);

-- indispensable : le site (clé anon) doit pouvoir créer les commandes
create policy "Création publique de commandes"
    on public.orders
    for insert
    to anon
    with check (true);

create policy "Création publique de lignes de commande"
    on public.order_items
    for insert
    to anon
    with check (true);
```

#### `comments`

Utilisée par l'espace de discussion de la fiche produit
(`produit.html`) :

```sql
create table if not exists public.comments (
    id          bigint generated always as identity primary key,
    product_id  bigint not null references public.products (id) on delete cascade,
    name        text not null,
    content     text not null,
    created_at  timestamptz not null default now()
);

create index if not exists comments_product_id_idx
    on public.comments (product_id);

alter table public.comments enable row level security;

create policy "Lecture publique des commentaires"
    on public.comments
    for select
    to anon
    using (true);

create policy "Publication publique de commentaires"
    on public.comments
    for insert
    to anon
    with check (true);
```

## Utilisation

Ouvre `index.html` dans un navigateur, ou lance un petit serveur
local (recommandé, car `produit.html` utilise des imports ES
modules) :

```bash
npx serve .
```

## Fonctionnalités

### Boutique (index.html)
- Chargement du catalogue depuis Supabase, avec compteur d'avis réel
  par produit (table `comments`).
- Recherche en direct, filtres par catégorie (Coqs / Poules / Œufs /
  Poussins), tri (prix croissant/décroissant, nom), compteur de
  résultats.
- Catégories cliquables (section « Catégories » + liens du footer)
  qui filtrent réellement la boutique.
- Panier, favoris, commande, confirmation WhatsApp.
- Notifications (toasts), retour en haut, en-tête avec ombre au
  scroll, navigation active au défilement (scrollspy).

### Fiche produit détaillée (produit.html)
Accessible depuis une carte produit (double-clic sur la photo,
bouton loupe, ou clic sur le nom). Elle affiche :
- Photo en grand (clic pour zoomer en plein écran) ou icône si
  aucune photo n'est encore disponible.
- Prix, stock, description complète, caractéristiques (catégorie,
  type, race, origine, disponibilité).
- Sélecteur de quantité + ajout au panier, favoris, partage
  (WhatsApp ou copie du lien).
- Produits similaires (même catégorie).
- **Espace de discussion** partagé entre tous les visiteurs via la
  table Supabase `comments` (nom + message, horodatage). Le
  compteur d'avis correspondant apparaît aussi sur la carte produit
  de la boutique.

### Commande
Depuis le panier (accueil ou fiche produit), la commande est :
1. enregistrée dans Supabase (`orders` + `order_items`) ;
2. enregistrée aussi en local (`localStorage`, historique de
   secours si Supabase est momentanément indisponible) ;
3. suivie d'une décrémentation du stock du produit dans Supabase
   (best-effort : la commande reste valable même si cette étape
   échoue) ;
4. proposée en récapitulatif pour envoi via WhatsApp.

## Personnalisation rapide

- Numéro WhatsApp et frais de livraison : en haut de `app.js`, objet
  `CONFIG` (et section équivalente dans `produit.html`).
- URL/clé Supabase : constantes `SUPABASE_URL` / `SUPABASE_ANON_KEY`
  en haut de `app.js` et de `produit.html`.
- Catalogue : directement dans la table `products` sur Supabase.
- Couleurs / typographies : variables CSS en haut de `style.css`.
