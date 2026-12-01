// My palette, made around my blue, #abcdef. A reference for anything I make, not the site's own colours (those are
// in index.scss, per theme). Made in OKLCH so each row looks even: the hue turns, the lightness and strength stay.
// Soft: the blue's own lightness and strength. Red, purple and brown a bit deeper, yellow a bit lighter, so each still
// reads as its colour. Vivid: the everyday colours, strong but a little soft and cool, as the soft ones; the blue is the
// site's cornflower. Dark: the same hues, deep and muted, for dark backgrounds; white text reads on all of them (4.5:1
// or more). The neutrals are pure greys, so they go with every colour.

export type Colour = { name: string; soft: string; vivid: string; dark: string };
export type Neutral = { name: string; hex: string };

export const COLOURS: Colour[] = [
    {name: "red", soft: "#ea9794", vivid: "#e15957", dark: "#8d4443"},
    {name: "orange", soft: "#f0b68f", vivid: "#ed8641", dark: "#955b3a"},
    {name: "yellow", soft: "#eee3a1", vivid: "#f0cf4c", dark: "#856d30"},
    {name: "green", soft: "#a2d2ab", vivid: "#4eb068", dark: "#426f4c"},
    {name: "teal", soft: "#99d4d3", vivid: "#21adad", dark: "#2f6f6f"},
    {name: "blue", soft: "#abcdef", vivid: "#6290e7", dark: "#3a6089"},
    {name: "purple", soft: "#baaee3", vivid: "#886acf", dark: "#5c4e82"},
    {name: "pink", soft: "#e6a9c5", vivid: "#d863a0", dark: "#834765"},
    {name: "brown", soft: "#c09c84", vivid: "#996845", dark: "#694b39"},
];

export const NEUTRALS: Neutral[] = [
    {name: "white-lt", hex: "#fdfdfd"},
    {name: "white", hex: "#fcfcfc"},
    {name: "white-da", hex: "#f5f5f5"},
    {name: "gray-lt", hex: "#d1d1d1"},
    {name: "gray", hex: "#8c8c8c"},
    {name: "gray-da", hex: "#484848"},
    {name: "black-lt", hex: "#1d1d1d"},
    {name: "black", hex: "#121212"},
    {name: "black-da", hex: "#090909"},
];

const WHITE = "#fcfcfc";
const BLACK = "#121212";

// The palette's white or black, whichever reads better on a colour (the higher contrast).
export function inkFor(hex: string): string {
    const luminance = (h: string) => {
        const channel = (i: number) => {
            const c = parseInt(h.slice(i, i + 2), 16) / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
    };
    const y = luminance(hex);
    return (luminance(WHITE) + 0.05) / (y + 0.05) >= (y + 0.05) / (luminance(BLACK) + 0.05) ? WHITE : BLACK;
}

// The whole palette as CSS variables, to paste anywhere.
export function asCss(): string {
    const lines = [
        ...COLOURS.map((c) => `    --abc-${c.name}: ${c.soft};`),
        ...COLOURS.map((c) => `    --abc-${c.name}-vivid: ${c.vivid};`),
        ...COLOURS.map((c) => `    --abc-${c.name}-da: ${c.dark};`),
        ...NEUTRALS.map((n) => `    --abc-${n.name}: ${n.hex};`),
    ];
    return `/* My palette, made around #abcdef. jerryxf.net/style */\n:root {\n${lines.join("\n")}\n}\n`;
}
