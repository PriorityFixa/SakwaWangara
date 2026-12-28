/**
 * effects.js
 * Motion inspired by React Bits, in plain JavaScript. Styles are in css/effects.css.
 *
 * 1. The hero headline rises in word by word, then its gold line shines once.
 * 2. The About statement lights up word by word as you scroll.
 * 3. A gold light follows the mouse across the training and engagement cards.
 *
 * Visitors who ask their device for less motion see the normal page.
 */

(function () {
    'use strict';

    const headline = document.querySelector('.hero-content h1');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (calm || !Element.prototype.animate) {
        if (headline) headline.classList.add('fx-ready');
        return;
    }

    // Wraps each word in <fx-word> and returns the words in reading order.
    function splitWords(root) {
        const words = [];

        Array.from(root.childNodes).forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
                words.push(...splitWords(node));
                return;
            }
            if (node.nodeType !== Node.TEXT_NODE) return;

            const parts = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach(part => {
                if (!part.trim()) {
                    parts.append(part);
                    return;
                }
                const word = document.createElement('fx-word');
                word.textContent = part;
                words.push(word);
                parts.append(word);
            });
            node.replaceWith(parts);
        });

        return words;
    }


    /* ---------- 1. Headline ---------- */

    if (headline) {
        const original = headline.innerHTML;

        const moves = splitWords(headline).map((word, index) => word.animate(
            [
                { opacity: 0, transform: 'translateY(0.6em)' },
                { opacity: 1, transform: 'none' }
            ],
            {
                duration: 850,
                delay: 150 + index * 110,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'backwards'
            }
        ));
        headline.classList.add('fx-ready');

        Promise.allSettled(moves.map(move => move.finished)).then(() => {
            headline.innerHTML = original; // back to the plain heading

            const gold = headline.querySelector('span');
            if (!gold) return;
            gold.classList.add('fx-shine');
            gold.addEventListener('animationend', () => gold.classList.remove('fx-shine'), { once: true });
        });
    }


    /* ---------- 2. About statement ---------- */

    const statement = document.querySelector('.about .large-heading');

    if (statement) {
        const DIM = 0.18; // how faint a word is before it lights up
        const words = splitWords(statement);
        words.forEach(word => { word.style.display = 'inline'; });
        let queued = false;

        const light = () => {
            queued = false;
            const box = statement.getBoundingClientRect();
            const view = window.innerHeight;

            // Starts as the statement enters, and is fully lit by mid-screen.
            const start = view * 0.88;
            const end = view * 0.5 - box.height * 0.5;
            const progress = Math.min(1, Math.max(0, (start - box.top) / (start - end)));

            words.forEach((word, index) => {
                const lit = Math.min(1, Math.max(0, progress * (words.length + 3) - index) / 3);
                word.style.opacity = (DIM + (1 - DIM) * lit).toFixed(2);
            });
        };
        const queue = () => {
            if (queued) return;
            queued = true;
            requestAnimationFrame(light);
        };

        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue);
        window.addEventListener('beforeprint', () => words.forEach(word => { word.style.opacity = 1; }));
        light();
    }


    /* ---------- 3. Card light ---------- */

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        // Listens on the page, so cards added later by events.js work too.
        document.addEventListener('pointermove', event => {
            const card = event.target.closest && event.target.closest('.service-card, .engagement-card');
            if (!card) return;
            const box = card.getBoundingClientRect();
            card.style.setProperty('--fx-x', `${Math.round(event.clientX - box.left)}px`);
            card.style.setProperty('--fx-y', `${Math.round(event.clientY - box.top)}px`);
        }, { passive: true });
    }
})();
