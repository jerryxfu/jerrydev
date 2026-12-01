import {useState} from "react";
import {isDarkTheme, type Theme, THEME_INFO, THEMES, useTheme} from "@/context/ThemeContext.tsx";

// The site's themes (THEME_INFO, their variables in index.scss): a tile each, in the theme's own colours, then the
// one picked with all its colours. A theme is a data-theme attribute and its variables, so a tile and the panel show
// their theme by carrying it, as the Lab's ground: nothing here repeats a value. The hex under each colour is read
// from the styles once, when the section first draws. The words are placeholders for Jerry.

type Group = { title: string; line: string; names: string[]; text?: boolean };

const GROUPS: Group[] = [
    {title: "Background", line: "Background colours used for the pages.", names: ["bg-lt", "bg", "bg-da"]},
    {
        title: "Text",
        line: "From titles to the faintest. text-5 is the last one for reading. text-6 is for decoration.",
        names: ["text-strong", "text", "text-2", "text-3", "text-4", "text-5", "text-6"],
        text: true,
    },
    {title: "Primary", line: "The theme's main colour. The hero background starts from it.", names: ["primary-ltx", "primary-lt", "primary", "primary-da"]},
    {title: "Secondary", line: "A brighter colour for links, focus, what's selected.", names: ["secondary-lt", "secondary", "secondary-da"]},
    {title: "Accent", line: "A softer second colour.", names: ["accent-lt", "accent", "accent-da"]},
    {title: "Borders", line: "Lines and edges.", names: ["border-lt", "border", "border-da"]},
];

// The tiles' dots: what tells the themes apart at a glance.
const DOTS = ["primary", "secondary", "accent"];

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0");

// A variable's value as hex. index.scss writes them as rgba(), and the two faintest texts as a share of text-2
// (color-mix with transparent), which the browser hands back with text-2 already in: those get the share as alpha.
function toHex(value: string): { hex: string; share?: number } | null {
    const rgb = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?/.exec(value);
    if (!rgb) return null;
    const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map(Number) as [number, number, number];
    let alpha = rgb[4] === undefined ? 1 : Number(rgb[4]);
    let share: number | undefined;
    if (value.trim().startsWith("color-mix")) {
        const pct = /\)\s*([\d.]+)%/.exec(value);
        if (pct) share = Number(pct[1]);
        alpha *= (share ?? 100) / 100;
    }
    const hex = `#${hex2(r)}${hex2(g)}${hex2(b)}${alpha < 1 ? hex2(alpha * 255) : ""}`;
    return {hex, share};
}

const schemeOf = (theme: Theme) => (isDarkTheme(theme) ? "dark" : "light");

type Value = { hex: string; share?: number } | null;

// Every theme's colours as hex, read from a bare element that carries each theme in turn.
function readThemes(): Record<Theme, Record<string, Value>> {
    const probe = document.createElement("div");
    document.body.append(probe);
    const all = {} as Record<Theme, Record<string, Value>>;
    for (const theme of THEMES) {
        probe.dataset.theme = theme;
        const style = getComputedStyle(probe);
        all[theme] = Object.fromEntries(GROUPS.flatMap((group) => group.names)
            .map((name) => [name, toHex(style.getPropertyValue(`--${name}`))]));
    }
    probe.remove();
    return all;
}

export default function Themes({copied, onCopy}: { copied: string | null; onCopy: (key: string, text: string) => void }) {
    const {currentTheme} = useTheme();
    const [picked, setPicked] = useState<Theme>(currentTheme);
    const [values] = useState(readThemes);

    return (
        <>
            <div className="style_theme-tiles" role="group" aria-label="Pick a theme">
                {THEMES.map((theme) => {
                    const {label, icon: Icon} = THEME_INFO[theme];
                    return (
                        <button key={theme} type="button" className="style_theme-tile" aria-pressed={picked === theme}
                                onClick={() => setPicked(theme)}>
                            <span className="style_theme-tile-ground" data-theme={theme} data-scheme={schemeOf(theme)}>
                                <span className="style_theme-tile-name">
                                    <Icon size={16} aria-hidden />
                                    {label}
                                </span>
                                <span className="style_theme-dots" aria-hidden>
                                    {DOTS.map((dot) => <span key={dot} style={{background: `var(--${dot})`}} />)}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="style_theme" data-theme={picked} data-scheme={schemeOf(picked)}>
                {GROUPS.map((group) => (
                    <div key={group.title} className="style_theme-group">
                        <div className="style_theme-group-text">
                            <strong>{group.title}</strong>
                            <span>{group.line}</span>
                        </div>
                        <div className="style_tones">
                            {group.names.map((name) => {
                                const value = values[picked][name];
                                const key = `${picked}:${name}`;
                                return (
                                    <button key={name} type="button" className="style_tone"
                                            onClick={() => value && onCopy(key, value.hex)}
                                            aria-label={`Copy ${name}${value ? `, ${value.hex}` : ""}`}>
                                        {group.text
                                            ? <span className="style_tone-chip style_tone-chip--text" style={{color: `var(--${name})`}}>Aa</span>
                                            : <span className="style_tone-chip" style={{background: `var(--${name})`}} />}
                                        <span className="style_tone-name">{name}</span>
                                        <span className="style_tone-hex">
                                            {copied === key ? "Copied" : value
                                                ? `${value.hex.slice(0, 7)}${value.share ? ` ${value.share}%` : ""}`
                                                : ""}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}
