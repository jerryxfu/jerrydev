import {type CSSProperties, type FormEvent, type RefObject, useEffect, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {Check, Copy, Dices, Download, LoaderCircle, QrCode, TimerReset, Trash2} from "lucide-react";
import {QRCodeSVG} from "qrcode.react";
import {useLocation, useSearch} from "wouter";
import Navbar from "@/components/Nav/Navbar.tsx";
import Button from "@/components/Button/Button.tsx";
import useAutoFocus from "@/hooks/useAutoFocus.ts";
import {copyText, fromNow} from "@/utils.ts";
import {ApiError, deleteLink, getLink, getStats, makeLink, renewLink} from "./api.ts";
import {saveLabelImage} from "./labelImage.ts";
import {forgetLink, keepLink, type MyLink, readLinks} from "./links.ts";
import page, {hostOf, linkPath, REPORT_TO} from "./page.ts";
import "./Shortcut.scss";

// How long a link lasts, in days: 30 unless another is picked.
const LENGTHS = [1, 7, 30, 60];

// A name's longest, as the API's.
const NAME_MAX = 32;

// A random name, as the API's own codes (lib/code.ts there): 5 characters, without i, o, 0 or 1, which look alike.
const CODE_CHARS = "abcdefghjklmnpqrstuvwxyz23456789";
const randomName = (): string =>
    Array.from(crypto.getRandomValues(new Uint8Array(5)), (byte) => CODE_CHARS[byte % CODE_CHARS.length]).join("");

// The colours a new link's label can take: the site's palette (index.scss). Shortcut.scss softens each into the
// label's paper, so the ink reads on it in every theme.
const COLOURS = ["pink", "red", "orange", "yellow", "green", "blue", "purple"] as const;
type Colour = (typeof COLOURS)[number];
const randomColour = (): Colour => COLOURS[Math.floor(Math.random() * COLOURS.length)] ?? "pink";
const inColour = (colour: Colour) => ({"--sc-colour": `var(--${colour})`}) as CSSProperties;

// A link as it's shared (https://jerryxf.net/s/party), and as it's read (jerryxf.net/s/party).
const shortUrl = (name: string) => window.location.origin + linkPath(name);
const shortText = (name: string) => window.location.host + linkPath(name);

const expiresIn = (link: MyLink) => fromNow(Temporal.Instant.from(link.expiresAt).epochMilliseconds - Date.now());

// When a link was made, as fromNow says what's ahead: "5 minutes ago", "3 hours ago", "40 days ago".
const past = new Intl.RelativeTimeFormat("en");
function ago(at: string): string {
    const minutes = Math.max(1, Math.round((Date.now() - Temporal.Instant.from(at).epochMilliseconds) / 60_000));
    if (minutes < 60) return past.format(-minutes, "minute");
    const hours = Math.round(minutes / 60);
    if (hours < 48) return past.format(-hours, "hour");
    return past.format(-Math.round(hours / 24), "day");
}

// What the API says of a link in the list: its visits, and when it was made.
type Facts = { visits: number; createdAt: string };

// A button's key that says it worked, for a moment.
function useFlash(): [string | null, (key: string) => void] {
    const [shown, setShown] = useState<string | null>(null);
    const flash = (key: string) => {
        setShown(key);
        window.setTimeout(() => setShown((now) => (now === key ? null : now)), 1500);
    };
    return [shown, flash];
}

// Copy, which says so for a moment once it's really copied.
function useCopied(): [string | null, (key: string, text: string) => void] {
    const [copied, flash] = useFlash();
    const copy = (key: string, text: string) => {
        void copyText(text).then((ok) => {
            if (ok) flash(key);
        });
    };
    return [copied, copy];
}

// The form: the long link, a name for the short one (or none: a random code), how long it lasts.
function MakeForm({asked, onMade}: { asked: string; onMade: (name: string, link: MyLink) => void }) {
    const [url, setUrl] = useState(asked);
    const [name, setName] = useState("");
    const [days, setDays] = useState(30);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const field = useRef<HTMLInputElement>(null);
    useAutoFocus(field);

    const make = async (e: FormEvent) => {
        e.preventDefault();
        const typed = url.trim();
        if (!typed || busy) return;
        setBusy(true);
        setError(null);
        try {
            // "example.com/page", as people type it.
            const link = await makeLink(/^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`, name, days);
            setUrl("");
            setName("");
            onMade(link.name, {token: link.token, url: link.url, at: Temporal.Now.instant().toString(), expiresAt: link.expiresAt});
        } catch (err) {
            setError(err instanceof Error ? err.message : "Couldn't make the link. Try again.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="sc_form" onSubmit={make}>
            <div className="sc_field">
                <input
                    ref={field}
                    type="text"
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Paste a long link"
                    aria-label="The long link"
                    maxLength={2000}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                />
                <Button variant="main" type="submit" busy={busy} className="sc_shorten">Shorten</Button>
            </div>

            <div className="sc_options">
                <div className="sc_name">
                    <label>
                        <span aria-hidden>/s/</span>
                        <input
                            type="text"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            placeholder="pick-a-name"
                            aria-label="A name for the short link. Empty for a random one."
                            maxLength={NAME_MAX}
                            value={name}
                            // As the API takes it: a to z, digits and hyphens. A space typed becomes a hyphen.
                            onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""))}
                        />
                        {/* The characters left (Jerry). In the label: a click on it goes to the field. */}
                        <span className="sc_left" aria-hidden>({NAME_MAX - name.length})</span>
                    </label>
                    {/* For those who'd rather not leave a field empty that asks for a name (Jerry): the die puts a
                        random one in it. Again for another. */}
                    <button
                        type="button" className="sc_dice" aria-label="A random name" title="A random name"
                        onClick={() => setName(randomName())}
                    >
                        <Dices size={18} aria-hidden />
                    </button>
                </div>
                {/* Buttons that say which is on, as Rendezvous's "When in the day?" and Expedite's lengths. */}
                <div className="sc_lengths" role="group" aria-label="How long the link lasts">
                    {LENGTHS.map((length) => (
                        <button
                            key={length} type="button" aria-pressed={days === length}
                            className="sc_length" onClick={() => setDays(length)}
                        >
                            {length} day{length === 1 ? "" : "s"}
                        </button>
                    ))}
                </div>
            </div>

            {/* Always the same, whatever the name's field holds (Jerry): a line for the warning, a line for the name. */}
            <p className="sc_note">
                Shorter links can be easy to guess. Avoid linking to sensitive information.<br />
                No name? The link gets a random one.
            </p>
            {error && <p className="sc_error" role="alert">{error}</p>}
        </form>
    );
}

// A link on its label: to copy, to scan, or to save as a picture. The link just made, or one picked in the list. Each
// time, the label gets a colour at random (Jerry), and the swatches under it change it. `card` is the label itself,
// which the page scrolls to.
function Label({name, link, card}: { name: string; link: MyLink; card: RefObject<HTMLElement | null> }) {
    const [copied, copy] = useCopied();
    const [colour, setColour] = useState(randomColour);

    const save = () => {
        if (card.current) void saveLabelImage(card.current, shortText(name), name).catch(() => { /* no picture */
        });
    };

    return (
        <section ref={card} className="sc_label" aria-label="Your short link" style={inColour(colour)}>
            <div className="sc_label-text">
                <p className="sc_label-title">Your short link</p>
                <p className="sc_label-link">{shortText(name)}</p>
                <div className="sc_label-foot">
                    <button className="sc_pill" onClick={() => copy(name, shortUrl(name))}>
                        {copied === name ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                        {copied === name ? "Copied" : "Copy"}
                    </button>
                    <button className="sc_pill" onClick={save}>
                        <Download size={15} aria-hidden />
                        Save image
                    </button>
                    <span>Expires {expiresIn(link)}</span>
                </div>
                <div className="sc_swatches" role="group" aria-label="The label's colour">
                    {COLOURS.map((swatch) => (
                        <button
                            key={swatch} type="button" className="sc_swatch" style={inColour(swatch)}
                            aria-pressed={swatch === colour} aria-label={swatch} title={swatch}
                            onClick={() => setColour(swatch)}
                        />
                    ))}
                </div>
            </div>
            {/* Dark on white in every theme, as Expedite's: some scanners can't read a light code on a dark ground. */}
            <QRCodeSVG
                className="sc_qr" value={shortUrl(name)} size={112} marginSize={2}
                bgColor="#ffffff" fgColor="#1a1a1a" title="QR code of the short link"
            />
        </section>
    );
}

// The links made in this browser: where each goes, its visits, when it was made, its end, Renew, its label again, and
// Delete.
function MyLinks({links, facts, onLabel, onRenewed, onDeleted}: {
    links: Record<string, MyLink>; facts: Record<string, Facts>;
    onLabel: (name: string) => void; onRenewed: (name: string, expiresAt: string) => void; onDeleted: (name: string) => void;
}) {
    const [copied, copy] = useCopied();
    // The link being renewed, then the one just renewed: a 1 day link renewed within the hour still reads "24 hours".
    const [renewing, setRenewing] = useState<string | null>(null);
    const [renewed, flashRenewed] = useFlash();
    // The link whose Delete was pressed: it asks first, since the link stops for everyone who has it.
    const [asking, setAsking] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // One click, no question: the link only gets longer.
    const renew = async (name: string, link: MyLink) => {
        if (renewing) return;
        setRenewing(name);
        setError(null);
        try {
            const {expiresAt} = await renewLink(name, link.token);
            onRenewed(name, expiresAt);
            flashRenewed(name);
        } catch (err) {
            // Said, never forgotten: a 404 can also be an API without this route (one not deployed yet), and forgetting
            // would lose the token. A link that's really gone leaves the list when the page next asks for it.
            setError(err instanceof Error ? err.message : "The link couldn't be renewed. Try again.");
        } finally {
            setRenewing(null);
        }
    };

    const remove = async (name: string, link: MyLink) => {
        setError(null);
        try {
            await deleteLink(name, link.token);
        } catch (err) {
            // Already gone (it expired, or was deleted from elsewhere) is as good as deleted.
            if (!(err instanceof ApiError && err.status === 404)) {
                setError(err instanceof Error ? err.message : "The link couldn't be deleted. Try again.");
                return;
            }
        }
        setAsking(null);
        onDeleted(name);
    };

    // The newest first.
    const rows = Object.entries(links).sort(([, a], [, b]) => b.at.localeCompare(a.at));

    return (
        <section className="sc_mine">
            <h2>Your links</h2>
            <ul>
                {rows.map(([name, link]) => (
                    <li key={name} className="sc_row">
                        <div className="sc_row-link">
                            <a href={linkPath(name)} target="_blank" rel="noreferrer">{linkPath(name)}</a>
                            <span>{hostOf(link.url)}</span>
                            {/* The whole link, under its host: faint, and cut at two lines. */}
                            <span className="sc_row-url" title={link.url}>{link.url}</span>
                        </div>
                        {asking === name ? (
                            <div className="sc_row-ask">
                                <span>Delete it for everyone?</span>
                                <button className="sc_pill sc_pill--danger" onClick={() => void remove(name, link)}>Delete</button>
                                <button className="sc_pill" onClick={() => setAsking(null)}>Keep</button>
                            </div>
                        ) : (
                            <div className="sc_row-foot">
                                {/* A fact each, so a narrow phone breaks the line between two, never inside one. */}
                                <span>
                                    {facts[name] && (
                                        <>
                                            <span>{facts[name].visits} visit{facts[name].visits === 1 ? "" : "s"}</span>
                                            {" · "}
                                            <span>made {ago(facts[name].createdAt)}</span>
                                            {" · "}
                                        </>
                                    )}
                                    <span>expires {expiresIn(link)}</span>
                                </span>
                                <div className="sc_row-actions">
                                    <button className="sc_round" aria-label={`Copy ${linkPath(name)}`} onClick={() => copy(name, shortUrl(name))}>
                                        {copied === name ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                                    </button>
                                    <button
                                        className="sc_round" aria-label={`Renew ${linkPath(name)}`} title="Renew: its full length again, from now"
                                        onClick={() => void renew(name, link)}
                                    >
                                        {renewing === name ? <LoaderCircle size={15} className="spinning" aria-hidden />
                                            : renewed === name ? <Check size={15} aria-hidden /> : <TimerReset size={15} aria-hidden />}
                                    </button>
                                    {/* The label is gone once the page is left: this brings it back, with its QR code and
                                        Save image. */}
                                    <button
                                        className="sc_round" aria-label={`Show the label of ${linkPath(name)}`} title="Label and QR code"
                                        onClick={() => onLabel(name)}
                                    >
                                        <QrCode size={15} aria-hidden />
                                    </button>
                                    <button className="sc_round" aria-label={`Delete ${linkPath(name)}`} onClick={() => setAsking(name)}>
                                        <Trash2 size={15} aria-hidden />
                                    </button>
                                </div>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            {error && <p className="sc_error" role="alert">{error}</p>}
        </section>
    );
}

/** Shortcut (/shortcut): a long link in, a short one out. The links themselves open on Go.tsx (/s/party). */
export default function Shortcut() {
    const [, navigate] = useLocation();
    // A link to shorten, from the palette's "Shorten this link" (/shortcut?url=...): it's in the field as the page opens.
    const asked = new URLSearchParams(useSearch()).get("url") ?? "";
    const [links, setLinks] = useState(readLinks);
    const [facts, setFacts] = useState<Record<string, Facts>>({});
    // The link whose label is on the page: the one just made, or one picked in the list.
    const [labelled, setLabelled] = useState<string | null>(null);
    const card = useRef<HTMLElement>(null);
    const [stats, setStats] = useState<{ activeLinks: number; visits: number } | null>(null);

    // The footer's numbers, as Expedite's and Rendezvous's: again once a link is made or deleted.
    useEffect(() => {
        getStats().then(setStats, () => { /* no numbers, no line */
        });
    }, [links]);

    // Each link's visits and when it was made, as the page opens. One that's gone (deleted from elsewhere) leaves the list.
    useEffect(() => {
        for (const name of Object.keys(readLinks())) {
            getLink(name).then(
                (link) => setFacts((known) => ({...known, [name]: {visits: link.visits, createdAt: link.createdAt}})),
                (err: unknown) => {
                    if (!(err instanceof ApiError && err.status === 404)) return;
                    forgetLink(name);
                    setLinks(readLinks());
                },
            );
        }
    }, []);

    const onMade = (name: string, link: MyLink) => {
        keepLink(name, link);
        setLinks({...readLinks(), [name]: link}); // on the page even when the browser refused to keep it
        setFacts((known) => ({...known, [name]: {visits: 0, createdAt: link.at}}));
        setLabelled(name);
        if (asked) navigate(page.path, {replace: true});
    };

    // A new end, here and in what this browser keeps. The rest stays: the name, the visits, the label, the token.
    const onRenewed = (name: string, expiresAt: string) => {
        const link = links[name];
        if (!link) return;
        keepLink(name, {...link, expiresAt});
        setLinks((all) => ({...all, [name]: {...link, expiresAt}}));
    };

    const onDeleted = (name: string) => {
        forgetLink(name);
        setLinks((all) => Object.fromEntries(Object.entries(all).filter(([kept]) => kept !== name)));
        if (labelled === name) setLabelled(null);
    };

    // From the list: the label comes back above it, and the page goes there (it can be a screen away). The label has
    // to be on the page first, hence flushSync.
    const onLabel = (name: string) => {
        flushSync(() => setLabelled(name));
        card.current?.scrollIntoView({block: "center"});
    };

    const label = labelled ? links[labelled] : undefined;

    return (
        <div className="sc">
            <Navbar isShrunk={true} animate={false} stagger={false} />
            <div className="nav-spacer" />

            <div className="sc_container">
                <header className="sc_header">
                    <p className="sc_tag">Shortcut ✉️</p>
                    {/* The headline does what it says (Jerry): its first line is stretched, its second squished. */}
                    <h1>
                        <span className="sc_long">Long link in.</span>
                        <span className="sc_short">Short link out.</span>
                    </h1>
                </header>

                <MakeForm key={asked} asked={asked} onMade={onMade} />

                {/* By its name: a new link's label starts again, with a colour of its own. */}
                {labelled && label && <Label key={labelled} name={labelled} link={label} card={card} />}

                {Object.keys(links).length > 0 && <MyLinks links={links} facts={facts} onLabel={onLabel} onRenewed={onRenewed} onDeleted={onDeleted} />}

                <p className="sc_report">
                    Something wrong with one? <a href={`mailto:${REPORT_TO}`}>{REPORT_TO}</a>
                </p>
            </div>

            <div className="sc_spacer" />
            {stats && (
                <div className="sc_stats">
                    <span>{stats.activeLinks} link{stats.activeLinks !== 1 ? "s" : ""}</span>
                    <span>·</span>
                    <span>{stats.visits} visit{stats.visits !== 1 ? "s" : ""}</span>
                </div>
            )}
            <footer className="sc_footer">
                <p>
                    <a href="/shortcut">✉️ Shortcut</a>, made with ❤️ by Jerry
                </p>
            </footer>
        </div>
    );
}
