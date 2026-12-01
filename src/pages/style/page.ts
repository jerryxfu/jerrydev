import type {Page} from "@/head.ts";

export default {
    path: "/style",
    name: "Style",
    description: "My colours, my logo, and the typefaces I use for anything I build: a palette made around my favourite colour, #abcdef.",
    words: "palette colours colors hex logo brand guidelines fonts type abcdef themes",
    // The palette's sections: each title's id (Title in Style.tsx), with the page's path.
    sections: [
        {label: "Logo", anchor: "/style#logo", line: "My logo, the moon, in every size, to download."},
        {label: "Colours", anchor: "/style#colours", line: "My palette around #abcdef: soft, vivid and dark, and the neutrals."},
        {label: "Motion", anchor: "/style#motion", line: "The site's animations, playing, with a speed to look closer."},
        {label: "Themes", anchor: "/style#themes", line: "The site's six themes, and every colour in them."},
        {label: "Type", anchor: "/style#type", line: "The faces I use, and what for."},
        {label: "Lab", anchor: "/style#lab", line: "Things being tried, side by side."},
        {label: "Licence", anchor: "/style#licence", line: "What you may do with what's here: CC BY-NC-SA 4.0."},
    ],
} satisfies Page;
