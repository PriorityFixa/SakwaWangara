/* =========================================================
   STAT COUNT-UP ANIMATION
   Counts each number in .stat strong up from zero, once, when it
   scrolls into view. The real number always stays in the page
   (the moving one is drawn on top by css/effects.css), so
   screen readers and search engines never see a partial count.
========================================================= */

(function () {
    "use strict";

    if (
        !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) return;

    function countUp(el, duration = 1200) {
        const text = el.textContent.trim();
        const target = parseInt(text.replace(/[^0-9]/g, ""), 10);
        const suffix = text.replace(/[0-9,]/g, "");
        if (!Number.isFinite(target)) return;

        const start = performance.now();

        function step(now) {
            // the first frame's timestamp can be earlier than start
            const progress = Math.min(Math.max((now - start) / duration, 0), 1);
            if (progress === 1) {
                el.classList.remove("is-counting");
                return;
            }
            const eased = 1 - Math.pow(1 - progress, 3);
            el.dataset.count = Math.floor(eased * target).toLocaleString("en-GB") + suffix;
            el.classList.add("is-counting");
            requestAnimationFrame(step);
        }

        requestAnimationFrame(step);
    }

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target);
            countUp(entry.target);
        });
    }, { threshold: 0.4 });

    document.querySelectorAll(".stat strong").forEach(function (el) {
        observer.observe(el);
    });
})();
