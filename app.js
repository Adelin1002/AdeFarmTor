
/* =========================================================
   ADE FARM TOR — APP.JS 2.0
   Boutique locale de coqs, poules, poussins et œufs

   VERSION 2.0
   - Produits depuis Supabase
   - Panier localStorage
   - Favoris localStorage
   - Recherche
   - Filtres
   - Tri
   - Checkout
   - Commande locale
   - WhatsApp
   - Compatible avec l'ancien index.html   
========================================================= */

"use strict";


/* =========================================================
   1. SUPABASE
========================================================= */

const SUPABASE_URL =
    "https://dbxsekobebluktlwpvcd.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_U1tRJUV7a5b1rNN_d7kBFQ_OWwRgFg6";


let supabase = null;


/*
    On charge Supabase dynamiquement.

    Cela permet de conserver :

    <script src="app.js"></script>

    dans index.html.

    Il n'est donc PAS nécessaire de transformer
    app.js en type="module".
*/
async function initSupabase() {

    try {

        const module = await import(
            "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
        );

        supabase = module.createClient(
            SUPABASE_URL,
            SUPABASE_ANON_KEY
        );

        console.log("✅ Supabase connecté");

        return true;

    } catch (error) {

        console.error(
            "❌ Impossible de charger Supabase :",
            error
        );

        return false;

    }

}

/* =========================================================
   SUPABASE STORAGE
   ========================================================= */

const STORAGE_BUCKETS = {
    images: "images",
    videos: "videos"
};

/**
 * Transforme :
 *   coq-masira-mainty.jpg
 *
 * en :
 *   https://dbxsekobebluktlwpvcd.supabase.co/storage/v1/object/public/images/coq-masira-mainty.jpg
 *
 * Accepte aussi :
 *   images/coq-masira-mainty.jpg
 *   /images/coq-masira-mainty.jpg
 *   URL Supabase déjà complète
 */
function getStorageUrl(path, bucket = "images") {

    if (!path) {
        return "";
    }

    path = String(path).trim();

    if (!path) {
        return "";
    }

    /* Déjà une URL complète */
    if (
        path.startsWith("http://") ||
        path.startsWith("https://") ||
        path.startsWith("blob:") ||
        path.startsWith("data:")
    ) {
        return path;
    }

    /* Nettoyage */
    path = path
        .replace(/^\/+/, "")
        .replace(/^images\//i, "")
        .replace(/^videos\//i, "");

    const baseUrl = SUPABASE_URL.replace(/\/+$/, "");

    return `${baseUrl}/storage/v1/object/public/${bucket}/${path}`;
}


/**
 * Image produit
 */
function getProductImageUrl(product) {

    if (!product) {
        return "";
    }

    return getStorageUrl(
        product.image || product.image_url || "",
        STORAGE_BUCKETS.images
    );
}


/**
 * Vidéo produit
 */
function getProductVideoUrl(product) {

    if (!product) {
        return "";
    }

    return getStorageUrl(
        product.video || product.video_url || "",
        STORAGE_BUCKETS.videos
    );
}


/* =========================================================
   2. CONFIGURATION
========================================================= */

const CONFIG = {

    currency: "Ar",

    deliveryFee: 3000,

    whatsappNumber: "261381130208",

    storage: {

        cart: "adefarmtor_cart",

        favorites: "adefarmtor_favorites",

        orders: "adefarmtor_orders"

    }

};


/* =========================================================
   3. ÉTAT GLOBAL
========================================================= */


/*
    IMPORTANT :

    Avant :

        products

    venait de data/products.js.

    Maintenant :

        products

    est rempli depuis Supabase.

    Il n'y a donc plus de conflit avec un autre
    "const products".
*/

let products = [];

let cart = loadCart();

let favorites = loadFavorites();

let currentFilter = "all";

let searchTerm = "";

let currentSort = "default";

let currentOrder = null;

let isProductsLoading = false;

/*
    Nombre d'avis par produit (id -> compte), rempli par
    loadCommentCounts() une fois les produits chargés.
*/
let commentCounts = {};


/* =========================================================
   4. DOM
========================================================= */

const DOM = {

    body: document.body,

    header: document.querySelector("#header"),

    productsGrid: document.querySelector("#productsGrid"),

    emptyProducts: document.querySelector("#emptyProducts"),

    resetFilters: document.querySelector("#resetFilters"),

    viewAllBtn: document.querySelector("#viewAllBtn"),

    filters: document.querySelector("#filters"),

    productsCount: document.querySelector("#productsCount"),

    sortSelect: document.querySelector("#sortSelect"),

    categoryCards:
        document.querySelectorAll(".category-card"),

    footerFilterLinks:
        document.querySelectorAll("[data-footer-filter]"),

    cartBtn:
        document.querySelector("#cartBtn"),

    cartCount:
        document.querySelector("#cartCount"),

    cartSidebar:
        document.querySelector("#cartSidebar"),

    cartOverlay:
        document.querySelector("#cartOverlay"),

    cartItems:
        document.querySelector("#cartItems"),

    cartFooter:
        document.querySelector("#cartFooter"),

    cartSubtotal:
        document.querySelector("#cartSubtotal"),

    cartDelivery:
        document.querySelector("#cartDelivery"),

    cartTotal:
        document.querySelector("#cartTotal"),

    emptyCart:
        document.querySelector("#emptyCart"),

    continueShopping:
        document.querySelector("#continueShopping"),

    closeCart:
        document.querySelector("#closeCart"),

    searchBtn:
        document.querySelector("#searchBtn"),

    searchPanel:
        document.querySelector("#searchPanel"),

    searchInput:
        document.querySelector("#searchInput"),

    closeSearch:
        document.querySelector("#closeSearch"),

    menuBtn:
        document.querySelector("#menuBtn"),

    mobileMenu:
        document.querySelector("#mobileMenu"),

    checkoutBtn:
        document.querySelector("#checkoutBtn"),

    checkoutModal:
        document.querySelector("#checkoutModal"),

    closeCheckout:
        document.querySelector("#closeCheckout"),

    checkoutForm:
        document.querySelector("#checkoutForm"),

    checkoutSubmitBtn:
        document.querySelector("#checkoutSubmitBtn"),

    checkoutSummaryItems:
        document.querySelector("#checkoutSummaryItems"),

    checkoutTotal:
        document.querySelector("#checkoutTotal"),

    successModal:
        document.querySelector("#successModal"),

    closeSuccess:
        document.querySelector("#closeSuccess"),

    orderNumber:
        document.querySelector("#orderNumber"),

    successContinue:
        document.querySelector("#successContinue"),

    whatsappBtn:
        document.querySelector("#whatsappBtn"),

    backTop:
        document.querySelector("#backTop"),

    toastContainer:
        document.querySelector("#toastContainer"),

    currentYear:
        document.querySelector("#currentYear")

};


/* =========================================================
   5. INITIALISATION
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    async () => {

        console.log(
            "🐔 AdeFarm Tor 2.0 — démarrage..."
        );


        initNavigation();

        initSearch();

        initFilters();

        initCategoryShortcuts();

        initCart();

        initCheckout();

        initScroll();

        applyUrlParams();

        setCurrentYear();

        updateCart();


        /*
            Connexion Supabase
        */

        const connected =
            await initSupabase();


        if (!connected) {

            showProductsError(
                "Impossible de se connecter à Supabase."
            );

            return;

        }


        /*
            Chargement des produits
        */

        await loadProducts();


        /*
            Compteur d'avis par produit
        */

        await loadCommentCounts();


        /*
            Rendu final
        */

        renderProducts();

        updateCart();


        console.log(
            "✅ AdeFarm Tor 2.0 prêt"
        );

    }
);


/* =========================================================
   6. CHARGEMENT PRODUITS SUPABASE
========================================================= */

async function loadProducts() {

    if (!supabase) {

        console.error(
            "Supabase n'est pas initialisé."
        );

        return [];

    }


    if (isProductsLoading) {

        return products;

    }


    isProductsLoading = true;


    try {

        showProductsLoading();


        const {
            data,
            error
        } = await supabase

            .from("products")

            .select("*")

            .order(
                "created_at",
                {
                    ascending: false
                }
            );


        if (error) {

            console.error(
                "❌ Erreur Supabase :",
                error
            );

            showProductsError(
                "Impossible de charger les produits."
            );

            return [];

        }


        products = Array.isArray(data)

            ? data.map(normalizeProduct)

            : [];


        console.log(
            `✅ ${products.length} produit(s) chargé(s)`
        );


        return products;

    } catch (error) {

        console.error(
            "❌ Erreur chargement produits :",
            error
        );


        showProductsError(
            "Une erreur est survenue lors du chargement."
        );


        return [];

    } finally {

        isProductsLoading = false;

    }

}


/* =========================================================
   6bis. COMPTEUR D'AVIS PAR PRODUIT
========================================================= */

/*
    Avant (v1) : le compteur d'avis affiché sur chaque carte
    produit venait de `window.CommentsStore` (défini dans
    l'ancien comments.js). Ce fichier n'existe plus depuis le
    passage à Supabase : le compteur restait donc bloqué à 0.

    Ici, on récupère le vrai nombre d'avis par produit depuis
    la table Supabase "comments". Si cette table n'existe pas
    encore (ou si Supabase est indisponible), on retombe sur
    les avis enregistrés localement (mêmes clés que produit.html :
    "adefarmtor_comments_<id>").
*/
async function loadCommentCounts() {

    commentCounts = {};

    if (supabase) {

        try {

            const { data, error } =
                await supabase
                    .from("comments")
                    .select("product_id");

            if (!error && Array.isArray(data)) {

                data.forEach(row => {

                    const key =
                        String(row.product_id);

                    commentCounts[key] =
                        (commentCounts[key] || 0) + 1;

                });

                return;

            }

        } catch (error) {

            console.warn(
                "Compteur d'avis indisponible via Supabase :",
                error
            );

        }

    }

    /* Repli : avis stockés localement, produit par produit */
    products.forEach(product => {

        try {

            const saved = JSON.parse(
                localStorage.getItem(
                    `adefarmtor_comments_${product.id}`
                ) || "[]"
            );

            if (Array.isArray(saved) && saved.length) {

                commentCounts[String(product.id)] =
                    saved.length;

            }

        } catch (error) {
            /* stockage local indisponible, on ignore */
        }

    });

}


function getCommentCount(productId) {

    return commentCounts[String(productId)] || 0;

}


/* =========================================================
   7. NORMALISATION PRODUIT
========================================================= */

/*
    Cette fonction permet de supporter différentes
    structures de données Supabase.

    Exemple :

    type = coq
    category = Coq fermier

    ou

    type = poule
    category = Poule pondeuse
*/

function normalizeProduct(product) {

    const normalized = {
        ...product,

        id: normalizeProductId(product.id),

        name:
            product.name ||
            "Produit sans nom",

        type:
            String(
                product.type ||
                product.category_type ||
                product.category ||
                "autre"
            )
                .toLowerCase()
                .trim(),

        category:
            product.category ||
            getCategoryLabel(product.type),

        description:
            product.description ||
            "Produit fermier de qualité.",

        price:
            Number(product.price) || 0,

        stock:
            Number(product.stock) || 0,

        unit:
            product.unit ||
            "unité",

        /*
         * IMPORTANT :
         * Les fichiers viennent maintenant
         * de Supabase Storage.
         */
        image:
            getProductImageUrl(product),

        video:
            getProductVideoUrl(product),

        badge:
            product.badge ||
            "",

        emoji:
            product.emoji ||
            getProductEmoji(product.type),

        created_at:
            product.created_at ||
            null
    };

    return normalized;
}


/* =========================================================
   8. UTILITAIRES PRODUITS
========================================================= */

function normalizeProductId(id) {

    /*
        Si Supabase utilise UUID,
        on conserve le UUID.

        Si Supabase utilise un nombre,
        on conserve le nombre.
    */

    if (
        typeof id === "number"
    ) {

        return id;

    }


    if (
        typeof id === "string" &&
        /^\d+$/.test(id)
    ) {

        return Number(id);

    }


    return id;

}


function getCategoryLabel(type) {

    const labels = {

        coq: "Coq",

        poule: "Poule",

        oeuf: "Œuf",

        poussin: "Poussin"

    };


    return labels[type] || "Produit";

}


function getProductEmoji(type) {

    const emojis = {

        coq: "🐓",

        poule: "🐔",

        oeuf: "🥚",

        poussin: "🐣"

    };


    return emojis[type] || "🐔";

}

function normalizeCartItemImage(item) {

    if (!item) {
        return item;
    }

    return {
        ...item,
        image: getStorageUrl(
            item.image || item.image_url || "",
            "images"
        )
    };
}


/* =========================================================
   9. AFFICHAGE CHARGEMENT
========================================================= */

function showProductsLoading() {

    if (!DOM.productsGrid) return;


    DOM.productsGrid.removeAttribute("hidden");


    DOM.productsGrid.innerHTML = `

        <div class="products-loading">

            <i class="fa-solid fa-spinner fa-spin"></i>

            <span>
                Chargement des produits...
            </span>

        </div>

    `;


    DOM.emptyProducts?.setAttribute(
        "hidden",
        ""
    );

}


/* =========================================================
   10. ERREUR PRODUITS
========================================================= */

function showProductsError(message) {

    if (!DOM.productsGrid) return;


    DOM.productsGrid.removeAttribute("hidden");


    DOM.productsGrid.innerHTML = `

        <div class="products-loading">

            <i class="fa-solid fa-triangle-exclamation"></i>

            <h3>
                Impossible de charger les produits
            </h3>

            <p>
                ${escapeHTML(message)}
            </p>

            <button
                type="button"
                class="btn btn-primary"
                id="retryProducts"
            >
                Réessayer
            </button>

        </div>

    `;


    DOM.emptyProducts?.setAttribute(
        "hidden",
        ""
    );


    document
        .querySelector("#retryProducts")
        ?.addEventListener(
            "click",
            async () => {

                await loadProducts();

                renderProducts();

            }
        );

}


/* =========================================================
   11. URL PARAMÈTRES
========================================================= */

function applyUrlParams() {

    const params =
        new URLSearchParams(
            window.location.search
        );


    const filter =
        params.get("filter");


    const search =
        params.get("search");


    if (filter) {

        currentFilter = filter;


        document
            .querySelectorAll(".filter-btn")
            .forEach(btn => {

                btn.classList.toggle(

                    "active",

                    (
                        btn.dataset.filter ||
                        "all"
                    ) === filter

                );

            });

    }


    if (
        search &&
        DOM.searchInput
    ) {

        DOM.searchInput.value =
            search;

        searchTerm =
            search
                .trim()
                .toLowerCase();

    }

}


/* =========================================================
   12. UTILITAIRES GÉNÉRAUX
========================================================= */

function formatPrice(price) {

    return (
        new Intl.NumberFormat(
            "fr-FR"
        ).format(
            Number(price) || 0
        )
        +
        " "
        +
        CONFIG.currency
    );

}


function escapeHTML(value) {

    const div =
        document.createElement("div");

    div.textContent =
        value ?? "";

    return div.innerHTML;

}


function generateOrderNumber() {

    const now =
        new Date();

    const year =
        now.getFullYear();

    const random =
        Math.floor(
            1000 +
            Math.random() * 9000
        );


    return `MP-${year}-${random}`;

}


/* =========================================================
   13. LOCAL STORAGE — PANIER
========================================================= */

function saveCart() {

    localStorage.setItem(

        CONFIG.storage.cart,

        JSON.stringify(cart)

    );

}


function loadCart() {

    try {

        const saved =
            localStorage.getItem(
                CONFIG.storage.cart
            );

        if (!saved) {
            return [];
        }

        const parsed =
            JSON.parse(saved);

        if (!Array.isArray(parsed)) {
            return [];
        }

        /*
         * Conversion automatique des anciennes
         * images locales vers Supabase Storage.
         */
        return parsed.map(
            normalizeCartItemImage
        );

    } catch (error) {

        console.error(
            "Erreur panier :",
            error
        );

        return [];
    }
}


/* =========================================================
   14. LOCAL STORAGE — FAVORIS
========================================================= */

function saveFavorites() {

    localStorage.setItem(

        CONFIG.storage.favorites,

        JSON.stringify(favorites)

    );

}


function loadFavorites() {

    try {

        const saved =
            localStorage.getItem(
                CONFIG.storage.favorites
            );


        return saved
            ? JSON.parse(saved)
            : [];

    } catch (error) {

        console.error(
            "Erreur favoris :",
            error
        );

        return [];

    }

}


/* =========================================================
   15. NAVIGATION
========================================================= */

function initNavigation() {

    DOM.menuBtn?.addEventListener(
        "click",
        () => {

            const isOpen =
                DOM.mobileMenu
                    ?.classList
                    .toggle("open");


            DOM.menuBtn?.setAttribute(

                "aria-expanded",

                String(
                    Boolean(isOpen)
                )

            );


            DOM.body.classList.toggle(

                "no-scroll",

                Boolean(isOpen)

            );

        }
    );


    document
        .querySelectorAll(".mobile-link")
        .forEach(link => {

            link.addEventListener(
                "click",
                () => {

                    DOM.mobileMenu
                        ?.classList
                        .remove("open");


                    DOM.menuBtn
                        ?.setAttribute(
                            "aria-expanded",
                            "false"
                        );


                    DOM.body
                        .classList
                        .remove("no-scroll");

                }
            );

        });


    const navLinks =
        document.querySelectorAll(
            ".nav-link"
        );


    navLinks.forEach(link => {

        link.addEventListener(
            "click",
            () => {

                navLinks.forEach(
                    item =>
                        item.classList
                            .remove("active")
                );


                link.classList.add(
                    "active"
                );

            }
        );

    });


    const sections = [

        "accueil",

        "produits",

        "categories",

        "apropos",

        "contact"

    ]
        .map(
            id =>
                document.getElementById(id)
        )
        .filter(Boolean);


    if (
        sections.length &&
        "IntersectionObserver" in window
    ) {

        const observer =
            new IntersectionObserver(

                entries => {

                    entries.forEach(
                        entry => {

                            if (
                                !entry.isIntersecting
                            ) return;


                            const id =
                                entry.target.id;


                            navLinks.forEach(
                                link => {

                                    link.classList.toggle(

                                        "active",

                                        link.getAttribute(
                                            "href"
                                        ) ===
                                        `#${id}`

                                    );

                                }
                            );

                        }
                    );

                },

                {
                    rootMargin:
                        "-45% 0px -50% 0px",

                    threshold: 0
                }

            );


        sections.forEach(
            section =>
                observer.observe(section)
        );

    }

}


/* =========================================================
   16. RECHERCHE
========================================================= */

function initSearch() {

    DOM.searchBtn?.addEventListener(
        "click",
        () => {

            DOM.searchPanel
                ?.classList
                .toggle("open");


            if (
                DOM.searchPanel
                    ?.classList
                    .contains("open")
            ) {

                setTimeout(
                    () => {

                        DOM.searchInput
                            ?.focus();

                    },
                    100
                );

            }

        }
    );


    DOM.closeSearch?.addEventListener(
        "click",
        closeSearchPanel
    );


    DOM.searchInput?.addEventListener(
        "input",
        event => {

            searchTerm =
                event.target.value
                    .trim()
                    .toLowerCase();


            renderProducts();

        }
    );


    DOM.searchInput?.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Escape"
            ) {

                closeSearchPanel();

            }

        }
    );

}


function closeSearchPanel() {

    DOM.searchPanel
        ?.classList
        .remove("open");

}


/* =========================================================
   17. FILTRES
========================================================= */

function initFilters() {

    DOM.filters?.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    ".filter-btn"
                );


            if (!button) return;


            setActiveFilter(
                button.dataset.filter ||
                "all"
            );

        }
    );


    DOM.resetFilters?.addEventListener(
        "click",
        resetProducts
    );


    DOM.viewAllBtn?.addEventListener(
        "click",
        () => {

            resetProducts();


            document
                .querySelector("#produits")
                ?.scrollIntoView({
                    behavior: "smooth"
                });

        }
    );


    DOM.sortSelect?.addEventListener(
        "change",
        event => {

            currentSort =
                event.target.value ||
                "default";


            renderProducts();

        }
    );

}


function setActiveFilter(filter) {

    currentFilter =
        filter;


    document
        .querySelectorAll(".filter-btn")
        .forEach(btn => {

            btn.classList.toggle(

                "active",

                (
                    btn.dataset.filter ||
                    "all"
                ) === filter

            );

        });


    renderProducts();

}


/* =========================================================
   18. RACCOURCIS CATÉGORIES
========================================================= */

function initCategoryShortcuts() {

    DOM.categoryCards.forEach(
        card => {

            card.addEventListener(
                "click",
                () => {

                    const category =
                        card.dataset.category;


                    if (!category) return;


                    setActiveFilter(
                        category
                    );


                    document
                        .querySelector("#produits")
                        ?.scrollIntoView({
                            behavior:
                                "smooth"
                        });

                }
            );

        }
    );


    DOM.footerFilterLinks.forEach(
        link => {

            link.addEventListener(
                "click",
                () => {

                    const category =
                        link.dataset
                            .footerFilter;


                    if (!category)
                        return;


                    setActiveFilter(
                        category
                    );

                }
            );

        }
    );

}


/* =========================================================
   19. FILTRAGE PRODUITS
========================================================= */

function getFilteredProducts() {

    const filtered =
        products.filter(
            product => {

                const matchesFilter =

                    currentFilter === "all" ||

                    String(
                        product.type
                    ).toLowerCase() ===
                    String(
                        currentFilter
                    ).toLowerCase();


                const searchableText = `

                    ${product.name}

                    ${product.category}

                    ${product.description}

                    ${product.type}

                `.toLowerCase();


                const matchesSearch =

                    !searchTerm ||

                    searchableText.includes(
                        searchTerm
                    );


                return (
                    matchesFilter &&
                    matchesSearch
                );

            }
        );


    const sorted =
        [...filtered];


    if (
        currentSort ===
        "price-asc"
    ) {

        sorted.sort(
            (a, b) =>
                a.price - b.price
        );

    }


    else if (
        currentSort ===
        "price-desc"
    ) {

        sorted.sort(
            (a, b) =>
                b.price - a.price
        );

    }


    else if (
        currentSort ===
        "name-asc"
    ) {

        sorted.sort(
            (a, b) =>
                a.name.localeCompare(
                    b.name,
                    "fr"
                )
        );

    }


    return sorted;

}


/* =========================================================
   20. RENDU PRODUITS
========================================================= */

function renderProducts() {

    if (!DOM.productsGrid)
        return;


    const filteredProducts =
        getFilteredProducts();


    if (DOM.productsCount) {

        DOM.productsCount.textContent =

            filteredProducts.length <= 1

                ? `${filteredProducts.length} produit`

                : `${filteredProducts.length} produits`;

    }


    if (
        filteredProducts.length === 0
    ) {

        DOM.productsGrid.setAttribute(
            "hidden",
            ""
        );


        DOM.emptyProducts
            ?.removeAttribute(
                "hidden"
            );


        return;

    }


    DOM.productsGrid
        .removeAttribute(
            "hidden"
        );


    DOM.emptyProducts
        ?.setAttribute(
            "hidden",
            ""
        );


    DOM.productsGrid.innerHTML =

        filteredProducts

            .map(
                product =>
                    createProductCard(
                        product
                    )
            )

            .join("");


    attachProductEvents();

}


/* =========================================================
   21. CARTE PRODUIT
========================================================= */

function createProductCard(product) {

    const isFavorite =
        favorites.some(
            id =>
                String(id) ===
                String(product.id)
        );


    const isOutOfStock =
        Number(product.stock) <= 0;


    const badgeClass =

        product.badge
            ?.toLowerCase()
            .includes("nouveau")

            ? "new"

            : isOutOfStock

                ? "out"

                : "";


    const displayBadge =

        isOutOfStock

            ? "Épuisé"

            : product.badge;


    const imageUrl =
    getSupabaseImageUrl(
        product.image
    );

    const imageHTML =
    imageUrl
        ? `
            <img
                src="${escapeHTML(imageUrl)}"
                alt="${escapeHTML(product.name)}"
                loading="lazy"
                onerror="this.style.display='none';"
            >
        `
        : `
            <div class="product-placeholder">
                ${escapeHTML(
                    product.emoji
                )}
            </div>
        `;

    const commentCount =
        getCommentCount(product.id);


    return `

        <article

            class="product-card${
                isOutOfStock
                    ? " out-of-stock"
                    : ""
            }"

            data-product-id="${escapeHTML(
                String(product.id)
            )}"

        >

            <div class="product-image">


                ${
                    displayBadge

                        ? `

                            <span
                                class="product-badge ${
                                    isOutOfStock
                                        ? "out"
                                        : badgeClass
                                }"
                            >

                                ${escapeHTML(
                                    displayBadge
                                )}

                            </span>

                        `

                        : ""
                }


                <button

                    class="product-favorite ${
                        isFavorite
                            ? "active"
                            : ""
                    }"

                    data-action="favorite"

                    data-id="${escapeHTML(
                        String(product.id)
                    )}"

                    aria-label="${
                        isFavorite
                            ? "Retirer des favoris"
                            : "Ajouter aux favoris"
                    }"

                    type="button"

                >

                    <i class="${
                        isFavorite
                            ? "fa-solid"
                            : "fa-regular"
                    } fa-heart"></i>

                </button>


                <button

                    class="product-quickview"

                    data-action="details"

                    data-id="${escapeHTML(
                        String(product.id)
                    )}"

                    type="button"

                    aria-label="Voir la fiche détaillée"

                    title="Voir la fiche détaillée"

                >

                    <i class="fa-solid fa-expand"></i>

                </button>


                ${imageHTML}


            </div>


            <div class="product-content">


                <span class="product-category">

                    ${escapeHTML(
                        product.category
                    )}

                </span>


                <a

                    href="produit.html?id=${encodeURIComponent(
                        product.id
                    )}"

                    class="product-name"

                >

                    ${escapeHTML(
                        product.name
                    )}

                </a>


                <p class="product-description">

                    ${escapeHTML(
                        product.description
                    )}

                </p>


                <a

                    href="produit.html?id=${encodeURIComponent(
                        product.id
                    )}#discussion"

                    class="product-discussion-link"

                >

                    <i class="fa-regular fa-comment"></i>

                    <span>

                        ${commentCount}
                        avis

                    </span>

                </a>


                <div class="product-bottom">


                    <div>

                        <div class="product-price">

                            ${formatPrice(
                                product.price
                            )}

                        </div>


                        <span class="product-unit">

                            ${escapeHTML(
                                product.unit
                            )}

                        </span>

                    </div>


                    <button

                        class="add-cart-btn"

                        data-action="add"

                        data-id="${escapeHTML(
                            String(product.id)
                        )}"

                        type="button"

                        ${
                            isOutOfStock
                                ? "disabled"
                                : ""
                        }

                        aria-label="Ajouter au panier"

                    >

                        <i class="fa-solid fa-cart-plus"></i>

                    </button>


                </div>


            </div>


        </article>

    `;

}


/* =========================================================
   22. ÉVÉNEMENTS PRODUITS
========================================================= */

function attachProductEvents() {


    document
        .querySelectorAll(
            "[data-action='add']"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        const id =
                            getProductId(
                                button.dataset.id
                            );


                        addToCart(id);

                    }
                );

            }
        );


    document
        .querySelectorAll(
            "[data-action='favorite']"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        const id =
                            getProductId(
                                button.dataset.id
                            );


                        toggleFavorite(id);

                    }
                );

            }
        );


    document
        .querySelectorAll(
            "[data-action='details']"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        goToProductDetail(
                            button.dataset.id
                        );

                    }
                );

            }
        );


    document
        .querySelectorAll(
            ".product-image"
        )
        .forEach(
            imageWrap => {

                imageWrap.addEventListener(
                    "dblclick",
                    () => {

                        const id =
                            imageWrap
                                .closest(
                                    ".product-card"
                                )
                                ?.dataset
                                .productId;


                        if (id) {

                            goToProductDetail(
                                id
                            );

                        }

                    }
                );

            }
        );

}


/* =========================================================
   23. ID PRODUIT
========================================================= */

function getProductId(value) {

    if (
        typeof value === "string" &&
        /^\d+$/.test(value)
    ) {

        return Number(value);

    }


    return value;

}


/* =========================================================
   24. PAGE DÉTAIL PRODUIT
========================================================= */

function goToProductDetail(id) {

    window.location.href =
        `produit.html?id=${encodeURIComponent(id)}`;

}


/* =========================================================
   25. RESET
========================================================= */

function resetProducts() {

    currentFilter = "all";

    searchTerm = "";

    currentSort = "default";


    if (DOM.searchInput) {

        DOM.searchInput.value = "";

    }


    if (DOM.sortSelect) {

        DOM.sortSelect.value =
            "default";

    }


    document
        .querySelectorAll(
            ".filter-btn"
        )
        .forEach(
            btn => {

                btn.classList.toggle(

                    "active",

                    (
                        btn.dataset.filter ||
                        "all"
                    ) === "all"

                );

            }
        );


    renderProducts();

}


/* =========================================================
   26. FAVORIS
========================================================= */

function toggleFavorite(productId) {

    const product =
        products.find(
            item =>
                String(item.id) ===
                String(productId)
        );


    if (!product) {

        showToast(
            "Produit introuvable.",
            "error"
        );

        return;

    }


    const index =
        favorites.findIndex(
            id =>
                String(id) ===
                String(productId)
        );


    if (index !== -1) {

        favorites.splice(
            index,
            1
        );


        showToast(
            `${product.name} retiré des favoris.`,
            "success"
        );

    }

    else {

        favorites.push(
            productId
        );


        showToast(
            `${product.name} ajouté aux favoris.`,
            "success"
        );

    }


    saveFavorites();

    renderProducts();

}


/* =========================================================
   27. PANIER
========================================================= */

function initCart() {

    DOM.cartBtn?.addEventListener(
        "click",
        openCart
    );


    DOM.closeCart?.addEventListener(
        "click",
        closeCart
    );


    DOM.cartOverlay?.addEventListener(
        "click",
        closeCart
    );


    DOM.continueShopping?.addEventListener(
        "click",
        () => {

            closeCart();


            document
                .querySelector("#produits")
                ?.scrollIntoView({
                    behavior:
                        "smooth"
                });

        }
    );


    DOM.cartItems?.addEventListener(
        "click",
        event => {

            const button =
                event.target.closest(
                    "[data-cart-action]"
                );


            if (!button) return;


            const id =
                getProductId(
                    button.dataset.id
                );


            const action =
                button.dataset.cartAction;


            if (
                action ===
                "increase"
            ) {

                changeQuantity(
                    id,
                    1
                );

            }


            if (
                action ===
                "decrease"
            ) {

                changeQuantity(
                    id,
                    -1
                );

            }


            if (
                action ===
                "remove"
            ) {

                removeFromCart(id);

            }

        }
    );


    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key ===
                "Escape"
            ) {

                closeCart();

                closeCheckoutModal();

                closeSuccessModal();

                closeSearchPanel();

            }

        }
    );

}


/* =========================================================
   28. OUVRIR PANIER
========================================================= */

function openCart() {

    DOM.cartSidebar
        ?.classList
        .add("open");


    DOM.cartSidebar
        ?.setAttribute(
            "aria-hidden",
            "false"
        );


    DOM.cartOverlay
        ?.classList
        .add("open");


    DOM.body
        .classList
        .add("no-scroll");

}


/* =========================================================
   29. FERMER PANIER
========================================================= */

function closeCart() {

    DOM.cartSidebar
        ?.classList
        .remove("open");


    DOM.cartSidebar
        ?.setAttribute(
            "aria-hidden",
            "true"
        );


    DOM.cartOverlay
        ?.classList
        .remove("open");


    DOM.body
        .classList
        .remove("no-scroll");

}


/* =========================================================
   30. AJOUT PANIER
========================================================= */

function addToCart(
    productId,
    quantity = 1
) {

    const product =
        products.find(
            item =>
                String(item.id) ===
                String(productId)
        );


    if (!product) {

        showToast(
            "Produit introuvable.",
            "error"
        );

        return;

    }


    if (
        Number(product.stock) <= 0
    ) {

        showToast(
            "Ce produit est actuellement indisponible.",
            "error"
        );

        return;

    }


    const existing =
        cart.find(
            item =>
                String(item.id) ===
                String(productId)
        );


    if (existing) {

        const newQuantity =
            existing.quantity +
            quantity;


        if (
            newQuantity >
            Number(product.stock)
        ) {

            showToast(
                `Stock disponible : ${product.stock}`,
                "error"
            );

            return;

        }


        existing.quantity =
            newQuantity;

    }

    else {

        cart.push({

            id: productId,

            quantity:
                quantity

        });

    }


    saveCart();

    updateCart();


    showToast(
        `${product.name} ajouté au panier.`,
        "success"
    );

}


/* =========================================================
   31. QUANTITÉ
========================================================= */

function changeQuantity(
    productId,
    amount
) {

    const item =
        cart.find(
            cartItem =>
                String(cartItem.id) ===
                String(productId)
        );


    if (!item) return;


    const product =
        products.find(
            productItem =>
                String(productItem.id) ===
                String(productId)
        );


    if (!product) return;


    const newQuantity =
        item.quantity +
        amount;


    if (
        newQuantity <= 0
    ) {

        removeFromCart(
            productId
        );

        return;

    }


    if (
        newQuantity >
        Number(product.stock)
    ) {

        showToast(
            `Stock maximum : ${product.stock}`,
            "error"
        );

        return;

    }


    item.quantity =
        newQuantity;


    saveCart();

    updateCart();

}


/* =========================================================
   32. SUPPRIMER DU PANIER
========================================================= */

function removeFromCart(
    productId
) {

    const product =
        products.find(
            item =>
                String(item.id) ===
                String(productId)
        );


    cart =
        cart.filter(
            item =>
                String(item.id) !==
                String(productId)
        );


    saveCart();

    updateCart();


    if (product) {

        showToast(
            `${product.name} retiré du panier.`,
            "success"
        );

    }

}


/* =========================================================
   33. VIDER PANIER
========================================================= */

function clearCart() {

    cart = [];

    saveCart();

    updateCart();

}


/* =========================================================
   34. PRODUITS DU PANIER
========================================================= */

function getCartItems() {

    return cart

        .map(cartItem => {

            const product =
                products.find(
                    item =>
                        String(item.id) ===
                        String(cartItem.id)
                );


            if (!product)
                return null;


            return {

                ...product,

                quantity:
                    cartItem.quantity

            };

        })

        .filter(Boolean);

}


/* =========================================================
   35. SOUS-TOTAL
========================================================= */

function getCartSubtotal() {

    return getCartItems()
        .reduce(

            (
                total,
                item
            ) =>

                total +
                (
                    Number(item.price) *
                    Number(item.quantity)
                ),

            0

        );

}


/* =========================================================
   36. QUANTITÉ TOTALE
========================================================= */

function getCartQuantity() {

    return cart.reduce(

        (
            total,
            item
        ) =>

            total +
            Number(item.quantity || 0),

        0

    );

}


/* =========================================================
   37. LIVRAISON
========================================================= */

function getDeliveryFee() {

    return getCartQuantity() > 0

        ? CONFIG.deliveryFee

        : 0;

}


/* =========================================================
   38. TOTAL
========================================================= */

function getCartTotal() {

    return (

        getCartSubtotal() +

        getDeliveryFee()

    );

}


/* =========================================================
   39. MISE À JOUR PANIER
========================================================= */

function updateCart() {

    const items =
        getCartItems();


    const quantity =
        getCartQuantity();


    const subtotal =
        getCartSubtotal();


    const delivery =
        getDeliveryFee();


    const total =
        subtotal +
        delivery;


    if (DOM.cartCount) {

        DOM.cartCount.textContent =
            quantity;

    }


    if (DOM.cartSubtotal) {

        DOM.cartSubtotal.textContent =
            formatPrice(
                subtotal
            );

    }


    if (DOM.cartDelivery) {

        DOM.cartDelivery.textContent =

            quantity > 0

                ? formatPrice(
                    delivery
                )

                : "À confirmer";

    }


    if (DOM.cartTotal) {

        DOM.cartTotal.textContent =
            formatPrice(
                total
            );

    }


    if (!DOM.cartItems)
        return;


    if (
        items.length === 0
    ) {

        DOM.cartItems.innerHTML =
            "";


        DOM.emptyCart
            ?.removeAttribute(
                "hidden"
            );


        DOM.cartFooter
            ?.setAttribute(
                "hidden",
                ""
            );


        return;

    }


    DOM.emptyCart
        ?.setAttribute(
            "hidden",
            ""
        );


    DOM.cartFooter
        ?.removeAttribute(
            "hidden"
        );


    DOM.cartItems.innerHTML =

        items

            .map(
                item =>
                    createCartItem(
                        item
                    )
            )

            .join("");

}


/* =========================================================
   40. ITEM PANIER
========================================================= */
/*
    Avant : cette fonction appelait directement
    supabase.storage.from(...).getPublicUrl(...), ce qui est
    fragile (échoue si `supabase` n'est pas encore initialisé)
    et fait doublon avec getStorageUrl()/getProductImageUrl()
    (section 1) qui gère déjà tous les cas (URL déjà complète,
    chemin relatif, etc.) sans dépendre du client Supabase.
*/
function getSupabaseImageUrl(image) {
    return getStorageUrl(image, STORAGE_BUCKETS.images);
}

function createCartItem(item) {

    const imageUrl =
        getSupabaseImageUrl(
            item.image
        );

    const imageHTML =
        imageUrl
            ? `
                <img
                    src="${escapeHTML(imageUrl)}"
                    alt="${escapeHTML(item.name)}"
                    loading="lazy"
                    onerror="
                        this.style.display='none';
                        this.parentElement
                            .classList.add('image-error');
                    "
                >
            `
            : `
                <span class="cart-item-emoji">
                    ${escapeHTML(
                        item.emoji || "🐔"
                    )}
                </span>
            `;

    return `
        <div
            class="cart-item"
            data-id="${escapeHTML(
                String(item.id)
            )}"
        >

            <div class="cart-item-image">

                ${imageHTML}

            </div>

            <div>

                <div class="cart-item-name">
                    ${escapeHTML(
                        item.name
                    )}
                </div>

                <div class="cart-item-price">
                    ${formatPrice(
                        item.price
                    )}
                </div>

                <div class="quantity-controls">

                    <button
                        type="button"
                        data-cart-action="decrease"
                        data-id="${escapeHTML(
                            String(item.id)
                        )}"
                        aria-label="Diminuer la quantité"
                    >
                        <i class="fa-solid fa-minus"></i>
                    </button>

                    <span>
                        ${item.quantity}
                    </span>

                    <button
                        type="button"
                        data-cart-action="increase"
                        data-id="${escapeHTML(
                            String(item.id)
                        )}"
                        aria-label="Augmenter la quantité"
                    >
                        <i class="fa-solid fa-plus"></i>
                    </button>

                </div>

            </div>

            <button
                class="cart-item-remove"
                type="button"
                data-cart-action="remove"
                data-id="${escapeHTML(
                    String(item.id)
                )}"
                aria-label="Supprimer du panier"
            >
                <i class="fa-solid fa-trash"></i>
            </button>

        </div>
    `;
}


/* =========================================================
   41. CHECKOUT
========================================================= */

function initCheckout() {

    DOM.checkoutBtn?.addEventListener(
        "click",
        openCheckout
    );


    DOM.closeCheckout?.addEventListener(
        "click",
        closeCheckoutModal
    );


    DOM.checkoutModal?.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                DOM.checkoutModal
            ) {

                closeCheckoutModal();

            }

        }
    );


    DOM.checkoutForm?.addEventListener(
        "submit",
        handleCheckout
    );


    DOM.closeSuccess?.addEventListener(
        "click",
        closeSuccessModal
    );


    DOM.successModal?.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                DOM.successModal
            ) {

                closeSuccessModal();

            }

        }
    );


    DOM.successContinue?.addEventListener(
        "click",
        () => {

            closeSuccessModal();


            window.scrollTo({

                top: 0,

                behavior:
                    "smooth"

            });

        }
    );


    DOM.whatsappBtn?.addEventListener(
        "click",
        sendOrderToWhatsApp
    );

}


/* =========================================================
   42. OUVRIR CHECKOUT
========================================================= */

function openCheckout() {

    if (
        cart.length === 0
    ) {

        showToast(
            "Votre panier est vide.",
            "error"
        );

        return;

    }


    closeCart();

    renderCheckoutSummary();


    DOM.checkoutModal
        ?.classList
        .add("open");


    DOM.body
        .classList
        .add("no-scroll");

}


/* =========================================================
   43. FERMER CHECKOUT
========================================================= */

function closeCheckoutModal() {

    DOM.checkoutModal
        ?.classList
        .remove("open");


    DOM.body
        .classList
        .remove("no-scroll");

}


/* =========================================================
   44. RÉSUMÉ CHECKOUT
========================================================= */

function renderCheckoutSummary() {

    const items =
        getCartItems();


    const delivery =
        getDeliveryFee();


    const total =
        getCartTotal();


    if (
        DOM.checkoutSummaryItems
    ) {

        DOM.checkoutSummaryItems.innerHTML = `

            ${items

                .map(
                    item => `

                        <div
                            class="checkout-summary-item"
                        >

                            <span>

                                ${escapeHTML(
                                    item.name
                                )}

                                ×
                                ${item.quantity}

                            </span>


                            <strong>

                                ${formatPrice(
                                    item.price *
                                    item.quantity
                                )}

                            </strong>

                        </div>

                    `
                )

                .join("")}


            <div
                class="checkout-summary-item"
            >

                <span>
                    Livraison
                </span>


                <strong>

                    ${formatPrice(
                        delivery
                    )}

                </strong>

            </div>

        `;

    }


    if (
        DOM.checkoutTotal
    ) {

        DOM.checkoutTotal.textContent =
            formatPrice(
                total
            );

    }

}


/* =========================================================
   45. CHECKOUT
========================================================= */

async function handleCheckout(event) {

    event.preventDefault();


    if (
        cart.length === 0
    ) {

        showToast(
            "Votre panier est vide.",
            "error"
        );


        closeCheckoutModal();

        return;

    }


    const formData =
        new FormData(
            DOM.checkoutForm
        );


    const customer = {

        name:
            String(
                formData.get(
                    "customerName"
                ) || ""
            ).trim(),

        phone:
            String(
                formData.get(
                    "customerPhone"
                ) || ""
            ).trim(),

        address:
            String(
                formData.get(
                    "customerAddress"
                ) || ""
            ).trim(),

        city:
            String(
                formData.get(
                    "customerCity"
                ) || ""
            ).trim(),

        email:
            String(
                formData.get(
                    "customerEmail"
                ) || ""
            ).trim(),

        note:
            String(
                formData.get(
                    "customerNote"
                ) || ""
            ).trim()

    };


    if (
        !customer.name ||
        !customer.phone ||
        !customer.address
    ) {

        showToast(
            "Veuillez remplir les champs obligatoires.",
            "error"
        );

        return;

    }


    const items =
        getCartItems();

    const subtotal =
        getCartSubtotal();

    const delivery =
        getDeliveryFee();

    const total =
        getCartTotal();

    const orderNumber =
        generateOrderNumber();


    const submitLabel =
        DOM.checkoutSubmitBtn
            ? DOM.checkoutSubmitBtn.innerHTML
            : "";

    if (DOM.checkoutSubmitBtn) {

        DOM.checkoutSubmitBtn.disabled =
            true;

        DOM.checkoutSubmitBtn.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            Enregistrement...
        `;

    }


    /*
        IMPORTANT :

        Avant, une commande passée depuis le panier de la
        boutique (index.html) n'était enregistrée qu'en
        localStorage : elle n'apparaissait jamais dans
        Supabase, contrairement à une commande passée depuis
        une fiche produit (produit.html). On aligne donc les
        deux parcours : la commande est enregistrée dans les
        tables Supabase "orders" / "order_items", avec un
        repli silencieux (la commande reste valable en local +
        WhatsApp) si Supabase est indisponible ou si les
        tables n'existent pas encore.
    */
    if (supabase) {

        try {

            const {
                data,
                error
            } = await supabase
                .from("orders")
                .insert({
                    order_number: orderNumber,
                    customer_name: customer.name,
                    customer_phone: customer.phone,
                    customer_address: customer.address,
                    customer_city: customer.city,
                    customer_email: customer.email,
                    customer_note: customer.note,
                    subtotal,
                    delivery_fee: delivery,
                    total,
                    status: "pending"
                })
                .select()
                .single();

            if (error) {

                console.error(
                    "Erreur création commande Supabase :",
                    error
                );

            } else if (data) {

                const orderItems =
                    items.map(item => ({

                        order_id: data.id,

                        product_id: item.id,

                        quantity: item.quantity,

                        unit_price: item.price,

                        total:
                            Number(item.price) *
                            item.quantity

                    }));

                const itemsResult =
                    await supabase
                        .from("order_items")
                        .insert(orderItems);

                if (itemsResult.error) {

                    console.warn(
                        "order_items non enregistré :",
                        itemsResult.error
                    );

                }


                /*
                    Décrément du stock (best-effort) : la
                    commande reste valable même si cette mise
                    à jour échoue.
                */
                await Promise.all(
                    items.map(item => {

                        const newStock =
                            Math.max(
                                0,
                                Number(item.stock || 0) -
                                Number(item.quantity)
                            );

                        return supabase
                            .from("products")
                            .update({ stock: newStock })
                            .eq("id", item.id)
                            .then(({ error: stockError }) => {

                                if (stockError) {

                                    console.warn(
                                        "Stock non mis à jour :",
                                        stockError
                                    );

                                    return;

                                }

                                const product =
                                    products.find(
                                        p =>
                                            String(p.id) ===
                                            String(item.id)
                                    );

                                if (product) {

                                    product.stock =
                                        newStock;

                                }

                            });

                    })
                );

            }

        } catch (error) {

            console.error(
                "Erreur Supabase lors de la commande :",
                error
            );

        }

    }


    const order = {

        id: orderNumber,

        date:
            new Date()
                .toISOString(),

        customer,

        items,

        subtotal,

        delivery,

        total

    };


    saveOrder(order);


    currentOrder =
        order;


    window.currentOrder =
        order;


    if (DOM.orderNumber) {

        DOM.orderNumber.textContent =
            order.id;

    }


    if (DOM.checkoutSubmitBtn) {

        DOM.checkoutSubmitBtn.disabled =
            false;

        DOM.checkoutSubmitBtn.innerHTML =
            submitLabel;

    }


    DOM.checkoutForm
        ?.reset();


    closeCheckoutModal();

    clearCart();

    renderProducts();


    DOM.successModal
        ?.classList
        .add("open");


    DOM.body
        .classList
        .add("no-scroll");


    showToast(
        "Commande enregistrée avec succès.",
        "success"
    );

}


/* =========================================================
   46. COMMANDES LOCALES
========================================================= */

function saveOrder(order) {

    let orders = [];


    try {

        const saved =
            localStorage.getItem(
                CONFIG.storage.orders
            );


        orders =
            saved
                ? JSON.parse(saved)
                : [];

    } catch {

        orders = [];

    }


    orders.push(
        order
    );


    localStorage.setItem(

        CONFIG.storage.orders,

        JSON.stringify(
            orders
        )

    );

}


/* =========================================================
   47. MODAL SUCCÈS
========================================================= */

function closeSuccessModal() {

    DOM.successModal
        ?.classList
        .remove("open");


    DOM.body
        .classList
        .remove("no-scroll");

}


/* =========================================================
   48. WHATSAPP
========================================================= */

function sendOrderToWhatsApp() {

    const order =
        currentOrder ||
        window.currentOrder;


    if (!order) {

        showToast(
            "Commande introuvable.",
            "error"
        );

        return;

    }


    let message = "";


    message +=
        "🐔 *NOUVELLE COMMANDE ADEFARM TOR*";


    message +=
        "\n\n";


    message +=
        `📋 Commande : ${order.id}`;


    message +=
        "\n";


    message +=
        `👤 Client : ${order.customer.name}`;


    message +=
        "\n";


    message +=
        `📞 Téléphone : ${order.customer.phone}`;


    message +=
        "\n";


    message +=
        `📍 Adresse : ${order.customer.address}`;


    message +=
        "\n";


    if (
        order.customer.city
    ) {

        message +=
            `🏙️ Ville : ${order.customer.city}`;

        message +=
            "\n";

    }


    message +=
        "\n🛒 *PRODUITS*";


    message +=
        "\n";


    order.items.forEach(
        item => {

            message +=

                `• ${item.name} × ${item.quantity} = ${formatPrice(
                    item.price *
                    item.quantity
                )}`;

            message +=
                "\n";

        }
    );


    message +=
        "\n";


    message +=
        `💰 Sous-total : ${formatPrice(
            order.subtotal
        )}`;


    message +=
        "\n";


    message +=
        `🚚 Livraison : ${formatPrice(
            order.delivery
        )}`;


    message +=
        "\n";


    message +=
        `💵 *TOTAL : ${formatPrice(
            order.total
        )}*`;


    if (
        order.customer.note
    ) {

        message +=
            "\n\n";


        message +=
            `📝 Note : ${order.customer.note}`;

    }


    const url =

        `https://wa.me/${CONFIG.whatsappNumber}` +

        `?text=${encodeURIComponent(
            message
        )}`;


    window.open(
        url,
        "_blank",
        "noopener,noreferrer"
    );

}


/* =========================================================
   49. TOAST
========================================================= */

function showToast(
    message,
    type = "success"
) {

    if (
        !DOM.toastContainer
    ) {

        console.log(
            message
        );

        return;

    }


    const toast =
        document.createElement(
            "div"
        );


    toast.className =
        `toast ${type}`;


    const icon =

        type === "error"

            ? "fa-circle-exclamation"

            : "fa-circle-check";


    toast.innerHTML = `

        <i
            class="fa-solid ${icon}"
        ></i>


        <span>

            ${escapeHTML(
                message
            )}

        </span>

    `;


    DOM.toastContainer
        .appendChild(
            toast
        );


    setTimeout(
        () => {

            toast.classList.add(
                "removing"
            );


            setTimeout(
                () => {

                    toast.remove();

                },
                250
            );

        },
        3000
    );

}


/* =========================================================
   50. SCROLL
========================================================= */

function initScroll() {

    const onScroll =
        () => {

            const scrolled =
                window.scrollY >
                20;


            DOM.header
                ?.classList
                .toggle(
                    "scrolled",
                    scrolled
                );


            if (
                DOM.backTop
            ) {

                DOM.backTop
                    .classList
                    .toggle(

                        "visible",

                        window.scrollY >
                        500

                    );

            }

        };


    window.addEventListener(
        "scroll",
        onScroll,
        {
            passive: true
        }
    );


    onScroll();


    DOM.backTop?.addEventListener(
        "click",
        () => {

            window.scrollTo({

                top: 0,

                behavior:
                    "smooth"

            });

        }
    );

}


/* =========================================================
   51. ANNÉE FOOTER
========================================================= */

function setCurrentYear() {

    if (
        DOM.currentYear
    ) {

        DOM.currentYear.textContent =
            new Date()
                .getFullYear();

    }

}


/* =========================================================
   52. RACCOURCIS CLAVIER
========================================================= */

document.addEventListener(
    "keydown",
    event => {

        /*
            Ctrl + K
        */

        if (
            event.ctrlKey &&
            event.key.toLowerCase() ===
            "k"
        ) {

            event.preventDefault();


            DOM.searchPanel
                ?.classList
                .add("open");


            DOM.searchInput
                ?.focus();

        }


        /*
            Escape
        */

        if (
            event.key ===
            "Escape"
        ) {

            closeSearchPanel();

        }

    }
);


/* =========================================================
   53. PROTECTION ERREURS
========================================================= */

window.addEventListener(
    "error",
    event => {

        console.error(
            "Erreur JavaScript :",
            event.error
        );

    }
);


/* =========================================================
   54. API PUBLIQUE
========================================================= */

window.adefarmtor = {

    /*
        Produits
    */

    get products() {

        return products;

    },


    /*
        Panier
    */

    get cart() {

        return cart;

    },


    /*
        Favoris
    */

    get favorites() {

        return favorites;

    },


    /*
        Fonctions
    */

    addToCart,

    removeFromCart,

    changeQuantity,

    clearCart,

    toggleFavorite,

    resetProducts,

    openCart,

    closeCart,

    openCheckout,

    formatPrice,

    loadProducts,

    renderProducts,

    getCartItems,

    getCartSubtotal,

    getCartTotal

};


/* =========================================================
   FIN APP.JS 2.0
========================================================= */
