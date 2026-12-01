import {Children, type ReactNode, useRef, useState} from "react";
import {Pause, Play} from "lucide-react";
import {isDarkTheme, type Theme, THEME_INFO, THEMES} from "@/context/ThemeContext.tsx";
import {SPEEDS, useCssSpeed, useFreeze} from "../pace.ts";
import {LabContext} from "./lab.ts";

// The Lab's frame, which stays: the controls, then the ground the experiments sit on, two by two.
// - A speed and a pause, for all of them: the CSS animations and GSAP's inside follow both on their own, and an
//   experiment that paces itself reads them with useLab() (lab.ts).
// - A theme of its own: a theme is a data-theme attribute and its variables, so on the ground alone it themes only
//   what's inside. "Page" follows the site's theme.

// One experiment: what's tried, on a stage, and a plain line under it.
export function Experiment({text, children}: { text: string; children: ReactNode }) {
    return (
        <li>
            <div className="style_lab-stage">{children}</div>
            <p>{text}</p>
        </li>
    );
}

export default function LabFrame({children}: { children: ReactNode }) {
    const [theme, setTheme] = useState<Theme | null>(null);
    const [speed, setSpeed] = useState(1);
    const [paused, setPaused] = useState(false);
    const ground = useRef<HTMLDivElement>(null);
    useCssSpeed(ground, speed);
    useFreeze(ground, paused, `${speed}:${theme}`);

    return (
        <LabContext value={{speed, paused}}>
            <div className="style_pick" role="group" aria-label="The Lab's speed">
                <span>Speed</span>
                <button type="button" className="style_pick-pause" aria-pressed={paused} onClick={() => setPaused((was) => !was)}>
                    {paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
                    {paused ? "Play" : "Pause"}
                </button>
                {SPEEDS.map((pace) => (
                    <button key={pace} type="button" aria-pressed={speed === pace} onClick={() => setSpeed(pace)}>
                        {pace}×
                    </button>
                ))}
            </div>
            <div className="style_pick" role="group" aria-label="The Lab's theme">
                <span>Theme</span>
                <button type="button" aria-pressed={theme === null} onClick={() => setTheme(null)}>Page</button>
                {THEMES.map((name) => (
                    <button key={name} type="button" aria-pressed={theme === name} onClick={() => setTheme(name)}>
                        {THEME_INFO[name].label}
                    </button>
                ))}
            </div>
            <div className="style_lab-ground" ref={ground} data-theme={theme ?? undefined}
                 data-scheme={theme ? (isDarkTheme(theme) ? "dark" : "light") : undefined}>
                {Children.count(children) > 0
                    ? <ul className="style_lab">{children}</ul>
                    : <p className="style_lab-empty">Nothing being tried right now.</p>}
            </div>
        </LabContext>
    );
}
