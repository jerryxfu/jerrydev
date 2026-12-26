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

// A colour as the browser computed it, as hex: "rgb(52, 52, 52)", or "color(srgb 0.2 0.2 0.2 / 0.69)" for the two
// faintest texts, a share of text-2 (color-mix with transparent), which comes out as the alpha.
function toHex(computed: string): { hex: string; share?: number } | null {
    const [r, g, b, alpha = 1] = (computed.match(/[\d.]+/g) ?? []).map(Number);
    if (r === undefined || g === undefined || b === undefined) return null;
    const mixed = computed.startsWith("color(");
    const scale = mixed ? 255 : 1;
    const hex = `#${hex2(r * scale)}${hex2(g * scale)}${hex2(b * scale)}${alpha < 1 ? hex2(alpha * 255) : ""}`;
    return {hex, share: mixed ? Math.round(alpha * 100) : undefined};
}

const schemeOf = (theme: Theme) => (isDarkTheme(theme) ? "dark" : "light");

type Value = { hex: string; share?: number } | null;

// Every theme's colours as hex, read from a bare element that carries each theme in turn. Each one is put on it as its
// text colour: a variable's own text isn't always what index.scss says, as the build rewrites rgba() to hex.
function readThemes(): Record<Theme, Record<string, Value>> {
    const probe = document.createElement("div");
    document.body.append(probe);
    const all = {} as Record<Theme, Record<string, Value>>;
    for (const theme of THEMES) {
        probe.dataset.theme = theme;
        const style = getComputedStyle(probe);
        all[theme] = Object.fromEntries(GROUPS.flatMap((group) => group.names).map((name) => {
            probe.style.color = `var(--${name})`;
            return [name, toHex(style.color)];
        }));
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
