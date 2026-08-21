
/* =========================================================
   COMMENTS.JS
   Espace de discussion par produit.
   Stockage : localStorage (par appareil/navigateur).
========================================================= */

"use strict";

const CommentsStore = {

    keyFor(productId) {

        return `adefarmtor_comments_${productId}`;

    },


    load(productId) {

        try {

            const raw = localStorage.getItem(this.keyFor(productId));

            return raw ? JSON.parse(raw) : [];

        } catch (error) {

            console.error("Erreur chargement discussion :", error);

            return [];

        }

    },


    save(productId, comments) {

        localStorage.setItem(
            this.keyFor(productId),
            JSON.stringify(comments)
        );

    },


    add(productId, name, message) {

        const comments = this.load(productId);

        const comment = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            name: name.trim().slice(0, 60),
            message: message.trim().slice(0, 500),
            date: new Date().toISOString()
        };

        comments.push(comment);

        this.save(productId, comments);

        return comment;

    },


    remove(productId, commentId) {

        const comments = this.load(productId)
            .filter(comment => comment.id !== commentId);

        this.save(productId, comments);

        return comments;

    },


    count(productId) {

        return this.load(productId).length;

    }

};


window.CommentsStore = CommentsStore;
