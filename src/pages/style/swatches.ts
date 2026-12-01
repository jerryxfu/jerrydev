import {type RefObject, useEffect, useState} from "react";

// The Colours grid's motion (Jerry, 1 Dec: "the page more expressive"):
// - arrival: the first time the grid comes on screen, the swatches come in from the top left corner, a diagonal at a
//   time, each rising a little into place. Once. Timed by where each swatch sits on screen, so it follows the grid's
//   layout at any width.
// - press: a click on a swatch squashes it, and its hex turns into "Copied" (Morph, in Style.tsx).
// Transforms and opacity only, with the Web Animations API (no mask or blur: Firefox). With reduced motion, neither:
// the swatches are simply there, and a click only copies.

const SWATCH = ".style_swatch";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Each swatch's centre, relative to the grid's top left corner.
function centres(grid: Element) {
    const origin = grid.getBoundingClientRect();
    return Array.from(grid.querySelectorAll<HTMLElement>(SWATCH)).map((el) => {
        const box = el.getBoundingClientRect();
        return {el, x: box.left - origin.left + box.width / 2, y: box.top - origin.top + box.height / 2};
    });
}

// Arrival: how many milliseconds a pixel of the way from the corner adds (the diagonal fronts: across plus down),
// and how long a swatch takes to come in.
const ARRIVE_PER_PX = 0.4;
const ARRIVE_MS = 650;

// Whether the grid has come in. Until then, the styles keep its swatches hidden (data-arrived="no", with motion only),
// and the wave starts as its top comes past the lower sixth of the screen.
export function useArrival(ref: RefObject<HTMLElement | null>): boolean {
    const [arrived, setArrived] = useState(false);
    useEffect(() => {
        const grid = ref.current;
        if (!grid || arrived) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting) return;
            observer.disconnect();
            if (!reduced()) {
                const swatches = centres(grid);
                // The first one starts at once.
                const first = Math.min(...swatches.map(({x, y}) => x + y));
                for (const {el, x, y} of swatches) {
                    // `backwards`: hidden through its wait, after the styles that hid it are gone.
                    el.animate([
                        {opacity: 0, transform: "translateY(16px) scale(0.92)"},
                        {opacity: 1, transform: "none"},
                    ], {duration: ARRIVE_MS, delay: (x + y - first) * ARRIVE_PER_PX, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards"});
                }
            }
            setArrived(true);
        }, {rootMargin: "0px 0px -16% 0px"});
        observer.observe(grid);
        return () => observer.disconnect();
    }, [ref, arrived]);
    return arrived;
}

// The press: a swatch squashes a little as it's clicked (it copies), then springs back, as a key would.
const PRESS_MS = 420;
const EASE = "cubic-bezier(0.3, 0, 0.3, 1)";

export function press(swatch: HTMLElement) {
    if (reduced()) return;
    swatch.animate([
        {transform: "scale(1)", easing: EASE},
        {transform: "scale(0.94, 0.9)", offset: 0.3, easing: "cubic-bezier(0.2, 1.6, 0.4, 1)"},
        {transform: "scale(1)"},
    ], {duration: PRESS_MS});
}
