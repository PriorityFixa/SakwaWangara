/* =========================================================
   LOGO LOOP
   The client logos travel in an endless curved row.
   Inspired by the Logo Loop on reactbits.dev, written for
   this site in plain JavaScript.

   - Scrolling the page pushes the row along faster.
   - It can be dragged or flicked, and rests under the mouse.
   - The button stops it for good.
   - Visitors who ask for less motion get a still row.

   To add a logo, add one <li> to .logo-row in index.html.
========================================================= */

(function () {
    "use strict";

    const SPEED = 55;         // pixels per second
    const SCROLL_PUSH = 0.35; // how strongly page scrolling moves the row

    const section = document.querySelector(".logos");
    const row = section && section.querySelector(".logo-row");
    const button = section && section.querySelector(".logo-pause");

    if (!row || !row.children.length ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const originals = Array.from(row.children);
    let items = [];
    let pitch = 0;      // distance from one logo to the next
    let offset = 0;     // how far the row has travelled
    let speed = SPEED;  // current speed, which eases towards its target
    let push = 0;       // extra speed from page scrolling
    let last = 0;
    let frame = 0;
    let stopped = false;
    let resting = false;
    let visible = false;
    let drag = null;
    let scrollY = window.scrollY;

    row.classList.add("is-looping");
    button.hidden = false;

    function measure() {
        row.querySelectorAll("[aria-hidden]").forEach(function (copy) { copy.remove(); });

        const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
        pitch = originals[0].offsetWidth + gap;

        // enough copies to fill the screen with one logo spare on each side
        const sets = Math.ceil((row.clientWidth / pitch + 3) / originals.length);
        for (let i = 1; i < sets; i++) {
            originals.forEach(function (logo) {
                const copy = logo.cloneNode(true);
                copy.setAttribute("aria-hidden", "true");
                copy.querySelector("img").alt = "";
                row.append(copy);
            });
        }
        items = Array.from(row.children);
        place();
    }

    function place() {
        const total = items.length * pitch;
        const half = row.clientWidth / 2;
        const reach = Math.max(half, 520);

        items.forEach(function (item, index) {
            // position measured from the middle of the screen
            const x = ((index * pitch - offset) % total + total) % total - total / 2;
            const side = Math.max(-1, Math.min(1, x / reach));
            const bend = side * side;
            item.style.transform =
                "translate(-50%, 0) translateX(" + x.toFixed(2) + "px) " +
                "translateZ(" + (bend * 150).toFixed(1) + "px) " +
                "rotateY(" + (side * -38).toFixed(2) + "deg)";
        });
    }

    function tick(now) {
        const seconds = Math.min((now - last) / 1000, 0.05);
        last = now;

        if (!drag) {
            const target = stopped || resting ? 0 : SPEED;
            speed += (target - speed) * (1 - Math.exp(-seconds * 3.2));
            push *= Math.exp(-seconds * 3.5);
            if (stopped) push = 0;
            offset += (speed + push) * seconds;
            place();
        }

        const still = stopped && !drag && Math.abs(speed) < 0.5;
        frame = visible && !still ? requestAnimationFrame(tick) : 0;
    }

    function run() {
        if (frame || !visible) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    }

    new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        scrollY = window.scrollY;
        run();
    }).observe(row);

    window.addEventListener("scroll", function () {
        const moved = window.scrollY - scrollY;
        scrollY = window.scrollY;
        if (visible && !stopped) {
            push = Math.max(-900, Math.min(900, push + moved * SCROLL_PUSH * 4));
        }
    }, { passive: true });

    row.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "mouse") resting = true;
    });
    row.addEventListener("pointerleave", function () { resting = false; });

    row.addEventListener("pointerdown", function (event) {
        if (event.button !== 0) return;
        drag = { x: event.clientX, time: event.timeStamp, speed: 0 };
        row.setPointerCapture(event.pointerId);
        row.classList.add("is-dragging");
    });
    row.addEventListener("pointermove", function (event) {
        if (!drag) return;
        const moved = drag.x - event.clientX;
        const seconds = Math.max(event.timeStamp - drag.time, 1) / 1000;
        drag.speed = drag.speed * 0.6 + (moved / seconds) * 0.4;
        drag.x = event.clientX;
        drag.time = event.timeStamp;
        offset += moved;
        place();
    });
    function release(event) {
        if (!drag) return;
        // held still before letting go: no flick
        const flick = event.type === "pointerup" && event.timeStamp - drag.time < 80;
        speed = flick ? Math.max(-2200, Math.min(2200, drag.speed)) : 0;
        push = 0;
        drag = null;
        row.classList.remove("is-dragging");
        run();
    }
    row.addEventListener("pointerup", release);
    row.addEventListener("pointercancel", release);

    button.addEventListener("click", function () {
        stopped = !stopped;
        button.classList.toggle("is-paused", stopped);
        button.setAttribute("aria-label", stopped ? "Play moving logos" : "Pause moving logos");
        run();
    });

    let width = 0;
    new ResizeObserver(function () {
        if (row.clientWidth === width) return; // only a change of width matters
        width = row.clientWidth;
        measure();
    }).observe(row);
})();
