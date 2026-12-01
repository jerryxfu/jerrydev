import {type RefObject, useEffect} from "react";
import {gsap} from "gsap";

// Motion's and the Lab's controls, to look closer at an animation: a speed, and a pause that stops it where it is.

export const SPEEDS = [1, 0.5, 0.25, 0.1];

// The CSS animations inside an element at a speed: those running now, and each one as it starts. Not the Shimmer's,
// which keeps its place on the wall clock by its own pace (its sweep and pause, divided by the speed).
export function useCssSpeed(ref: RefObject<HTMLElement | null>, speed: number) {
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const pace = (animations: Animation[]) => animations.forEach((animation) => {
            if (!(animation instanceof CSSAnimation) || animation.animationName === "shimmer-sweep") return;
            animation.playbackRate = speed;
        });
        pace(el.getAnimations({subtree: true}));
        const started = (event: AnimationEvent) => {
            if (event.target instanceof Element) pace(event.target.getAnimations());
        };
        el.addEventListener("animationstart", started);
        return () => el.removeEventListener("animationstart", started);
    }, [ref, speed]);
}

// GSAP's top timelines and tweens moving anything inside an element: pausing them freezes it mid-way, its pending
// calls too (Rise's and BlockReveal's hand-back to plain text).
function gsapRoots(el: Element): Set<gsap.core.Animation> {
    const roots = new Set<gsap.core.Animation>();
    for (const tween of gsap.getTweensOf([el, ...Array.from(el.querySelectorAll("*"))])) {
        let root: gsap.core.Animation = tween;
        while (root.parent && root.parent !== gsap.globalTimeline) root = root.parent;
        roots.add(root);
    }
    return roots;
}

// While `frozen`, everything moving inside an element stops where it is, GSAP's and the CSS animations, and goes on
// from there after. `again` is what puts new animations in it (a new speed, a theme, coming back on screen): they're
// frozen too.
export function useFreeze(ref: RefObject<HTMLElement | null>, frozen: boolean, again: unknown) {
    useEffect(() => {
        const el = ref.current;
        if (!el || !frozen) return;
        const roots = gsapRoots(el);
        const animations = el.getAnimations({subtree: true});
        roots.forEach((root) => root.pause());
        animations.forEach((animation) => animation.pause());
        return () => {
            roots.forEach((root) => root.resume());
            animations.forEach((animation) => animation.play());
        };
    }, [ref, frozen, again]);
}
