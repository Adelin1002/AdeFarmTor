
/* =========================================================
   ADE FARM TOR — APP.JS
   Boutique locale de coqs, poules et œufs
   Backend : aucun
   Data : JavaScript / localStorage
========================================================= */

"use strict";


/* =========================================================
   1. CONFIGURATION
========================================================= */

const CONFIG = {
    currency: "Ar",
    deliveryFee: 3000,

    // Remplace par ton numéro WhatsApp.
    // Format international sans + ni espaces.
    whatsappNumber: "261381130208",

    storage: {
        cart: "adefarmtor_cart",
        favorites: "adefarmtor_favorites",
        orders: "adefarmtor_orders"
    }
};


/* =========================================================
   2. ÉTAT DE L'APPLICATION
   (les produits viennent de data/products.js, chargé avant ce fichier)
========================================================= */

let cart = loadCart();
let favorites = loadFavorites();

let currentFilter = "all";
let searchTerm = "";
let currentSort = "default";


/* =========================================================
   3. DOM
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

    categoryCards: document.querySelectorAll(".category-card"),
    footerFilterLinks: document.querySelectorAll("[data-footer-filter]"),

    cartBtn: document.querySelector("#cartBtn"),
    cartCount: document.querySelector("#cartCount"),

    cartSidebar: document.querySelector("#cartSidebar"),
    cartOverlay: document.querySelector("#cartOverlay"),
    cartItems: document.querySelector("#cartItems"),
    cartFooter: document.querySelector("#cartFooter"),

    cartSubtotal: document.querySelector("#cartSubtotal"),
    cartDelivery: document.querySelector("#cartDelivery"),
    cartTotal: document.querySelector("#cartTotal"),

    emptyCart: document.querySelector("#emptyCart"),
    continueShopping: document.querySelector("#continueShopping"),
    closeCart: document.querySelector("#closeCart"),

    searchBtn: document.querySelector("#searchBtn"),
    searchPanel: document.querySelector("#searchPanel"),
    searchInput: document.querySelector("#searchInput"),
    closeSearch: document.querySelector("#closeSearch"),

    menuBtn: document.querySelector("#menuBtn"),
    mobileMenu: document.querySelector("#mobileMenu"),

    checkoutBtn: document.querySelector("#checkoutBtn"),

    checkoutModal: document.querySelector("#checkoutModal"),
    closeCheckout: document.querySelector("#closeCheckout"),

    checkoutForm: document.querySelector("#checkoutForm"),
    checkoutSummaryItems: document.querySelector("#checkoutSummaryItems"),
    checkoutTotal: document.querySelector("#checkoutTotal"),

    successModal: document.querySelector("#successModal"),
    closeSuccess: document.querySelector("#closeSuccess"),
    orderNumber: document.querySelector("#orderNumber"),
    successContinue: document.querySelector("#successContinue"),
    whatsappBtn: document.querySelector("#whatsappBtn"),

    backTop: document.querySelector("#backTop"),

    toastContainer: document.querySelector("#toastContainer"),

    currentYear: document.querySelector("#currentYear")
};


/* =========================================================
   4. INITIALISATION
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    initNavigation();
    initSearch();
    initFilters();
    initCategoryShortcuts();
    initCart();
    initCheckout();
    initScroll();

    applyUrlParams();

    renderProducts();
    updateCart();
    setCurrentYear();

});


// Permet à d'autres pages (ex. produit.html) de rediriger vers la
// boutique avec un filtre ou une recherche déjà appliqués :
// index.html?filter=coq#produits
function applyUrlParams() {

    const params = new URLSearchParams(window.location.search);

    const filter = params.get("filter");

    const search = params.get("search");


    if (filter) {

        currentFilter = filter;

        document
            .querySelectorAll(".filter-btn")
            .forEach(btn => {

                btn.classList.toggle(
                    "active",
                    (btn.dataset.filter || "all") === filter
                );

            });

    }


    if (search && DOM.searchInput) {

        DOM.searchInput.value = search;

        searchTerm = search.trim().toLowerCase();

    }

}


/* =========================================================
   5. UTILITAIRES
========================================================= */

function formatPrice(price) {

    return new Intl.NumberFormat("fr-FR").format(price) + " " + CONFIG.currency;

}


function escapeHTML(value) {

    const div = document.createElement("div");

    div.textContent = value ?? "";

    return div.innerHTML;

}


function generateOrderNumber() {

    const now = new Date();

    const year = now.getFullYear();

    const random = Math.floor(1000 + Math.random() * 9000);

    return `MP-${year}-${random}`;

}


function saveCart() {

    localStorage.setItem(
        CONFIG.storage.cart,
        JSON.stringify(cart)
    );

}


function loadCart() {

    try {

        const saved = localStorage.getItem(
            CONFIG.storage.cart
        );

        return saved ? JSON.parse(saved) : [];

    } catch (error) {

        console.error("Erreur chargement panier :", error);

        return [];

    }

}


function saveFavorites() {

    localStorage.setItem(
        CONFIG.storage.favorites,
        JSON.stringify(favorites)
    );

}


function loadFavorites() {

    try {

        const saved = localStorage.getItem(
            CONFIG.storage.favorites
        );

        return saved ? JSON.parse(saved) : [];

    } catch (error) {

        console.error("Erreur chargement favoris :", error);

        return [];

    }

}


/* =========================================================
   6. NAVIGATION
========================================================= */

function initNavigation() {

    DOM.menuBtn?.addEventListener("click", () => {

        const isOpen = DOM.mobileMenu?.classList.toggle("open");

        DOM.menuBtn.setAttribute("aria-expanded", String(Boolean(isOpen)));

        DOM.body.classList.toggle("no-scroll", Boolean(isOpen));

    });


    document.querySelectorAll(".mobile-link").forEach(link => {

        link.addEventListener("click", () => {

            DOM.mobileMenu?.classList.remove("open");

            DOM.menuBtn?.setAttribute("aria-expanded", "false");

            DOM.body.classList.remove("no-scroll");

        });

    });


    const navLinks = document.querySelectorAll(".nav-link");

    navLinks.forEach(link => {

        link.addEventListener("click", () => {

            navLinks.forEach(item => item.classList.remove("active"));

            link.classList.add("active");

        });

    });


    // Scrollspy : met en surbrillance le lien de la section visible
    const sections = ["accueil", "produits", "categories", "apropos", "contact"]
        .map(id => document.getElementById(id))
        .filter(Boolean);

    if (sections.length && "IntersectionObserver" in window) {

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) return;

                const id = entry.target.id;

                navLinks.forEach(link => {

                    link.classList.toggle(
                        "active",
                        link.getAttribute("href") === `#${id}`
                    );

                });

            });

        }, {
            rootMargin: "-45% 0px -50% 0px",
            threshold: 0
        });

        sections.forEach(section => observer.observe(section));

    }

}


/* =========================================================
   7. RECHERCHE
========================================================= */

function initSearch() {

    DOM.searchBtn?.addEventListener("click", () => {

        DOM.searchPanel?.classList.toggle("open");

        if (DOM.searchPanel?.classList.contains("open")) {

            setTimeout(() => {

                DOM.searchInput?.focus();

            }, 100);

        }

    });


    DOM.closeSearch?.addEventListener("click", () => {

        closeSearchPanel();

    });


    DOM.searchInput?.addEventListener("input", event => {

        searchTerm = event.target.value.trim().toLowerCase();

        renderProducts();

    });


    DOM.searchInput?.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeSearchPanel();

        }

    });

}


function closeSearchPanel() {

    DOM.searchPanel?.classList.remove("open");

}


/* =========================================================
   8. FILTRES
========================================================= */

function initFilters() {

    DOM.filters?.addEventListener("click", event => {

        const button = event.target.closest(".filter-btn");

        if (!button) return;

        setActiveFilter(button.dataset.filter || "all");

    });


    DOM.resetFilters?.addEventListener("click", () => {

        resetProducts();

    });


    DOM.viewAllBtn?.addEventListener("click", () => {

        resetProducts();

        document.querySelector("#produits")?.scrollIntoView({ behavior: "smooth" });

    });


    DOM.sortSelect?.addEventListener("change", event => {

        currentSort = event.target.value || "default";

        renderProducts();

    });

}


function setActiveFilter(filter) {

    currentFilter = filter;

    document
        .querySelectorAll(".filter-btn")
        .forEach(btn => {

            btn.classList.toggle(
                "active",
                (btn.dataset.filter || "all") === filter
            );

        });

    renderProducts();

}


// Cartes "Catégories" (section catégories) + liens du footer
function initCategoryShortcuts() {

    DOM.categoryCards.forEach(card => {

        card.addEventListener("click", () => {

            const category = card.dataset.category;

            if (!category) return;

            setActiveFilter(category);

            document.querySelector("#produits")?.scrollIntoView({ behavior: "smooth" });

        });

    });


    DOM.footerFilterLinks.forEach(link => {

        link.addEventListener("click", () => {

            const category = link.dataset.footerFilter;

            if (!category) return;

            setActiveFilter(category);
            // le lien pointe déjà vers #produits : le navigateur gère le scroll

        });

    });

}


/* =========================================================
   9. PRODUITS
========================================================= */

function getFilteredProducts() {

    const filtered = products.filter(product => {

        const matchesFilter =
            currentFilter === "all" ||
            product.type === currentFilter;

        const searchableText = `
            ${product.name}
            ${product.category}
            ${product.description}
        `.toLowerCase();

        const matchesSearch =
            !searchTerm ||
            searchableText.includes(searchTerm);

        return matchesFilter && matchesSearch;

    });


    const sorted = [...filtered];

    if (currentSort === "price-asc") {

        sorted.sort((a, b) => a.price - b.price);

    } else if (currentSort === "price-desc") {

        sorted.sort((a, b) => b.price - a.price);

    } else if (currentSort === "name-asc") {

        sorted.sort((a, b) => a.name.localeCompare(b.name, "fr"));

    }


    return sorted;

}


function renderProducts() {

    if (!DOM.productsGrid) return;

    const filteredProducts = getFilteredProducts();

    if (DOM.productsCount) {

        DOM.productsCount.textContent =
            filteredProducts.length <= 1
                ? `${filteredProducts.length} produit`
                : `${filteredProducts.length} produits`;

    }

    if (filteredProducts.length === 0) {

        DOM.productsGrid.setAttribute("hidden", "");

        DOM.emptyProducts?.removeAttribute("hidden");

        return;

    }

    DOM.productsGrid.removeAttribute("hidden");

    DOM.emptyProducts?.setAttribute("hidden", "");

    DOM.productsGrid.innerHTML = filteredProducts
        .map(product => createProductCard(product))
        .join("");

    attachProductEvents();

}


function createProductCard(product) {

    const isFavorite = favorites.includes(product.id);

    const isOutOfStock = product.stock <= 0;

    const badgeClass =
        product.badge?.toLowerCase().includes("nouveau")
            ? "new"
            : isOutOfStock
                ? "out"
                : "";

    const displayBadge = isOutOfStock ? "Épuisé" : product.badge;


    const imageHTML = product.image

        ? `
            <img
                src="${escapeHTML(product.image)}"
                alt="${escapeHTML(product.name)}"
                loading="lazy"
            >
        `

        : `
            <div class="product-placeholder">
                ${product.emoji}
            </div>
        `;


    return `
        <article
            class="product-card${isOutOfStock ? " out-of-stock" : ""}"
            data-product-id="${product.id}"
        >

            <div class="product-image">

                ${displayBadge ? `
                    <span class="product-badge ${isOutOfStock ? "out" : badgeClass}">
                        ${escapeHTML(displayBadge)}
                    </span>
                ` : ""}

                <button
                    class="product-favorite ${isFavorite ? "active" : ""}"
                    data-action="favorite"
                    data-id="${product.id}"
                    aria-label="${isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}"
                    type="button"
                >
                    <i class="${isFavorite ? "fa-solid" : "fa-regular"} fa-heart"></i>
                </button>

                <button
                    class="product-quickview"
                    data-action="details"
                    data-id="${product.id}"
                    type="button"
                    aria-label="Voir la fiche détaillée"
                    title="Voir la fiche détaillée (ou double-cliquez sur la photo)"
                >
                    <i class="fa-solid fa-expand"></i>
                </button>

                ${imageHTML}

            </div>


            <div class="product-content">

                <span class="product-category">
                    ${escapeHTML(product.category)}
                </span>

                <a
                    href="produit.html?id=${product.id}"
                    class="product-name"
                >
                    ${escapeHTML(product.name)}
                </a>

                <p class="product-description">
                    ${escapeHTML(product.description)}
                </p>

                <a
                    href="produit.html?id=${product.id}#discussion"
                    class="product-discussion-link"
                >
                    <i class="fa-regular fa-comment"></i>

                    <span>
                        ${window.CommentsStore ? window.CommentsStore.count(product.id) : 0} avis
                    </span>
                </a>

                <div class="product-bottom">

                    <div>

                        <div class="product-price">
                            ${formatPrice(product.price)}
                        </div>

                        <span class="product-unit">
                            ${escapeHTML(product.unit)}
                        </span>

                    </div>


                    <button
                        class="add-cart-btn"
                        data-action="add"
                        data-id="${product.id}"
                        type="button"
                        ${isOutOfStock ? "disabled" : ""}
                        aria-label="Ajouter au panier"
                    >
                        <i class="fa-solid fa-cart-plus"></i>
                    </button>

                </div>

            </div>

        </article>
    `;

}


function attachProductEvents() {

    document
        .querySelectorAll("[data-action='add']")
        .forEach(button => {

            button.addEventListener("click", () => {

                const id = Number(button.dataset.id);

                addToCart(id);

            });

        });


    document
        .querySelectorAll("[data-action='favorite']")
        .forEach(button => {

            button.addEventListener("click", () => {

                const id = Number(button.dataset.id);

                toggleFavorite(id);

            });

        });


    document
        .querySelectorAll("[data-action='details']")
        .forEach(button => {

            button.addEventListener("click", () => {

                goToProductDetail(button.dataset.id);

            });

        });


    // Double-clic sur la photo → fiche détaillée du produit
    document
        .querySelectorAll(".product-image")
        .forEach(imageWrap => {

            imageWrap.addEventListener("dblclick", () => {

                const id = imageWrap.closest(".product-card")?.dataset.productId;

                if (id) goToProductDetail(id);

            });

        });

}


function goToProductDetail(id) {

    window.location.href = `produit.html?id=${id}`;

}


function resetProducts() {

    currentFilter = "all";

    searchTerm = "";

    currentSort = "default";

    if (DOM.searchInput) {

        DOM.searchInput.value = "";

    }

    if (DOM.sortSelect) {

        DOM.sortSelect.value = "default";

    }

    document
        .querySelectorAll(".filter-btn")
        .forEach(btn => {

            btn.classList.toggle(
                "active",
                (btn.dataset.filter || "all") === "all"
            );

        });

    renderProducts();

}


function toggleFavorite(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;


    if (favorites.includes(productId)) {

        favorites = favorites.filter(id => id !== productId);

        showToast(`${product.name} retiré des favoris.`, "success");

    } else {

        favorites.push(productId);

        showToast(`${product.name} ajouté aux favoris.`, "success");

    }


    saveFavorites();

    renderProducts();

}


/* =========================================================
   10. PANIER
========================================================= */

function initCart() {

    DOM.cartBtn?.addEventListener("click", openCart);

    DOM.closeCart?.addEventListener("click", closeCart);

    DOM.cartOverlay?.addEventListener("click", closeCart);

    DOM.continueShopping?.addEventListener("click", () => {

        closeCart();

        document.querySelector("#produits")?.scrollIntoView({ behavior: "smooth" });

    });


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeCart();
            closeCheckoutModal();
            closeSuccessModal();
            closeSearchPanel();

        }

    });


    DOM.cartItems?.addEventListener("click", event => {

        const button = event.target.closest("[data-cart-action]");

        if (!button) return;

        const id = Number(button.dataset.id);

        const action = button.dataset.cartAction;


        if (action === "increase") {

            changeQuantity(id, 1);

        }


        if (action === "decrease") {

            changeQuantity(id, -1);

        }


        if (action === "remove") {

            removeFromCart(id);

        }

    });

}


function openCart() {

    DOM.cartSidebar?.classList.add("open");

    DOM.cartSidebar?.setAttribute("aria-hidden", "false");

    DOM.cartOverlay?.classList.add("open");

    DOM.body.classList.add("no-scroll");

}


function closeCart() {

    DOM.cartSidebar?.classList.remove("open");

    DOM.cartSidebar?.setAttribute("aria-hidden", "true");

    DOM.cartOverlay?.classList.remove("open");

    DOM.body.classList.remove("no-scroll");

}


function addToCart(productId, quantity = 1) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;


    if (product.stock <= 0) {

        showToast("Ce produit est actuellement indisponible.", "error");

        return;

    }


    const existing = cart.find(
        item => item.id === productId
    );


    if (existing) {

        const newQuantity = existing.quantity + quantity;


        if (newQuantity > product.stock) {

            showToast(`Stock disponible : ${product.stock}`, "error");

            return;

        }

        existing.quantity = newQuantity;

    } else {

        cart.push({
            id: productId,
            quantity: quantity
        });

    }


    saveCart();

    updateCart();

    showToast(`${product.name} ajouté au panier.`, "success");

}


function changeQuantity(productId, amount) {

    const item = cart.find(
        cartItem => cartItem.id === productId
    );

    if (!item) return;


    const product = products.find(
        productItem => productItem.id === productId
    );

    if (!product) return;


    const newQuantity = item.quantity + amount;


    if (newQuantity <= 0) {

        removeFromCart(productId);

        return;

    }


    if (newQuantity > product.stock) {

        showToast(`Stock maximum : ${product.stock}`, "error");

        return;

    }


    item.quantity = newQuantity;

    saveCart();

    updateCart();

}


function removeFromCart(productId) {

    const product = products.find(
        item => item.id === productId
    );


    cart = cart.filter(
        item => item.id !== productId
    );


    saveCart();

    updateCart();


    if (product) {

        showToast(`${product.name} retiré du panier.`, "success");

    }

}


function clearCart() {

    cart = [];

    saveCart();

    updateCart();

}


/* =========================================================
   11. CALCUL PANIER
========================================================= */

function getCartItems() {

    return cart
        .map(cartItem => {

            const product = products.find(
                item => item.id === cartItem.id
            );

            if (!product) return null;

            return {
                ...product,
                quantity: cartItem.quantity
            };

        })
        .filter(Boolean);

}


function getCartSubtotal() {

    return getCartItems().reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

}


function getCartQuantity() {

    return cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

}


function getDeliveryFee() {

    return getCartQuantity() > 0
        ? CONFIG.deliveryFee
        : 0;

}


function getCartTotal() {

    return getCartSubtotal() + getDeliveryFee();

}


/* =========================================================
   12. RENDU PANIER
========================================================= */

function updateCart() {

    const items = getCartItems();

    const quantity = getCartQuantity();

    const subtotal = getCartSubtotal();

    const delivery = getDeliveryFee();

    const total = subtotal + delivery;


    if (DOM.cartCount) {

        DOM.cartCount.textContent = quantity;

    }


    if (DOM.cartSubtotal) {

        DOM.cartSubtotal.textContent = formatPrice(subtotal);

    }


    if (DOM.cartDelivery) {

        DOM.cartDelivery.textContent =
            quantity > 0 ? formatPrice(delivery) : "À confirmer";

    }


    if (DOM.cartTotal) {

        DOM.cartTotal.textContent = formatPrice(total);

    }


    if (!DOM.cartItems) return;


    if (items.length === 0) {

        DOM.cartItems.innerHTML = "";

        DOM.emptyCart?.removeAttribute("hidden");

        DOM.cartFooter?.setAttribute("hidden", "");

        return;

    }


    DOM.emptyCart?.setAttribute("hidden", "");

    DOM.cartFooter?.removeAttribute("hidden");


    DOM.cartItems.innerHTML = items
        .map(item => createCartItem(item))
        .join("");

}


function createCartItem(item) {

    const imageHTML = item.image

        ? `
            <img
                src="${escapeHTML(item.image)}"
                alt="${escapeHTML(item.name)}"
            >
        `

        : `
            <span class="cart-item-emoji">
                ${item.emoji}
            </span>
        `;


    return `
        <div
            class="cart-item"
            data-id="${item.id}"
        >

            <div class="cart-item-image">
                ${imageHTML}
            </div>


            <div>

                <div class="cart-item-name">
                    ${escapeHTML(item.name)}
                </div>

                <div class="cart-item-price">
                    ${formatPrice(item.price)}
                </div>


                <div class="quantity-controls">

                    <button
                        type="button"
                        data-cart-action="decrease"
                        data-id="${item.id}"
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
                        data-id="${item.id}"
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
                data-id="${item.id}"
                aria-label="Supprimer du panier"
            >
                <i class="fa-solid fa-trash"></i>
            </button>

        </div>
    `;

}


/* =========================================================
   13. CHECKOUT
========================================================= */

function initCheckout() {

    DOM.checkoutBtn?.addEventListener("click", openCheckout);

    DOM.closeCheckout?.addEventListener("click", closeCheckoutModal);


    DOM.checkoutModal?.addEventListener("click", event => {

        if (event.target === DOM.checkoutModal) {

            closeCheckoutModal();

        }

    });


    DOM.checkoutForm?.addEventListener("submit", handleCheckout);


    DOM.closeSuccess?.addEventListener("click", closeSuccessModal);


    DOM.successModal?.addEventListener("click", event => {

        if (event.target === DOM.successModal) {

            closeSuccessModal();

        }

    });


    DOM.successContinue?.addEventListener("click", () => {

        closeSuccessModal();

        window.scrollTo({ top: 0, behavior: "smooth" });

    });


    DOM.whatsappBtn?.addEventListener("click", sendOrderToWhatsApp);

}


function openCheckout() {

    if (cart.length === 0) {

        showToast("Votre panier est vide.", "error");

        return;

    }


    closeCart();

    renderCheckoutSummary();

    DOM.checkoutModal?.classList.add("open");

    DOM.body.classList.add("no-scroll");

}


function closeCheckoutModal() {

    DOM.checkoutModal?.classList.remove("open");

    DOM.body.classList.remove("no-scroll");

}


function renderCheckoutSummary() {

    const items = getCartItems();

    const delivery = getDeliveryFee();

    const total = getCartTotal();


    if (DOM.checkoutSummaryItems) {

        DOM.checkoutSummaryItems.innerHTML = `

            ${items.map(item => `
                <div class="checkout-summary-item">

                    <span>
                        ${escapeHTML(item.name)} × ${item.quantity}
                    </span>

                    <strong>
                        ${formatPrice(item.price * item.quantity)}
                    </strong>

                </div>
            `).join("")}


            <div class="checkout-summary-item">

                <span>
                    Livraison
                </span>

                <strong>
                    ${formatPrice(delivery)}
                </strong>

            </div>

        `;

    }


    if (DOM.checkoutTotal) {

        DOM.checkoutTotal.textContent = formatPrice(total);

    }

}


function handleCheckout(event) {

    event.preventDefault();


    if (cart.length === 0) {

        showToast("Votre panier est vide.", "error");

        closeCheckoutModal();

        return;

    }


    const formData = new FormData(DOM.checkoutForm);


    const customer = {

        name: String(formData.get("customerName") || "").trim(),

        phone: String(formData.get("customerPhone") || "").trim(),

        address: String(formData.get("customerAddress") || "").trim(),

        city: String(formData.get("customerCity") || "").trim(),

        email: String(formData.get("customerEmail") || "").trim(),

        note: String(formData.get("customerNote") || "").trim()

    };


    if (!customer.name || !customer.phone || !customer.address) {

        showToast("Veuillez remplir les champs obligatoires.", "error");

        return;

    }


    const order = {

        id: generateOrderNumber(),

        date: new Date().toISOString(),

        customer,

        items: getCartItems(),

        subtotal: getCartSubtotal(),

        delivery: getDeliveryFee(),

        total: getCartTotal()

    };


    saveOrder(order);


    if (DOM.orderNumber) {

        DOM.orderNumber.textContent = order.id;

    }


    DOM.checkoutForm?.reset();

    closeCheckoutModal();

    clearCart();

    DOM.successModal?.classList.add("open");

    DOM.body.classList.add("no-scroll");

    window.currentOrder = order;

    showToast("Commande enregistrée avec succès.", "success");

}


/* =========================================================
   14. COMMANDES LOCALES
========================================================= */

function saveOrder(order) {

    let orders = [];

    try {

        const saved = localStorage.getItem(CONFIG.storage.orders);

        orders = saved ? JSON.parse(saved) : [];

    } catch {

        orders = [];

    }


    orders.push(order);


    localStorage.setItem(
        CONFIG.storage.orders,
        JSON.stringify(orders)
    );

}


/* =========================================================
   15. MODAL SUCCÈS
========================================================= */

function closeSuccessModal() {

    DOM.successModal?.classList.remove("open");

    DOM.body.classList.remove("no-scroll");

}


/* =========================================================
   16. WHATSAPP
========================================================= */

function sendOrderToWhatsApp() {

    const order = window.currentOrder;

    if (!order) {

        showToast("Commande introuvable.", "error");

        return;

    }


    let message = "";

    message += "🐔 *NOUVELLE COMMANDE ADEFARM TOR*";
    message += "\n\n";

    message += `📋 Commande : ${order.id}`;
    message += "\n";

    message += `👤 Client : ${order.customer.name}`;
    message += "\n";

    message += `📞 Téléphone : ${order.customer.phone}`;
    message += "\n";

    message += `📍 Adresse : ${order.customer.address}`;
    message += "\n";

    if (order.customer.city) {

        message += `🏙️ Ville : ${order.customer.city}`;
        message += "\n";

    }


    message += "\n🛒 *PRODUITS*";
    message += "\n";


    order.items.forEach(item => {

        message += `• ${item.name} × ${item.quantity} = ${formatPrice(item.price * item.quantity)}`;

        message += "\n";

    });


    message += "\n";

    message += `💰 Sous-total : ${formatPrice(order.subtotal)}`;
    message += "\n";

    message += `🚚 Livraison : ${formatPrice(order.delivery)}`;
    message += "\n";

    message += `💵 *TOTAL : ${formatPrice(order.total)}*`;

    if (order.customer.note) {

        message += "\n\n";

        message += `📝 Note : ${order.customer.note}`;

    }


    const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;


    window.open(url, "_blank", "noopener,noreferrer");

}


/* =========================================================
   17. TOAST / NOTIFICATIONS
========================================================= */

function showToast(message, type = "success") {

    if (!DOM.toastContainer) {

        console.log(message);

        return;

    }


    const toast = document.createElement("div");

    toast.className = `toast ${type}`;

    const icon = type === "error" ? "fa-circle-exclamation" : "fa-circle-check";

    toast.innerHTML = `

        <i class="fa-solid ${icon}"></i>

        <span>
            ${escapeHTML(message)}
        </span>

    `;

    DOM.toastContainer.appendChild(toast);


    setTimeout(() => {

        toast.classList.add("removing");

        setTimeout(() => {

            toast.remove();

        }, 250);

    }, 3000);

}


/* =========================================================
   18. SCROLL
========================================================= */

function initScroll() {

    const onScroll = () => {

        const scrolled = window.scrollY > 20;

        DOM.header?.classList.toggle("scrolled", scrolled);

        if (DOM.backTop) {

            DOM.backTop.classList.toggle("visible", window.scrollY > 500);

        }

    };

    window.addEventListener("scroll", onScroll, { passive: true });

    onScroll();


    DOM.backTop?.addEventListener("click", () => {

        window.scrollTo({ top: 0, behavior: "smooth" });

    });

}


/* =========================================================
   19. ANNÉE FOOTER
========================================================= */

function setCurrentYear() {

    if (DOM.currentYear) {

        DOM.currentYear.textContent = new Date().getFullYear();

    }

}


/* =========================================================
   20. RACCOURCIS CLAVIER
========================================================= */

document.addEventListener("keydown", event => {

    // Ctrl + K → ouvre la recherche
    if (event.ctrlKey && event.key.toLowerCase() === "k") {

        event.preventDefault();

        DOM.searchPanel?.classList.add("open");

        DOM.searchInput?.focus();

    }


    // Échap → ferme les panneaux ouverts
    if (event.key === "Escape") {

        closeSearchPanel();

    }

});


/* =========================================================
   21. PROTECTION SIMPLE
========================================================= */

window.addEventListener("error", event => {

    console.error("Erreur JavaScript :", event.error);

});


/* =========================================================
   22. API PUBLIQUE
========================================================= */

/*
   Ces fonctions peuvent être utilisées
   depuis la console du navigateur.

   Exemple :

   addToCart(1)

   toggleFavorite(3)

   resetProducts()
*/

window.adefarmtor = {

    products,

    cart,

    favorites,

    addToCart,

    removeFromCart,

    changeQuantity,

    clearCart,

    toggleFavorite,

    resetProducts,

    openCart,

    closeCart,

    openCheckout,

    formatPrice

};


/* =========================================================
   FIN APP.JS
========================================================= */
