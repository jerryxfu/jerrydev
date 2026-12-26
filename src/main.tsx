import {type ReactNode, StrictMode, Suspense, useEffect} from "react";
import {createRoot} from "react-dom/client";
import {Redirect, Route, Switch, useLocation} from "wouter";

import "@fontsource-variable/outfit/index.css";
import "./index.scss";
import HomePage from "./pages/HomePage/HomePage.tsx";
import {ThemeProvider} from "./context/ThemeContext.tsx";
import NotFoundPage from "./pages/NotFoundPage/NotFoundPage.tsx";
import ErrorBoundary from "./components/ErrorBoundary.tsx";
import OfflineToast from "./components/OfflineToast/OfflineToast.tsx";
import HangToast from "./components/HangToast/HangToast.tsx";
import PaletteHost from "./components/Palette/PaletteHost.tsx";
import lazyPage from "./lazyPage.ts";

const LazyExpedite = lazyPage(() => import("./pages/ExpeditePage/Expedite.tsx"));
const LazySuperIcu = lazyPage(() => import("./pages/supericu/SuperICU.tsx"));
const LazyScheduler = lazyPage(() => import("./pages/scheduler/Scheduler.tsx"));
const LazyRendezvous = lazyPage(() => import("./pages/rendezvous/Rendezvous.tsx"));
const LazyShortcut = lazyPage(() => import("./pages/shortcut/Shortcut.tsx"));
const LazyShortcutGo = lazyPage(() => import("./pages/shortcut/Go.tsx"));
const LazyTime = lazyPage(() => import("./pages/time/Time.tsx"));
const LazyFirebreak = lazyPage(() => import("./pages/firebreak/Firebreak.tsx"));
const LazyStyle = lazyPage(() => import("./pages/style/Style.tsx"));
const LazyBlog = lazyPage(() => import("./pages/BlogPage/BlogPage.tsx"));
const LazyPost = lazyPage(() => import("./pages/BlogPage/PostPage.tsx"));
const LazyTopic = lazyPage(() => import("./pages/BlogPage/TopicPage.tsx"));

const LOCAL_STORAGE_VERSION = "v1";

// A browser can refuse storage altogether (a "block all cookies" setting): reading it then throws, and here, before
// anything is drawn, that would leave the page blank. The site works without it, minus what it remembers.
try {
    if (localStorage.getItem("app-version") !== LOCAL_STORAGE_VERSION) {
        localStorage.clear();
        localStorage.setItem("app-version", LOCAL_STORAGE_VERSION);
    }
} catch {
    // nothing stored to clear
}

export const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";
export const apiBaseUrl = "https://api.jerryxf.net";
// export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ??
//     (isDev ?
//             "http://localhost:3001" // dev
//             : "https://api.jerryxf.net" // prod
//     );

// region this passes build, and does absolutely nothing. TypeScript hell.
type Rev<S extends string> = S extends `${infer H}${infer R}` ? `${Rev<R>}${H}` : "";
const seed = "void" as const;
type Eq<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const nothing = <const T extends string>(s: T): Proven<T> =>
    [...s].reverse().reverse().join("") as Proven<T>;
type Proven<S extends string> = Eq<Rev<Rev<S>>, S> extends true ? S : never;
void (nothing(seed) satisfies "void");
try {
    void (null as unknown as { z(): never })!.z();
} catch {
    label:
        //noinspection LoopStatementThatDoesntLoopJS
        for (
            // @ts-expect-error TS2873: This kind of expression is always falsy
            let i = +!void 0; i > 0; i--
        ) {
            // noinspection UnnecessaryLabelOnBreakStatementJS
            break label;
        }
}
// endregion

const renderLazy = (element: ReactNode) => (
    <Suspense fallback={null}>
        {element}
    </Suspense>
);

function sectionInAddress(): string {
    const hash = window.location.hash.slice(1);
    try {
        return decodeURIComponent(hash);
    } catch {
        return hash; // a stray "%"
    }
}

// The page Back or Forward is going to: the browser puts that one back where it was. (A click on a section's link is a
// popstate too, with the page's own path.)
let returningTo: string | null = null;
window.addEventListener("popstate", () => {
    returningTo = window.location.pathname;
});

// Client-side navigation preserves scroll position, so a route change would otherwise land you partway down the new page:
// it starts at its top, or at the section its address names (/#projects). The browser can't go to that one itself: it
// looks for it as the page loads, before anything is drawn.
function ScrollToTop() {
    const [pathname] = useLocation();

    useEffect(() => {
        const returning = returningTo === pathname;
        returningTo = null;
        const id = sectionInAddress();
        if (id && returning) return;
        if (!id) {
            window.scrollTo({top: 0, left: 0, behavior: "instant"});
            return;
        }
        const go = (): boolean => {
            const section = document.getElementById(id);
            section?.scrollIntoView({behavior: "instant"});
            return section !== null;
        };
        if (go()) return;
        // The page's chunk is still loading. A few seconds at most: past that, it would move someone who's reading.
        const watch = new MutationObserver(() => {
            if (go()) watch.disconnect();
        });
        watch.observe(document.body, {childList: true, subtree: true});
        const timer = window.setTimeout(() => watch.disconnect(), 5000);
        return () => {
            watch.disconnect();
            window.clearTimeout(timer);
        };
    }, [pathname]);

    return null;
}

// The title and the tags search engines read, for the page on screen (src/head.ts). The built HTML already has them for
// the page it was loaded as; this keeps them right as the app moves on, and marks unknown addresses as not found.
// Imported when needed: head.ts reads the blog's post list, which the home page's first chunk leaves out (see useLatestPost).
function PageHead() {
    const [pathname] = useLocation();

    useEffect(() => {
        // An address that has moved on before head.ts came (/e, sent on to /expedite) no longer gets its head: the two
        // imports can answer in either order, and the old one would leave "404 Not Found" over the page.
        let here = true;
        void import("./head.ts").then(({applyHead, headFor}) => {
            if (!here) return;
            const head = headFor(pathname);
            if (!head && isDev) console.warn(`No entry for ${pathname} in src/head.ts: fine on a 404, otherwise add the page there.`);
            applyHead(head);
        }).catch(() => {
            // Offline, or a deploy swapped the chunk out: the tags already there stay.
        });
        return () => {
            here = false;
        };
    }, [pathname]);

    return null;
}

// Dates and times go through Temporal (README, "Dates and times"). Safari doesn't have it yet (Nov 2026): it gets the
// polyfill, under 20 kB, before anything is drawn. So no module may use Temporal as it loads, only once the app runs.
if (!("Temporal" in globalThis)) await import("temporal-polyfill/global");

const expedite = renderLazy(<LazyExpedite />);
const rendezvous = renderLazy(<LazyRendezvous />);

const rootElement = document.getElementById("root");
if (!rootElement) {
    throw new Error("Root element not found");
}
const root = createRoot(rootElement);

root.render(
    <StrictMode>
        <ErrorBoundary>
            <ThemeProvider>
                <ScrollToTop />
                <PageHead />
                {/* After ScrollToTop: a post line opened from the palette scrolls once the page is at its top. */}
                <PaletteHost />
                <OfflineToast />
                <HangToast />
                {/* Each route needs its entry in src/head.ts, or search engines are told it doesn't exist. */}
                <Switch>
                    <Route path="/"><HomePage /></Route>
                    <Route path="/blog">{renderLazy(<LazyBlog />)}</Route>
                    {/* Ahead of /blog/:slug. They differ in segment count so the order is not load-bearing,
                        but keeping it first documents that topics are not posts. */}
                    <Route path="/blog/topics/:topic">{renderLazy(<LazyTopic />)}</Route>
                    <Route path="/blog/:slug">{renderLazy(<LazyPost />)}</Route>
                    {/* A tool and its codes (a drop is /e/K7XQ4: the letter is in the tool's page.ts) are one page, which
                        reads the code with useParams. The same element on both routes, so React keeps the page as the
                        address moves between them. A letter with no code after it (/e or /e/) is sent to its tool. */}
                    <Route path="/expedite">{expedite}</Route>
                    <Route path="/e/:code">{expedite}</Route>
                    <Route path="/e"><Redirect to="/expedite" replace /></Route>
                    <Route path="/scheduler">{renderLazy(<LazyScheduler />)}</Route>
                    <Route path="/rendezvous">{rendezvous}</Route>
                    <Route path="/r/:code">{rendezvous}</Route>
                    <Route path="/r"><Redirect to="/rendezvous" replace /></Route>
                    <Route path="/shortcut">{renderLazy(<LazyShortcut />)}</Route>
                    {/* A short link: a page of its own, apart from the tool's. It's on the way to somewhere else, so
                        it loads as little as it can. */}
                    <Route path="/s/:name">{renderLazy(<LazyShortcutGo />)}</Route>
                    <Route path="/s"><Redirect to="/shortcut" replace /></Route>
                    <Route path="/time">{renderLazy(<LazyTime />)}</Route>
                    <Route path="/firebreak">{renderLazy(<LazyFirebreak />)}</Route>
                    <Route path="/style">{renderLazy(<LazyStyle />)}</Route>
                    <Route path="/supericu">{renderLazy(<LazySuperIcu />)}</Route>
                    <Route><NotFoundPage /></Route>
                </Switch>
            </ThemeProvider>
        </ErrorBoundary>
    </StrictMode>
);