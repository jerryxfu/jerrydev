import {type CSSProperties, type ReactNode, useCallback, useLayoutEffect, useRef} from "react";
import "./Shimmer.scss";

// Text that says something is under way: it rests a little dimmed, and a band of light sweeps across it, left to
// right, again and again (as the grey "Thinking" of a chat that's working). For a short line that waits on something. The
// text is plain text for a screen reader, and stays still with reduced motion. Usage:
//
//     <Shimmer>Taking you to</Shimmer>                        a sweep of 1.5 s, then 0.4 s of rest
//     <Shimmer sweep={2} pause={1}>Waiting for them</Shimmer>  slower, with a longer rest between two sweeps
//
// Its colour is its parent's. From a class: --shimmer-band (5em), --shimmer-light (the band: the text's colour, most of
// the way to white) and --shimmer-rest-colour (the text at rest: 80% of its colour).
//
// Every shimmer runs on the wall clock: where the band is depends on the time of day alone, so two lines with the same
// pace sweep together, whenever each appeared, on one page, in two tabs, or on two devices whose clocks agree (Jerry).
// A line that appears joins the clock where it is, mid-sweep or at rest. Two with different paces meet again whenever
// their cycles do (1.9 s and 2.7 s: every 51.3 s).

type Props = {
    children: ReactNode;
    sweep?: number;     // seconds the band takes to cross the text
    pause?: number;     // seconds of rest between two sweeps
    start?: number;     // the speed-up: the band's speed as it enters, a share of its average (START_SPEED)
    className?: string;
};

// The band speeds up as it crosses (Jerry): it enters at this share of its average speed and leaves at 2 less this
// (0.2: from 0.2 to 1.8 times; it was 0.4 until 1 Dec, picked in the style page's Lab). Its curve, a·t + (1 - a)·t², is
// a cubic Bézier through (1/3, a/3) and (2/3, (1 + a)/3), given to Shimmer.scss as --shimmer-ease. A lower start is a
// stronger speed-up.
const START_SPEED = 0.2;

// The pace when none is given, in seconds (Jerry, 17 Dec; the sweep was 1.2 s before). Read by the style page's demo.
export const SWEEP = 1.5;
export const PAUSE = 0.4;

export default function Shimmer({children, sweep = SWEEP, pause = PAUSE, start = START_SPEED, className}: Props) {
    // The rest is made of distance, not of time: the band keeps going past the text's end, unseen, for as long as the
    // pause lasts. So the styles need the whole cycle's length, and how much further than the sweep the band goes. As
    // it speeds up, that's more than the pause's share of the time: `crossed` is how much of the whole way is done when
    // the sweep's time is up, on the curve a·t + (1 - a)·t².
    const time = sweep / (sweep + pause);
    const crossed = start * time + (1 - start) * time * time;
    const style = {
        "--shimmer-cycle": `${sweep + pause}s`,
        "--shimmer-rest": 1 / crossed - 1,
        "--shimmer-ease": `cubic-bezier(0.3333, ${(start / 3).toFixed(4)}, 0.6667, ${((1 + start) / 3).toFixed(4)})`,
    } as CSSProperties;

    // The clock: the animation is put where the wall clock says it is in its cycle. Before the first paint and when
    // the pace changes; and again whenever the browser starts the animation or a cycle ends, which brings back a line
    // that drifted (a laptop that slept, an animation the browser started anew). Left alone when it's already there,
    // within a frame or so. With reduced motion there's no animation, and nothing to set.
    const text = useRef<HTMLSpanElement>(null);
    const cycle = (sweep + pause) * 1000;
    const sync = useCallback(() => {
        const now = Date.now() % cycle;
        for (const animation of text.current?.getAnimations() ?? []) {
            const off = Math.abs(Number(animation.currentTime ?? 0) % cycle - now);
            if (Math.min(off, cycle - off) > 20) animation.currentTime = now;
        }
    }, [cycle]);
    useLayoutEffect(sync, [sync]);

    return (
        <span
            ref={text} className={className ? `shimmer ${className}` : "shimmer"} style={style}
            onAnimationStart={sync} onAnimationIteration={sync}
        >
            {children}
        </span>
    );
}
