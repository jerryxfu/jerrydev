import {type CSSProperties, type ReactNode, useEffect, useRef, useState} from "react";
import {Link} from "wouter";
import {gsap} from "gsap";
import {Pause, Play} from "lucide-react";
import Button from "@/components/Button/Button.tsx";
import {SPEEDS, useCssSpeed, useFreeze} from "./pace.ts";
import Rise from "@/components/SectionTitle/Rise.tsx";
import BlockReveal from "@/components/SectionTitle/BlockReveal.tsx";
import Morph from "@/components/Morph/Morph.tsx";
import Roll from "@/components/Roll/Roll.tsx";
import Shimmer from "@/components/Shimmer/Shimmer.tsx";
import "@/pages/ExpeditePage/views/P2PProgress.scss";

// The site's own animations, each the real component, so a demo can't drift from what the site does. They all play
// at once, each on a loop of its own (a demo that plays once plays again after a wait, or steps to its next text; one
// that loops just runs), with a button each to pause it (Jerry: on by default, the turn-taking looked odd).
// A speed for all of them, to look closer: GSAP's whole clock (the section titles and the navbar slow with it, only
// while one is chosen here, and back to 1 when the page is left), the CSS animations in the demos by their playback
// rate (the bars' too), the Shimmer by its own pace. Only the animations slow: the waits between them stay as they are
// at 1× (Jerry, 1 Dec).
// Only while the section is on screen and the tab is seen, as what moves on its own on the home page. With reduced
// motion the components show their changes at once, as everywhere on the site.

const MORPHS = ["Sending", "Sent", "Opened"];
const ROLLS = ["9 files", "12 files", "128 files"];

type Demo = {
    name: string;
    line: string;
    // "once": plays, waits, plays again. "loop": runs while it's on.
    kind: "once" | "loop";
    // In seconds at 1×: how long it plays (read from the component's own timing), then how long it waits before the
    // next. The speed stretches the first only.
    play: number;
    wait: number;
    // What the stage shows: `turn` is how many times it has played, `on` whether it runs, `speed` the chosen pace.
    stage: (turn: number, on: boolean, speed: number) => ReactNode;
};

const DEMOS: Demo[] = [
    {
        name: "Rise",
        line: "Section titles. The words rise into place, once, as the title comes on screen.",
        kind: "once",
        // 4 words: 0.95 s, then 0.06 s more for each word after the first.
        play: 1.13,
        wait: 0.77,
        // A new Rise each time, keyed by the press: it plays as it mounts, since it's already on screen.
        stage: (turn) => turn === 0
            ? <p className="style_stage-title">Words rise into place</p>
            : <Rise key={turn} as="p" className="style_stage-title">Words rise into place</Rise>,
    },
    {
        name: "Block reveal",
        line: "Big headlines. A block of ink wipes across, the words glitch into place, and it slides away.",
        kind: "once",
        // One line: its wipe, hold and slide, 0.79 s, played 1.2 times faster. Its wait makes Rise's 1.9 s at 1×, so
        // the two play again together there.
        play: 0.66,
        wait: 1.24,
        // As Rise: a new one each time, which plays as it mounts.
        stage: (turn) => turn === 0
            ? <p className="style_stage-title">Ink, then words</p>
            : <BlockReveal key={turn} as="p" className="style_stage-title">Ink, then words</BlockReveal>,
    },
    {
        name: "Morph",
        line: "Short labels that change, like a Live Activity. Only the letters that change move.",
        kind: "once",
        // The new letters: 0.15 s after the change, 0.5 s each, a little apart.
        play: 0.75,
        wait: 1.65,
        stage: (turn) => <Morph className="style_stage-text" text={MORPHS[turn % MORPHS.length] ?? ""} />,
    },
    {
        name: "Roll",
        line: "Numbers that change, like an odometer. The words between them fade.",
        kind: "once",
        // The words' fade.
        play: 0.25,
        wait: 2.15,
        stage: (turn) => <Roll className="style_stage-text" text={ROLLS[turn % ROLLS.length] ?? ""} />,
    },
    {
        name: "Shimmer",
        line: "A line that says something is under way. A light band sweeps across it.",
        kind: "loop",
        // Its sweep, then its rest.
        play: 1.2,
        wait: 0.4,
        // Its pace by its own props: it keeps its place on the wall clock, which a slowed animation would lose.
        stage: (_, on, speed) => <span className="style_stage-text">
            {on ? <Shimmer sweep={1.2 / speed} pause={0.4}>Uploading your file...</Shimmer> : "Uploading your file..."}
        </span>,
    },
    {
        name: "Waiting bar",
        line: "A wait with nothing to count yet. It slides from end to end and squashes at each.",
        kind: "loop",
        // A pass there and back.
        play: 2.6,
        wait: 0,
        // Expedite's own bar: its classes and its stylesheet.
        stage: (_, on) => (
            <div className="expedite_p2p-progress style_stage-bar">
                <div className="expedite_p2p-transfer">
                    <div className={`expedite_progress-bar${on ? " is-indeterminate" : ""}`}>
                        {on && <div className="expedite_progress-fill" />}
                    </div>
                </div>
            </div>
        ),
    },
];

function DemoCard({demo, seen, speed}: { demo: Demo; seen: boolean; speed: number }) {
    const [on, setOn] = useState(true);
    const [turn, setTurn] = useState(0);
    const stage = useRef<HTMLDivElement>(null);
    const runs = on && seen;
    const play = () => setTurn((was) => was + 1);

    // A demo that plays once plays as it first comes on screen; after that, each time its bar reaches the end.
    useEffect(() => {
        if (!runs || demo.kind !== "once" || turn > 0) return;
        const first = window.setTimeout(() => setTurn(1), 0);
        return () => window.clearTimeout(first);
    }, [runs, demo, turn]);

    // Paused: everything moving on the stage stops where it is, the bar too; and goes on from there.
    useFreeze(stage, !on, seen);

    // The bar along the stage's bottom, as a video's: it fills over one play and its wait, paced by the speed as the
    // demos' other CSS animations are, so a new speed goes on from where it is. As the speed would stretch the wait
    // too, the wait is shrunk by it first: `play + wait × speed` at the speed is the play stretched and the wait as it
    // is. For a demo that plays once it's the clock: a new bar each play, and its end plays the next. A loop's fills
    // over each cycle. The Shimmer's follows the wall clock, as the Shimmer does: a new speed puts both where the clock
    // has them.
    const shimmer = demo.name === "Shimmer";
    const cycle = demo.play / speed + demo.wait;
    const barStyle = {
        "--progress-time": `${demo.play + demo.wait * speed}s`,
        animationIterationCount: demo.kind === "loop" ? "infinite" : 1,
    } as CSSProperties;
    const onWallClock = (bar: HTMLSpanElement | null) => {
        const animation = bar?.getAnimations()[0];
        if (!animation || !shimmer) return;
        animation.playbackRate = speed;
        animation.currentTime = Date.now() % (cycle * 1000) * speed;
    };

    return (
        <li className="style_demo">
            {/* A loop keeps showing while paused, frozen: only off screen does it stop. */}
            <div className="style_stage" ref={stage}>
                {demo.stage(turn, demo.kind === "loop" ? seen : runs, speed)}
                {seen && (demo.kind === "loop" || turn > 0) && (
                    <span key={`bar:${shimmer ? speed : turn}`} className="style_progress" style={barStyle} aria-hidden ref={onWallClock}
                          onAnimationEnd={demo.kind === "once" ? play : undefined} />
                )}
            </div>
            <div className="style_demo-foot">
                <span className="style_demo-text">
                    <strong>{demo.name}</strong>
                    <span>{demo.line}</span>
                </span>
                <Button className="style_demo-play" start={on ? Pause : Play} aria-pressed={on}
                        onClick={() => setOn((was) => !was)}>
                    {on ? "Pause" : "Play"}
                </Button>
            </div>
        </li>
    );
}

export default function Motion() {
    const list = useRef<HTMLUListElement>(null);
    const [seen, setSeen] = useState(false);
    const [speed, setSpeed] = useState(1);

    // GSAP's clock at the chosen speed, back to 1 when the page is left.
    useEffect(() => {
        gsap.globalTimeline.timeScale(speed);
        return () => {
            gsap.globalTimeline.timeScale(1);
        };
    }, [speed]);

    // The demos' CSS animations at the chosen speed, the bars' too.
    useCssSpeed(list, speed);

    // On screen, in a tab that's seen.
    useEffect(() => {
        const el = list.current;
        if (!el) return;
        let onScreen = false;
        const update = () => setSeen(onScreen && !document.hidden);
        const observer = new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? false;
            update();
        });
        observer.observe(el);
        document.addEventListener("visibilitychange", update);
        return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", update);
        };
    }, []);

    return (
        <>
            <div className="style_pick" role="group" aria-label="Speed">
                <span>Speed</span>
                {SPEEDS.map((pace) => (
                    <button key={pace} type="button" aria-pressed={speed === pace} onClick={() => setSpeed(pace)}>
                        {pace}×
                    </button>
                ))}
            </div>
            <ul className="style_demos" ref={list}>
                {DEMOS.map((demo) => <DemoCard key={demo.name} demo={demo} seen={seen} speed={speed} />)}
            </ul>
            <p>
                The bigger ones live where they're used: the moving mesh, the waves and the squares at the top of
                the <Link href="/">home page</Link>, and its Experience timeline.
            </p>
        </>
    );
}
