import {type CSSProperties, Fragment, type ReactNode, useEffect, useRef, useState} from "react";
import {Check, Copy, Download, Link, PaintBucket} from "lucide-react";
import Navbar from "@/components/Nav/Navbar.tsx";
import Rise from "@/components/SectionTitle/Rise.tsx";
import Button from "@/components/Button/Button.tsx";
import {copyText} from "@/utils.ts";
import original from "@/assets/favicon.jpeg";
import {asCss, COLOURS, inkFor, NEUTRALS} from "./palette.ts";
import {press, useArrival} from "./swatches.ts";
import Morph from "@/components/Morph/Morph.tsx";
import {PaintPill, paintCursor, usePaint} from "./Paint.tsx";
import Motion from "./Motion.tsx";
import Themes from "./Themes.tsx";
import Lab from "./lab/Lab.tsx";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./Style.scss";

// My style, as a brand's guidelines: the logo in every size with a download, the palette (palette.ts), the type. A
// reference for what I make anywhere; the site itself doesn't use the palette. The words are placeholders for Jerry.

type Logo = { src: string; size: number; file: string; use: string };

// The files the site already serves, biggest first. Each row shows its own file at its own size, up to PREVIEW_MAX.
const LOGOS: Logo[] = [
    {src: original, size: 640, file: "jerryxf-logo-640.jpg", use: "The original"},
    {src: "/android-chrome512.png", size: 512, file: "jerryxf-logo-512.png", use: "Profile pictures"},
    {src: "/android-chrome192.png", size: 192, file: "jerryxf-logo-192.png", use: "App icons"},
    {src: "/apple-touch-icon.png", size: 180, file: "jerryxf-logo-180.png", use: "Apple's home screen"},
    {src: "/favicon64.png", size: 64, file: "jerryxf-logo-64.png", use: "The navbar"},
    {src: "/favicon32.png", size: 32, file: "jerryxf-logo-32.png", use: "Tabs"},
    {src: "/favicon16.png", size: 16, file: "jerryxf-logo-16.png", use: "Small tabs"},
];
const PREVIEW_MAX = 64;

// The colour rows, lightest to deepest.
const ROWS = [
    {key: "soft", title: "Soft"},
    {key: "vivid", title: "Vivid"},
    {key: "dark", title: "Dark"},
] as const;

const FACES = [
    {name: "Outfit", use: "The site: titles and text", family: `"Outfit Variable", "Outfit", system-ui, sans-serif`},
    {name: "Your system's face", use: "Longer prose", family: "var(--font-reading)"},
    {name: "JetBrains Mono", use: "Code", family: `"JetBrains Mono Variable", ui-monospace, monospace`},
    {name: "Your system's monospace", use: "Code elsewhere", family: "var(--font-code)"},
];

const SAMPLE = "The quick brown fox jumps over the lazy dog. 0123456789 !?@#$%&*()[]{}<>=+-/\\|~";

// The site's licence, as the footer says it (components/Copyright.tsx), with each of its terms in plain words. The
// icons are Creative Commons' own, lazy as in the footer.
const LICENCE_URL = "https://creativecommons.org/licenses/by-nc-sa/4.0/";
const TERMS = [
    {icon: "cc", name: "Creative Commons", line: "You may copy and share it, on the terms below."},
    {icon: "by", name: "Attribution", line: "Credit me, link to the licence, and say if you changed anything."},
    {icon: "nc", name: "NonCommercial", line: "Not for commercial use."},
    {icon: "sa", name: "ShareAlike", line: "If you build on it, share what you make under the same licence."},
];

// How I design, in three lines, at the top of the page.
const IDEAS = [
    {title: "Bold at a glance", line: "Big titles and clear shapes. You know what a page is for before you read it."},
    {title: "Modern and minimal", line: "Only what a page needs, with room around it. Motion is welcome when it's clean and means something."},
    {title: "The small stuff", line: "A number that rolls instead of jumping. A button that says it copied. A colour that reads in every theme. Few notice them, and that's fine."},
];

// Copies a text and says so for a moment, by key.
function useCopied(): [string | null, (key: string, text: string) => void] {
    const [copied, setCopied] = useState<string | null>(null);
    const timer = useRef<number>(undefined);
    const copy = (key: string, text: string) => {
        void copyText(text).then((done) => {
            if (!done) return;
            setCopied(key);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(null), 1400);
        });
    };
    return [copied, copy];
}

function Swatch({name, hex, copied, onCopy}: { name: string; hex: string; copied: boolean; onCopy: () => void }) {
    return (
        <button type="button" className="style_swatch" style={{background: hex, color: inkFor(hex)}} data-hex={hex}
                onClick={(event) => {
                    onCopy();
                    press(event.currentTarget);
                }}
                aria-label={`Copy ${name}, ${hex}`}>
            <span className="style_swatch-name">{name}</span>
            <Morph className="style_swatch-hex" text={copied ? "Copied" : hex} />
        </button>
    );
}

// A section's address, to share: /style#colours.
const linkTo = (id: string) => `${window.location.origin}/style#${id}`;

// A section's title, which rises in, with its anchor (the id) and, to the right of the text, a bare link icon that
// copies the section's address. The icon shows on hover or focus with a mouse, always on a touch screen.
function Title({id, copied, onCopy, children}: { id: string; copied: boolean; onCopy: () => void; children: ReactNode }) {
    return (
        <div className="style_title">
            <Rise id={id}>{children}</Rise>
            <button type="button" className="style_anchor" onClick={onCopy}
                    aria-label={copied ? "Link copied" : `Copy a link to ${String(children)}`}
                    title={copied ? "Copied" : "Copy link"}>
                {copied ? <Check size={20} aria-hidden /> : <Link size={20} aria-hidden />}
            </button>
        </div>
    );
}

export default function Style() {
    const [copied, copy] = useCopied();
    const colours = useRef<HTMLElement>(null);
    const arrived = useArrival(colours);
    const page = useRef<HTMLDivElement>(null);
    const paint = usePaint(page);

    // Opened at a section (/style#colours): the page comes in after the browser looked for it, so it goes there itself,
    // at once as the browser's own jump does (the site's smooth scrolling is for moves on a page).
    useEffect(() => {
        document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({behavior: "instant"});
    }, []);
    return (
        <div className="style" ref={page} data-painting={paint.painting ? "" : undefined}
             style={paint.painting ? {"--paint-cursor": paintCursor(paint.colour)} as CSSProperties : undefined}>
            <Navbar isShrunk={true} />
            <div className="nav-spacer" />

            <main className="style_container">
                <header className="style_header">
                    <h1>Style</h1>
                    <p>My colours, my logo and the typefaces for anything I make.</p>
                </header>

                <ul className="style_ideas">
                    {IDEAS.map((idea) => (
                        <li key={idea.title}>
                            <strong>{idea.title}</strong>
                            <p>{idea.line}</p>
                        </li>
                    ))}
                </ul>

                <section className="style_section style_glass">
                    <Title id="logo" copied={copied === "#logo"} onCopy={() => copy("#logo", linkTo("logo"))}>Logo</Title>
                    <p>A crescent moon at dusk. Photo taken on July 3, 2022, at 20:50:35. Use it as it is.</p>
                    <div className="style_logo">
                        <img className="style_logo-big" src={original} alt="The logo: a crescent moon in a dusk sky"
                             width={640} height={640} />
                        <ul className="style_sizes">
                            {LOGOS.map((logo) => (
                                <li key={logo.size}>
                                    <span className="style_sizes-pic">
                                        <img src={logo.src} alt="" width={Math.min(logo.size, PREVIEW_MAX)}
                                             height={Math.min(logo.size, PREVIEW_MAX)} />
                                    </span>
                                    <span className="style_sizes-text">
                                        <strong>{logo.size} × {logo.size}</strong>
                                        <span>{logo.use}</span>
                                    </span>
                                    <a className="style_get" href={logo.src} download={logo.file}
                                       aria-label={`Download the ${logo.size} pixel logo`} title={`Download ${logo.file}`}>
                                        <Download size={18} aria-hidden />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="style_section style_glass style_glass--solid style_colours" ref={colours}
                         data-arrived={arrived ? undefined : "no"}>
                    <div className="style_section-head">
                        <div>
                            <Title id="colours" copied={copied === "#colours"} onCopy={() => copy("#colours", linkTo("colours"))}>Colours</Title>
                            <p>Colours made around my favourite colour, #abcdef: soft ones, vivid "normal" ones, and dark
                                ones for dark backgrounds. Click a colour to copy it.</p>
                        </div>
                        <div className="style_head-actions">
                            <Button className="style_paint-button" start={PaintBucket} aria-pressed={paint.painting} data-paint-ui
                                    onClick={paint.painting ? paint.stop : paint.start}>
                                Paint
                            </Button>
                            <Button start={copied === "css" ? Check : Copy} onClick={() => copy("css", asCss())}>
                                {copied === "css" ? "Copied" : "Copy as CSS"}
                            </Button>
                        </div>
                    </div>

                    {ROWS.map((row) => (
                        <Fragment key={row.key}>
                            <h3>{row.title}</h3>
                            <div className="style_swatches">
                                {COLOURS.map((c) => {
                                    const name = row.key === "soft" ? c.name : `${c.name}-${row.key === "vivid" ? "vivid" : "da"}`;
                                    const hex = c[row.key];
                                    return <Swatch key={c.name} name={c.name} hex={hex} copied={copied === name}
                                                   onCopy={() => copy(name, hex)} />;
                                })}
                            </div>
                        </Fragment>
                    ))}

                    <h3>Neutrals</h3>
                    <div className="style_swatches">
                        {NEUTRALS.map((n) => (
                            <Swatch key={n.name} name={n.name} hex={n.hex} copied={copied === n.name}
                                    onCopy={() => copy(n.name, n.hex)} />
                        ))}
                    </div>
                </section>

                <section className="style_section style_glass">
                    <Title id="motion" copied={copied === "#motion"} onCopy={() => copy("#motion", linkTo("motion"))}>Motion</Title>
                    <p>Motion is kept for a few chosen places, or when it's <i>cool</i>. Content mostly stays still.</p>
                    <Motion />
                </section>

                <section className="style_section style_glass">
                    <Title id="themes" copied={copied === "#themes"} onCopy={() => copy("#themes", linkTo("themes"))}>Themes</Title>
                    <p>The site's themes, and all their colours. Click a colour to copy it.</p>
                    <Themes copied={copied} onCopy={copy} />
                </section>

                <section className="style_section style_glass">
                    <Title id="type" copied={copied === "#type"} onCopy={() => copy("#type", linkTo("type"))}>Type</Title>
                    <ul className="style_faces">
                        {FACES.map((face) => (
                            <li key={face.name} className="style_face">
                                <span className="style_face-sample" style={{fontFamily: face.family}}>Aa</span>
                                <div>
                                    <strong>{face.name}</strong>
                                    <span>{face.use}</span>
                                    <p style={{fontFamily: face.family}}>{SAMPLE}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="style_section style_glass">
                    <Title id="lab" copied={copied === "#lab"} onCopy={() => copy("#lab", linkTo("lab"))}>Lab</Title>
                    <p>Things being tried.</p>
                    <Lab />
                </section>

                <section className="style_section style_glass">
                    <Title id="licence" copied={copied === "#licence"} onCopy={() => copy("#licence", linkTo("licence"))}>Licence</Title>
                    <p>
                        jerryxf.net © 2022 by Jerry F. is licensed
                        under <a href={LICENCE_URL}>CC BY-NC-SA 4.0</a>.
                    </p>
                    <ul className="style_terms">
                        {TERMS.map((term) => (
                            <li key={term.icon}>
                                <img src={`https://mirrors.creativecommons.org/presskit/icons/${term.icon}.svg`} alt=""
                                     width={36} height={36} loading="lazy" />
                                <span>
                                    <strong>{term.name}</strong>
                                    <span>{term.line}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </main>
            <PaintPill paint={paint} />
        </div>
    );
}
