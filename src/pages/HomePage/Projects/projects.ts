import type {ReactElement} from "react";
import type {IsoDay} from "@/utils.ts";
import _llmvsllm from "@/assets/projects/llmvsllm.jpeg";
import _baputils from "@/assets/projects/baputils.jpeg";
import _expedite from "@/assets/projects/expedite.jpeg";
import _jerrybot from "@/assets/projects/jerrybot.jpeg";
import _jerryxf from "@/assets/projects/jerryxf.jpeg";
import _conditioner from "@/assets/projects/conditioner.jpeg";
import _kahootBot from "@/assets/projects/kahootbot.mp4";
import _weatherStation from "@/assets/projects/weather_station.jpeg";
// import _endPortal from "@/assets/projects/end_portal.jpg";
import _supericu from "@/assets/projects/supericu.jpeg";
import _doublestartyre from "@/assets/projects/doublestartyre.jpeg";
import _scorekeeper from "@/assets/projects/scorekeeper.jpeg";
import _scheduler from "@/assets/projects/scheduler.jpeg";
import _autoscout from "@/assets/projects/autoscout.jpeg";
import _medive from "@/assets/projects/medive.jpeg";
import _unveil_dark from "@/assets/projects/unveil/unveil_dark.png";
import _unveil_light from "@/assets/projects/unveil/unveil_light.png";
import _homeisland from "@/assets/projects/home-island.jpeg";
import _technexus from "@/assets/projects/technexus.png";
import _rendezvous from "@/assets/projects/rendezvous.jpeg";
import _shortcut from "@/assets/projects/shortcut.png";
import _tools_light from "@/assets/projects/tools_light.jpeg";
import _tools_dark from "@/assets/projects/tools_dark.jpeg";
import _vite_light from "@/assets/projects/vite_light.jpeg";
import _vite_dark from "@/assets/projects/vite_dark.jpeg";
import _hiddengarden from "@/assets/projects/hiddengarden.jpeg";
import _guides from "@/assets/projects/guides.jpeg";
import _stats from "@/assets/projects/stats.jpeg";
import _time from "@/assets/projects/time.jpeg";

// The projects, as data. Projects.tsx renders them as a grid of small cards you can filter by tag, each opening into
// the full card.
//
// subTitle is what the small card says under the title, up to three lines; description is for the full card. Credits
// and clients go in footer, as on any card: "For Maria", "With Raphaël & Samy".

// The tags, in the order their filter chips render. A project can carry several. "archived" is what used to hide
// a project behind a checkbox: it now has its own chip.
export const CATEGORIES = {
    web: "Web",
    tools: "Tools",
    ai: "AI & medicine",
    robotics: "Robotics & hardware",
    mods: "Bots & mods",
    archived: "Archived",
} as const;

export type Category = keyof typeof CATEGORIES;

export const categoryIds = Object.keys(CATEGORIES) as Category[];

export type Project = {
    // Either a URL to an image or video asset, or a rendered element for vector marks. An element is passed straight
    // through untouched: no src, no alt, no format sniffing, since it carries its own <title> for the accessible name.
    image: string | ReactElement;
    // For the dark themes, when the image only reads on a light background.
    imageDark?: string;
    title: string;
    subTitle?: string;
    description: string;
    chipText?:
        "🌀 Concept"
        | "🧩 MVP" // Minimum Viable Product
        | "🚧 WIP" // Work In Progress
        | "🟢 Stable" // The project is stable and maintained
        | "💤 Stalled" // The project works but is not actively maintained
        | "⚠️ Deprecated" // The project is deprecated and should not be used
        | "🗑️ Obsolete" // The project is no longer relevant or useful
        | "🔴 Broken" // The project does not work
        | "❌Abandoned" // The project does not work and no longer maintained
        | "🛠️ Maintenance" // The project is under maintenance
        | "🌅 Sunsetting" // The project is no longer maintained but still available
        | "✅ Completed" // The project is completed and no further work is planned
        | "📦 Archived" // The project is archived and read-only
        | "🔒 Internal" // The project is internal and not publicly available
        | string;
    // The card's link, in its corner: the project itself, or a post about it.
    url?: string;
    // Credits and clients: "For Maria", "With Raphaël & Samy".
    footer?: string;
    // The day, so the card can say "18-05-2026 (141 days ago)" on the day it's read.
    date: IsoDay;
    categories: Category[];
};

// Shown in this order, everywhere: the order is the curation.
export const projects: Project[] = [
    {
        title: "Home Island",
        subTitle: "Custom browser start page",
        image: _homeisland,
        chipText: "🟢 Stable",
        date: "2026-02-05",
        url: "https://github.com/jerryxfu/home-island",
        description: "A beautiful, minimalist browser extension with time-based dynamic backgrounds and personalized settings. Available on Chrome, Firefox, and Safari.",
        footer: "Click image for links",
        categories: ["web"],
    },
    {
        title: "Expedite",
        subTitle: "Share files and text snippets instantly!",
        image: _expedite,
        chipText: "🟢 Stable",
        date: "2026-05-18",
        description: "A webpage for quickly sharing files and text snippets with other people or across your own devices",
        url: "/expedite",
        footer: "Same-day shipping!",
        categories: ["web", "tools"],
    },
    {
        title: "TechNexus",
        subTitle: "A companion app for FRC",
        image: _technexus,
        chipText: "🟢 Stable",
        date: "2026-04-08",
        url: "https://technexus.jerryxf.net",
        description: "A mobile app that provides dynamic schedule updates and useful tools & information for FIRST Robotics competition team members.",
        footer: "iOS & Android · With Raphaël & Samy",
        categories: ["robotics"],
    },
    {
        title: "Shortcut",
        subTitle: "Long links made short",
        image: _shortcut,
        chipText: "🟢 Stable",
        description: "A webpage that makes a long link short, like jerryxf.net/s/party. Pick a name for it or get a random one. A link lasts up to 60 days, shows where it goes before it takes you there, and needs no account.",
        url: "/shortcut",
        date: "2026-11-12",
        categories: ["web", "tools"],
    },
    {
        title: "MEDIVE",
        subTitle: "Research project",
        image: _medive,
        chipText: "🚧 WIP",
        date: "2025-08-14",
        url: "https://github.com/jerryxfu/medive",
        description: "An AI system that generates differential diagnoses from free-text symptom presentations using a hybrid model that fuses biomedical text embeddings with medical ontology concept embeddings.",
        footer: "IB Extended Essay",
        categories: ["ai"],
    },
    {
        title: "HiddenGarden",
        subTitle: "A florist's website",
        image: _hiddengarden,
        chipText: "🟢 Stable",
        description: "HiddenGarden is a flower shop founded by Maria. This is their website built by me, featuring many flower options and online ordering.",
        url: "https://hiddengarden.pages.dev",
        date: "2026-06-12",
        footer: "For Maria",
        categories: ["web"],
    },
    {
        title: "BapUtils",
        subTitle: "A Hypixel Skyblock Minecraft mod",
        image: _baputils,
        chipText: "🚧 WIP",
        date: "2023-06-24",
        url: "https://github.com/jerryxfu/BapUtils",
        description: "BapUtils is a lightweight Minecraft Fabric mod for Hypixel Skyblock that provides various quality of life utilities. The update to Minecraft version 26.2 is underway",
        footer: "/bap",
        categories: ["mods"],
    },
    {
        title: "Rendezvous",
        subTitle: "A tool to help schedule group events",
        image: _rendezvous,
        chipText: "🟢 Stable",
        description: "Planning a meetup but coordinating availabilities is a nightmare? Create and event, share a code or link, and let everyone select when they're free!",
        url: "/rendezvous",
        date: "2026-05-22",
        categories: ["web", "tools"],
    },
    {
        title: "Time",
        subTitle: "Clocks, timers, date math and an A/V sync test",
        image: _time,
        chipText: "🟢 Stable",
        date: "2026-06-10",
        description: "A webpage of time tools: a Unix time converter, world clocks, a countdown, a stopwatch, a date calculator and an A/V sync test pattern for checking display lag.",
        url: "/time",
        categories: ["web", "tools"],
    },
    {
        title: "Scheduler",
        subTitle: "A schedule visualizer and comparer",
        image: _scheduler,
        chipText: "🟢 Stable",
        date: "2025-08-27",
        url: "/scheduler",
        description: "A web app to visualize and compare daily/weekly schedules.",
        categories: ["web", "tools"],
    },
    {
        title: "ORCA",
        subTitle: "Live data fusion for intel assessments",
        image: _unveil_dark,
        imageDark: _unveil_light,
        chipText: "🌀 Concept",
        date: "2025-10-01",
        url: "https://unveiltechnologies.com",
        description: "Fusing live, multi-source data into actionable insight and explainable intel assessments, for Unveil Technologies. Built for any operation where understanding can't wait. It never shipped, but planning it all the way through taught me a lot.",
        footer: "TRL-3",
        categories: ["ai"],
    },
    {
        title: "Kahoot! bot",
        subTitle: "Plays Kahoot! on command",
        image: _kahootBot,
        chipText: "🟢 Stable",
        date: "2024-07-01",
        url: "https://github.com/jerryxfu/kahoot-bot",
        description: "A Kahoot bot that can join games, answer questions, and send reactions at your command. Built using Python and Playwright to automate the web interface.",
        categories: ["mods"],
    },
    {
        title: "Guide",
        subTitle: "Guides about various stuff",
        image: _guides,
        chipText: "🟢 Stable",
        description: "Practical guides to tools worth knowing, usually created at the request of friends. Each one starts from zero and doubles as a reference you can come back to. Currently has python, git, and excel.",
        url: "/blog/topics/guides",
        date: "2026-08-21",
        categories: ["tools"],
    },
    {
        title: "*.jerryxf.net",
        subTitle: "This website, right here!",
        image: _jerryxf,
        chipText: "🟢 Stable",
        date: "2022-07-25", // aspectofjerry.dev registration date
        description: "This portfolio website, the blog, as well as the API that empowers other projects.",
        url: "/blog/hello-blog",
        categories: ["web"],
    },
    {
        title: "Vite + React + TS template",
        subTitle: "A modern website template",
        image: _vite_light,
        imageDark: _vite_dark,
        chipText: "🟢 Stable",
        date: "2026-05-22", // first commit
        url: "https://github.com/jerryxfu/vite-react-ts",
        description: "An opinionated starter for React projects. Ships TypeScript in strict mode, Vite, SCSS with light/dark custom properties, wouter routing, an error boundary, an ESLint flat config, and an offline-capable PWA.",
        categories: ["tools", "web"],
    },
    {
        title: "stats.jerryxf",
        subTitle: "Cool live data feeds",
        image: _stats,
        chipText: "🟢 Stable",
        date: "2026-07-22",
        url: "https://stats.jerryxf.net",
        description: "A collection of diverse live data feeds, including Quebec ER capacity and Hypixel Skyblock Attribute Shards Fusion prices.",
        categories: ["web", "ai"],
    },
    {
        title: "JerryBot",
        subTitle: "A comprehensive discord bot",
        image: _jerrybot,
        chipText: "🟢 Stable",
        url: "https://github.com/jerryxfu/jerrybot-discord",
        date: "2021-09-01",
        description: "JerryBot is a comprehensive all purpose Discord bot that provides various utilities and fun features.",
        categories: ["mods"],
    },
    {
        title: "SuperICU",
        subTitle: "A tool to preview ICU monitor data",
        image: _supericu,
        chipText: "🟢 Stable",
        date: "2025-08-19",
        url: "/supericu",
        description: "SuperICU is a tool to playback and visualize data from Intensive Care Unit monitor logs, including waveforms, vitals, and alarms, all in a patient monitor-like interface.",
        categories: ["ai"],
    },
    {
        title: "Doublestartyre CA",
        subTitle: "A tire distributor's website",
        image: _doublestartyre,
        chipText: "🟢 Stable",
        date: "2024-07-11",
        url: "https://doublestartyre.ca",
        description: "Doublestartyre.ca is a website for Doublestar Tire, a Dodo Wheels partner in Canada.",
        footer: "For Dodo Wheels",
        categories: ["web"],
    },
    {
        title: "FRC Scorekeeper",
        subTitle: "A FRC scorekeeper interface for REEFSCAPE season",
        image: _scorekeeper,
        chipText: "📦 Archived",
        date: "2025-05-09",
        url: "https://www.lapresse.ca/societe/2025-05-18/mission-la-robotique-pour-tous-et-toutes.php",
        description: "A real-time score tracking and broadcasting app for our off-season robotics competition.",
        footer: "RSEQ Montreal",
        categories: ["robotics", "web", "archived"],
    },
    {
        title: "Conditioner",
        subTitle: "A rule based diagnostic app",
        image: _conditioner,
        chipText: "🗑️ Obsolete",
        date: "2025-07-24",
        url: "/#:~:text=MEDIVE",
        description: "Conditioner is a weighted rule-based diagnostic app that allows users to select symptoms and receive preliminary feedback on their \"condition\". Superseded by MEDIVE.",
        categories: ["ai", "archived"],
    },
    {
        title: "RPI Pico weather station",
        subTitle: "A small indoor weather station",
        image: _weatherStation,
        chipText: "✅ Completed",
        date: "2025-02-08",
        description: "A cool Raspberry Pi Pico bricolage weather station that displays temperature, humidity, pressure, and air quality info along with dynamic lighting.",
        categories: ["robotics"],
    },
    {
        title: "Tools",
        subTitle: "A repo with random utility scripts",
        image: _tools_light,
        imageDark: _tools_dark,
        chipText: "🟢 Stable",
        date: "2026-06-15",
        url: "https://github.com/jerryxfu/tools",
        description: "A repository with random utility scripts that I use here and there.",
        categories: ["tools"],
    },
    {
        title: "FRC AutoScout",
        subTitle: "Autonomous scouting for FRC",
        image: _autoscout,
        chipText: "🗑️ Obsolete",
        date: "2024-03-23", // MotionLens creation
        description: "A Python script that uses The Blue Alliance data to generate scouting reports, including Zebra MotionWorks motion analysis.",
        url: "https://github.com/jerryxfu/auto-scout",
        categories: ["robotics", "archived"],
    },
    {
        title: "LLM vs LLM",
        subTitle: "Two LLMs debate on a given topic",
        image: _llmvsllm,
        chipText: "📦 Archived",
        url: "https://github.com/jerryxfu/llmvsllm",
        date: "2024-05-18",
        description: "LLM vs LLM was a project that allowed two large language models to debate on a given topic, showcasing the capabilities (or inability) of LLMs in generating coherent and relevant arguments.",
        categories: ["ai", "archived"],
    },
    // Still to come, from the old card list:
    // Cyclic (sleep cycle calculator and periods tracker, 🌀 Concept, 2025-12-28, iOS & Android)
    // Pulse (screen time micro-session limiter, 🌀 Concept, 2026-04-20, iOS & Android)
    // TechDashboard (pit dashboard for FRC, 🌀 Concept),
    // MegaCSV (/megacsv, 🌀 Concept), Itinerary (public transit, 🌀 Concept)
];

// The oldest project's year, for "21 projects since 2019".
export const firstYear = (): number => Math.min(...projects.map((project) => Temporal.PlainDate.from(project.date).year));

export const imageFor = (project: Project, dark: boolean): Project["image"] =>
    dark && project.imageDark ? project.imageDark : project.image;
