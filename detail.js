
/* =========================================================
   DETAIL.JS
   Logique de la page fiche produit (produit.html)
   S'appuie sur les variables/fonctions globales définies
   dans app.js (products, cart, favorites, addToCart,
   toggleFavorite, formatPrice, escapeHTML, showToast, updateCart)
   et dans comments.js (CommentsStore).
========================================================= */

"use strict";


const DETAIL_DOM = {

    breadcrumbCurrent: document.querySelector("#breadcrumbCurrent"),

    productNotFound: document.querySelector("#productNotFound"),
    productDetail: document.querySelector("#productDetail"),

    detailImageWrap: document.querySelector("#detailImageWrap"),
    detailImage: document.querySelector("#detailImage"),
    detailPlaceholder: document.querySelector("#detailPlaceholder"),
    detailBadge: document.querySelector("#detailBadge"),
    detailFavorite: document.querySelector("#detailFavorite"),

    detailVideo: document.querySelector("#detailVideo"),
    detailVideoFallback: document.querySelector("#detailVideoFallback"),

    detailCategory: document.querySelector("#detailCategory"),
    detailName: document.querySelector("#detailName"),
    detailPrice: document.querySelector("#detailPrice"),
    detailUnit: document.querySelector("#detailUnit"),
    detailStock: document.querySelector("#detailStock"),
    detailDescription: document.querySelector("#detailDescription"),

    detailQty: document.querySelector("#detailQty"),
    detailQtyMinus: document.querySelector("#detailQtyMinus"),
    detailQtyPlus: document.querySelector("#detailQtyPlus"),
    detailAddBtn: document.querySelector("#detailAddBtn"),

    detailShareWhatsapp: document.querySelector("#detailShareWhatsapp"),
    detailCopyLink: document.querySelector("#detailCopyLink"),

    detailCharacteristics: document.querySelector("#detailCharacteristics"),

    relatedSection: document.querySelector("#relatedSection"),
    relatedGrid: document.querySelector("#relatedGrid"),

    discussionCount: document.querySelector("#discussionCount"),
    discussionForm: document.querySelector("#discussionForm"),
    discussionList: document.querySelector("#discussionList"),
    discussionEmpty: document.querySelector("#discussionEmpty"),
    commentName: document.querySelector("#commentName"),
    commentMessage: document.querySelector("#commentMessage"),

    lightboxModal: document.querySelector("#lightboxModal"),
    lightboxImage: document.querySelector("#lightboxImage"),
    closeLightbox: document.querySelector("#closeLightbox")

};


let currentProduct = null;
let detailQuantity = 1;


document.addEventListener("DOMContentLoaded", () => {

    const params = new URLSearchParams(window.location.search);

    const id = Number(params.get("id"));

    currentProduct = products.find(product => product.id === id) || null;


    if (!currentProduct) {

        showNotFound();

        return;

    }


    renderProduct(currentProduct);
    renderVideo(currentProduct);
    renderCharacteristics(currentProduct);
    renderRelated(currentProduct);
    renderDiscussion(currentProduct.id);

    initDetailActions(currentProduct);
    initLightbox();
    initDiscussionForm(currentProduct.id);


    // Si l'URL cible directement #discussion, on y défile
    // une fois la page prête.
    if (window.location.hash === "#discussion") {

        setTimeout(() => {

            document.querySelector("#discussion")?.scrollIntoView({ behavior: "smooth" });

        }, 200);

    }

});


function showNotFound() {

    DETAIL_DOM.productNotFound?.removeAttribute("hidden");

    DETAIL_DOM.productDetail?.setAttribute("hidden", "");

    DETAIL_DOM.relatedSection?.setAttribute("hidden", "");

    const discussionSection = document.querySelector("#discussion");

    discussionSection?.setAttribute("hidden", "");

    if (DETAIL_DOM.breadcrumbCurrent) {

        DETAIL_DOM.breadcrumbCurrent.textContent = "Produit introuvable";

    }

}


/* =========================================================
   RENDU PRINCIPAL
========================================================= */

function renderProduct(product) {

    document.title = `${product.name} — AdeFarm Tor`;

    const metaDescription = document.querySelector("meta[name='description']");

    if (metaDescription) {

        metaDescription.setAttribute(
            "content",
            `${product.name} — ${product.description}`
        );

    }


    if (DETAIL_DOM.breadcrumbCurrent) {

        DETAIL_DOM.breadcrumbCurrent.textContent = product.name;

    }


    DETAIL_DOM.productDetail?.removeAttribute("hidden");


    const isOutOfStock = product.stock <= 0;


    // Image / placeholder
    if (product.image) {

        DETAIL_DOM.detailImage.src = product.image;

        DETAIL_DOM.detailImage.alt = product.name;

        DETAIL_DOM.detailImage.removeAttribute("hidden");

        DETAIL_DOM.detailPlaceholder?.setAttribute("hidden", "");

    } else {

        DETAIL_DOM.detailImage?.setAttribute("hidden", "");

        if (DETAIL_DOM.detailPlaceholder) {

            DETAIL_DOM.detailPlaceholder.textContent = product.emoji || "🐔";

            DETAIL_DOM.detailPlaceholder.removeAttribute("hidden");

        }

    }


    // Badge
    const displayBadge = isOutOfStock ? "Épuisé" : product.badge;

    if (displayBadge && DETAIL_DOM.detailBadge) {

        DETAIL_DOM.detailBadge.textContent = displayBadge;

        DETAIL_DOM.detailBadge.classList.toggle("out", isOutOfStock);

        DETAIL_DOM.detailBadge.removeAttribute("hidden");

    }


    // Favori
    updateDetailFavoriteIcon(product.id);


    DETAIL_DOM.detailCategory.textContent = product.category;

    DETAIL_DOM.detailName.textContent = product.name;

    DETAIL_DOM.detailPrice.textContent = formatPrice(product.price);

    DETAIL_DOM.detailUnit.textContent = product.unit;

    DETAIL_DOM.detailDescription.textContent = product.description;


    if (DETAIL_DOM.detailStock) {

        DETAIL_DOM.detailStock.textContent = isOutOfStock
            ? "Actuellement indisponible"
            : `En stock — ${product.stock} disponible${product.stock > 1 ? "s" : ""}`;

        DETAIL_DOM.detailStock.classList.toggle("out", isOutOfStock);

    }


    if (isOutOfStock) {

        DETAIL_DOM.detailAddBtn?.setAttribute("disabled", "");

    }

}


function updateDetailFavoriteIcon(productId) {

    const isFavorite = favorites.includes(productId);

    const icon = DETAIL_DOM.detailFavorite?.querySelector("i");

    if (icon) {

        icon.className = `${isFavorite ? "fa-solid" : "fa-regular"} fa-heart`;

    }

    DETAIL_DOM.detailFavorite?.classList.toggle("active", isFavorite);

    DETAIL_DOM.detailFavorite?.setAttribute(
        "aria-label",
        isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"
    );

}


/* =========================================================
   VIDÉO
========================================================= */

function renderVideo(product) {

    if (!DETAIL_DOM.detailVideo) return;


    const videoSrc = `videos/product-${product.id}.mp4`;


    DETAIL_DOM.detailVideo.addEventListener("error", showVideoFallback, { once: true });

    DETAIL_DOM.detailVideo.setAttribute("poster", product.image || "");

    DETAIL_DOM.detailVideo.src = videoSrc;

}


function showVideoFallback() {

    DETAIL_DOM.detailVideo?.setAttribute("hidden", "");

    DETAIL_DOM.detailVideoFallback?.removeAttribute("hidden");

}


/* =========================================================
   CARACTÉRISTIQUES
========================================================= */

function renderCharacteristics(product) {

    if (!DETAIL_DOM.detailCharacteristics) return;


    const genderLabel = {
        coq: "Mâle",
        poule: "Femelle",
        poussin: "Indifférencié",
        oeuf: "—"
    }[product.type] || "Non précisé";


    const rows = [
        ["Catégorie", product.category],
        ["Type", genderLabel],
        ["Race", product.breed || "Non précisée"],
        ["Origine", product.origin || "Madagascar"],
        ["Unité de vente", product.unit],
        ["Disponibilité", product.stock > 0 ? `${product.stock} en stock` : "Indisponible"]
    ];


    DETAIL_DOM.detailCharacteristics.innerHTML = rows
        .map(([label, value]) => `
            <div class="characteristic-row">
                <dt>${escapeHTML(label)}</dt>
                <dd>${escapeHTML(String(value))}</dd>
            </div>
        `)
        .join("");

}


/* =========================================================
   PRODUITS SIMILAIRES
========================================================= */

function renderRelated(product) {

    const related = products
        .filter(item => item.type === product.type && item.id !== product.id)
        .slice(0, 4);


    if (related.length === 0) {

        DETAIL_DOM.relatedSection?.setAttribute("hidden", "");

        return;

    }


    DETAIL_DOM.relatedSection?.removeAttribute("hidden");


    DETAIL_DOM.relatedGrid.innerHTML = related
        .map(item => `
            <a class="related-card" href="produit.html?id=${item.id}">

                <div class="related-card-image">

                    ${item.image
                        ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" loading="lazy">`
                        : `<div class="product-placeholder">${item.emoji}</div>`
                    }

                </div>

                <div class="related-card-body">

                    <span>${escapeHTML(item.category)}</span>

                    <h4>${escapeHTML(item.name)}</h4>

                    <strong>${formatPrice(item.price)}</strong>

                </div>

            </a>
        `)
        .join("");

}


/* =========================================================
   DISCUSSION
========================================================= */

function renderDiscussion(productId) {

    const comments = window.CommentsStore
        ? window.CommentsStore.load(productId)
        : [];


    if (DETAIL_DOM.discussionCount) {

        DETAIL_DOM.discussionCount.textContent = `(${comments.length})`;

    }


    if (comments.length === 0) {

        DETAIL_DOM.discussionList.innerHTML = "";

        DETAIL_DOM.discussionEmpty?.removeAttribute("hidden");

        return;

    }


    DETAIL_DOM.discussionEmpty?.setAttribute("hidden", "");


    DETAIL_DOM.discussionList.innerHTML = comments

        .slice()

        .reverse()

        .map(comment => createCommentHTML(comment))

        .join("");

}


function createCommentHTML(comment) {

    const initials = comment.name

        .trim()

        .split(/\s+/)

        .slice(0, 2)

        .map(part => part[0]?.toUpperCase() || "")

        .join("") || "?";


    const date = new Date(comment.date);

    const dateLabel = Number.isNaN(date.getTime())

        ? ""

        : date.toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });


    return `
        <article class="comment-item">

            <div class="comment-avatar">
                ${escapeHTML(initials)}
            </div>

            <div class="comment-body">

                <div class="comment-meta">

                    <strong>${escapeHTML(comment.name)}</strong>

                    <span>${escapeHTML(dateLabel)}</span>

                </div>

                <p>${escapeHTML(comment.message)}</p>

            </div>

        </article>
    `;

}


function initDiscussionForm(productId) {

    DETAIL_DOM.discussionForm?.addEventListener("submit", event => {

        event.preventDefault();

        const name = DETAIL_DOM.commentName?.value.trim() || "";

        const message = DETAIL_DOM.commentMessage?.value.trim() || "";


        if (!name || !message) {

            showToast("Merci de renseigner votre nom et votre message.", "error");

            return;

        }


        if (!window.CommentsStore) return;


        window.CommentsStore.add(productId, name, message);

        DETAIL_DOM.discussionForm.reset();

        renderDiscussion(productId);

        showToast("Votre message a été publié.", "success");

    });

}


/* =========================================================
   ACTIONS PRODUIT (quantité, panier, favoris, partage)
========================================================= */

function initDetailActions(product) {

    DETAIL_DOM.detailQtyMinus?.addEventListener("click", () => {

        if (detailQuantity <= 1) return;

        detailQuantity -= 1;

        DETAIL_DOM.detailQty.textContent = detailQuantity;

    });


    DETAIL_DOM.detailQtyPlus?.addEventListener("click", () => {

        if (detailQuantity >= product.stock) {

            showToast(`Stock disponible : ${product.stock}`, "error");

            return;

        }

        detailQuantity += 1;

        DETAIL_DOM.detailQty.textContent = detailQuantity;

    });


    DETAIL_DOM.detailAddBtn?.addEventListener("click", () => {

        addToCart(product.id, detailQuantity);

        detailQuantity = 1;

        DETAIL_DOM.detailQty.textContent = detailQuantity;

    });


    DETAIL_DOM.detailFavorite?.addEventListener("click", () => {

        toggleFavorite(product.id);

        updateDetailFavoriteIcon(product.id);

    });


    DETAIL_DOM.detailShareWhatsapp?.addEventListener("click", () => {

        const text = `Regarde ce produit sur AdeFarm Tor : ${product.name} — ${formatPrice(product.price)}\n${window.location.href}`;

        window.open(
            `https://wa.me/?text=${encodeURIComponent(text)}`,
            "_blank",
            "noopener,noreferrer"
        );

    });


    DETAIL_DOM.detailCopyLink?.addEventListener("click", async () => {

        try {

            await navigator.clipboard.writeText(window.location.href);

            showToast("Lien copié dans le presse-papiers.", "success");

        } catch (error) {

            showToast("Impossible de copier le lien.", "error");

        }

    });

}


/* =========================================================
   LIGHTBOX (zoom sur la photo)
========================================================= */

function initLightbox() {

    DETAIL_DOM.detailImageWrap?.addEventListener("click", event => {

        if (event.target.closest(".product-favorite")) return;

        const src = DETAIL_DOM.detailImage?.getAttribute("src");

        if (!src || DETAIL_DOM.detailImage?.hasAttribute("hidden")) return;

        DETAIL_DOM.lightboxImage.src = src;

        DETAIL_DOM.lightboxImage.alt = DETAIL_DOM.detailImage.alt;

        DETAIL_DOM.lightboxModal?.classList.add("open");

        document.body.classList.add("no-scroll");

    });


    DETAIL_DOM.closeLightbox?.addEventListener("click", closeLightboxModal);


    DETAIL_DOM.lightboxModal?.addEventListener("click", event => {

        if (event.target === DETAIL_DOM.lightboxModal) {

            closeLightboxModal();

        }

    });


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeLightboxModal();

        }

    });

}


function closeLightboxModal() {

    DETAIL_DOM.lightboxModal?.classList.remove("open");

    document.body.classList.remove("no-scroll");

}


/* =========================================================
   FIN DETAIL.JS
========================================================= */
