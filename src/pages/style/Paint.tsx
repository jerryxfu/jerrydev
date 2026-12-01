import {type RefObject, useCallback, useEffect, useRef, useState} from "react";
import {Check, Eraser, Undo2} from "lucide-react";
import {APPLE} from "@/components/Palette/host.ts";
import {inField} from "@/utils.ts";
import {inkFor} from "./palette.ts";
import {press} from "./swatches.ts";

// Paint (Jerry, 1 Dec): the page as a colouring book. The Paint button in Colours turns it on; a click on a swatch
// loads its colour, and a click on anything else on the page fills that thing's background with it, a circle growing
// from where it was clicked, as a paint bucket. While painting, clicks do nothing else (no copy, no link, no button);
// the navbar still works. Its text turns to the palette's white or black, whichever reads on the colour (inkFor), and
// the text ladder with it, so what's inside stays readable. What a click would fill is outlined under the pointer.
// A pill at the bottom of the screen shows the colour, Undo (the last fill; ⌘Z or Ctrl+Z too), Reset (all of them)
// and Done; Escape is Done too. What's painted stays when painting ends, until Reset or a reload.

// What's filled: the element clicked, or the nearest one around it that has a box of its own (a word in bold fills
// its paragraph, an icon its button). Pictures and drawings are their own content: their container fills.
function fillable(target: Element, root: HTMLElement): HTMLElement | null {
    let el: Element | null = target;
    while (el && el !== root) {
        const skip = !(el instanceof HTMLElement) || ["IMG", "CANVAS", "VIDEO", "BR"].includes(el.tagName)
            || ["inline", "contents"].includes(getComputedStyle(el).display);
        if (!skip) return el as HTMLElement;
        el = el.parentElement;
    }
    return root;
}

// The fill: the circle's radius reaches the farthest corner; it takes longer to cover more, from 0.55 s to 1.4 s
// (Jerry: "a bit slower" than 0.35 to 0.9).
function fill(el: HTMLElement, hex: string, x: number, y: number) {
    const box = el.getBoundingClientRect();
    const cx = x - box.left;
    const cy = y - box.top;
    const radius = Math.hypot(Math.max(cx, box.width - cx), Math.max(cy, box.height - cy));
    const ink = inkFor(hex);
    const mix = (share: number) => `color-mix(in srgb, ${ink} ${share}%, transparent)`;
    el.style.setProperty("color", ink);
    el.style.setProperty("--text-strong", ink);
    el.style.setProperty("--text", ink);
    el.style.setProperty("--text-2", mix(92));
    el.style.setProperty("--text-3", mix(84));
    el.style.setProperty("--text-4", mix(78));
    el.style.setProperty("--text-5", mix(72));
    el.style.setProperty("--text-6", mix(40));
    // The circle is a picture over the background (--paint-r is registered in Style.scss, so it animates); it stays,
    // covering it all, once it's grown. The colour under it is the one the next fill grows over.
    el.style.setProperty("background-image",
        `radial-gradient(circle at ${cx}px ${cy}px, ${hex} calc(var(--paint-r) - 1px), transparent var(--paint-r))`);
    el.style.setProperty("background-size", "100% 100%");
    el.style.setProperty("background-repeat", "no-repeat");
    const done = () => el.style.setProperty("background-color", hex);
    el.style.setProperty("--paint-r", `${radius + 2}px`);
    // With reduced motion, filled at once.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        done();
        return;
    }
    el.animate([{"--paint-r": "0px"}, {"--paint-r": `${radius + 2}px`}], {
        duration: Math.min(1400, Math.max(550, radius * 0.9)),
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    }).finished.then(done, () => {
        // Cancelled by Undo or Reset: the element is back as it was, nothing to set.
    });
}

export type Paint = {
    painting: boolean;
    colour: string;
    start: () => void;
    stop: () => void;
    undo: () => void;
    reset: () => void;
    painted: boolean;
};

// `root` is the page (.style); its content (.style_container) and its own ground are what can be painted.
export function usePaint(root: RefObject<HTMLElement | null>): Paint {
    const [painting, setPainting] = useState(false);
    const [colour, setColour] = useState("#abcdef");
    // Every fill, in order, with the element's own inline style as it was just before: Undo puts back the last, Reset
    // all of them, last first.
    const history = useRef<{ el: HTMLElement; style: string | null }[]>([]);
    const [painted, setPainted] = useState(false);

    const undo = useCallback(() => {
        const last = history.current.pop();
        if (!last) return;
        last.el.getAnimations().forEach((animation) => animation.cancel());
        if (last.style === null) last.el.removeAttribute("style");
        else last.el.setAttribute("style", last.style);
        setPainted(history.current.length > 0);
    }, []);

    useEffect(() => {
        const page = root.current;
        if (!painting || !page) return;
        // What a click there would do: load a swatch, fill an element, or nothing (the navbar, the pill, anything
        // outside the page, which work as usual).
        const aim = (target: EventTarget | null): { swatch: HTMLElement } | { el: HTMLElement } | null => {
            if (!(target instanceof Element) || target.closest("[data-paint-ui]")) return null;
            const inContent = target.closest(".style_container");
            if (!inContent && target !== page && !target.classList.contains("nav-spacer")) return null;
            const swatch = target.closest<HTMLElement>(".style_swatch");
            if (swatch?.dataset.hex) return {swatch};
            const el = inContent ? fillable(target, page) : page;
            return el ? {el} : null;
        };

        // The element a click would fill, outlined while the pointer is on it (Style.scss, data-paint-aim).
        let aimed: HTMLElement | null = null;
        const show = (el: HTMLElement | null) => {
            if (el === aimed) return;
            aimed?.removeAttribute("data-paint-aim");
            el?.setAttribute("data-paint-aim", "");
            aimed = el;
        };
        const onOver = (event: MouseEvent) => {
            const at = aim(event.target);
            show(at && "el" in at ? at.el : null);
        };
        const onLeave = () => show(null);

        const onClick = (event: MouseEvent) => {
            const at = aim(event.target);
            if (!at) return;
            event.preventDefault();
            event.stopPropagation();
            if ("swatch" in at) {
                setColour(at.swatch.dataset.hex!);
                press(at.swatch);
                return;
            }
            history.current.push({el: at.el, style: at.el.getAttribute("style")});
            fill(at.el, colour, event.clientX, event.clientY);
            setPainted(true);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setPainting(false);
            // Not in a field (the search palette's), whose own undo it is.
            if (event.key.toLowerCase() === "z" && (event.metaKey || event.ctrlKey) && !event.shiftKey && !inField(event.target)) {
                event.preventDefault();
                undo();
            }
        };
        document.addEventListener("click", onClick, true);
        document.addEventListener("mouseover", onOver);
        document.documentElement.addEventListener("mouseleave", onLeave);
        document.addEventListener("keydown", onKey);
        return () => {
            show(null);
            document.removeEventListener("click", onClick, true);
            document.removeEventListener("mouseover", onOver);
            document.documentElement.removeEventListener("mouseleave", onLeave);
            document.removeEventListener("keydown", onKey);
        };
    }, [painting, colour, root, undo]);

    const reset = () => {
        while (history.current.length > 0) undo();
    };

    return {painting, colour, painted, undo, reset, start: () => setPainting(true), stop: () => setPainting(false)};
}

// The cursor while painting: a drop of the colour, ringed in the palette's black and white so it shows on anything.
export const paintCursor = (hex: string) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="8" fill="${hex}" stroke="#121212" stroke-width="2"/><circle cx="12" cy="12" r="10" fill="none" stroke="#fcfcfc" stroke-width="2"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 12 12, crosshair`;
};

// The pill at the bottom of the screen while painting.
export function PaintPill({paint}: { paint: Paint }) {
    if (!paint.painting) return null;
    return (
        <div className="style_paint" data-paint-ui role="toolbar" aria-label="Paint">
            <span className="style_paint-colour" style={{background: paint.colour}} aria-hidden />
            <span className="style_paint-text">
                <strong>{paint.colour}</strong>
                <span>Pick a colour, then click anything.</span>
            </span>
            <button type="button" onClick={paint.undo} disabled={!paint.painted} aria-label="Undo" title={`Undo (${APPLE ? "⌘Z" : "Ctrl Z"})`}>
                <Undo2 size={14} aria-hidden />
                <span className="style_paint-label">Undo</span>
            </button>
            <button type="button" onClick={paint.reset} disabled={!paint.painted} aria-label="Reset" title="Reset">
                <Eraser size={14} aria-hidden />
                <span className="style_paint-label">Reset</span>
            </button>
            <button type="button" className="style_paint-done" onClick={paint.stop}>
                <Check size={14} aria-hidden />
                Done
            </button>
        </div>
    );
}
