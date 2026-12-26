import {apiBaseUrl} from "../../main.tsx";
import {dropPath} from "./page.ts";

// The shimmer's rest between two sweeps, in seconds, on a line that can stay for minutes (a file going up, a direct
// transfer waiting for the other side or under way): longer than a short wait's 0.4 s, so it doesn't nag (Jerry).
export const LONG_WAIT_PAUSE = 1.2;

// Always one decimal place.
export function formatBytes(bytes: number): string {
    if (!bytes || bytes <= 0) return "0.0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
    return (bytes / Math.pow(k, i)).toFixed(1) + " " + sizes[i];
}

export function formatDuration(ms: number): string {
    if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
    if (ms < 3_600_000) return `${Math.round(ms / 60_000)}m`;
    return `${Math.round(ms / 3_600_000)}h`;
}

// "2h 5m", "12m": a drop's times, in hours and minutes (a drop lasts a day at most).
function span(duration: Temporal.Duration): string {
    const {hours, minutes} = duration.round({largestUnit: "hour", smallestUnit: "minute", roundingMode: "trunc"});
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

// The API's times are instants ("2026-11-02T20:33:50.123Z").
export function timeUntil(iso: string): string {
    const left = Temporal.Now.instant().until(Temporal.Instant.from(iso));
    return left.sign <= 0 ? "expired" : span(left);
}

// "2h 5m ago", "just now": the other way.
export function timeSince(iso: string): string {
    const ago = Temporal.Instant.from(iso).until(Temporal.Now.instant());
    return ago.total("minutes") < 1 ? "just now" : `${span(ago)} ago`;
}

// "at 22:31", "tomorrow at 9:15 AM", "on 10/12/2026 at 9:15 AM": when, in the reader's own clock and way of writing it.
// The hour "numeric": Chrome writes a Temporal time's "2-digit" hour without the zero that Date gave it.
export function when(iso: string): string {
    const at = Temporal.Instant.from(iso).toZonedDateTimeISO(Temporal.Now.timeZoneId());
    const time = at.toPlainTime().toLocaleString([], {hour: "numeric", minute: "2-digit"});
    const today = Temporal.Now.plainDateISO();
    const day = at.toPlainDate();
    if (day.equals(today)) return `at ${time}`;
    if (day.equals(today.add({days: 1}))) return `tomorrow at ${time}`;
    return `on ${day.toLocaleString()} at ${time}`;
}

export function getDropUrl(code: string): string {
    return window.location.origin + dropPath(code);
}

// The drop from a terminal, through the API's raw route: a text drop is printed, a file is saved under its name (-LOJ).
// The flags go last, where they're easy to change (curl takes them anywhere).
export function getCurlCommand(code: string, type: "text" | "file"): string {
    return `curl ${apiBaseUrl}/expedite/raw/${code}${type === "file" ? " -LOJ" : ""}`;
}

// Sending from a terminal: a file of any size through the script (public/expedite.sh, the file after `sh -s`) or its
// PowerShell twin (public/expedite.ps1), and a command's output piped straight to the API (32 MB at most). On Windows,
// curl.exe: Windows PowerShell's `curl` is Invoke-WebRequest.
export const SEND_FILE_COMMAND = "curl -fsSL https://jerryxf.net/expedite.sh | sh -s";
export const SEND_POWERSHELL_COMMAND = "& ([scriptblock]::Create((irm https://jerryxf.net/expedite.ps1)))";
export const SEND_PIPE_COMMAND = `curl -T - ${apiBaseUrl}/expedite/raw/`;
export const SEND_PIPE_WINDOWS_COMMAND = `curl.exe -T - ${apiBaseUrl}/expedite/raw/`;

// The CLI (the expedite-cli repository, #87), installed or updated by one line: the scripts are public/expedite/install.sh
// and install.ps1, which fetch the latest release from GitHub.
export const INSTALL_COMMAND = "curl -fsSL https://jerryxf.net/expedite/install.sh | sh";
export const INSTALL_WINDOWS_COMMAND = "irm https://jerryxf.net/expedite/install.ps1 | iex";

/**
 * Hands attachment links (the API's `downloadUrl`s) to the browser's downloads, half a second apart. Each opens in a
 * hidden frame of its own: opened in the page, a link would stop the one before it while it starts, and an error page
 * (a file deleted meanwhile) would replace the page. Chromium asks once whether to allow several. Resolves once the last
 * is asked for.
 */
export async function downloadLinks(urls: string[]): Promise<void> {
    for (const [i, url] of urls.entries()) {
        if (i > 0) await new Promise((resolve) => setTimeout(resolve, 500));
        const frame = document.createElement("iframe");
        frame.hidden = true;
        frame.src = url;
        document.body.append(frame);
        // Removed once its download has surely started: removed before, it would be stopped.
        setTimeout(() => frame.remove(), 60_000);
    }
}

export function formatSpeed(bps: number): string {
    if (!bps || bps <= 0 || !isFinite(bps)) return "—";
    return `${formatBytes(bps)}/s`;
}

export function formatEta(secs: number): string {
    if (!isFinite(secs) || secs <= 0) return "—";
    // Rounded up whole first, so 119.5 s reads "2m 0s", not "1m 60s".
    const whole = Math.ceil(secs);
    if (whole < 60) return `${whole}s`;
    return `${Math.floor(whole / 60)}m ${whole % 60}s`;
}

/** Resolve after `ms`, or reject on abort. */
export function sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const done = (): void => {
            signal.removeEventListener("abort", onAbort);
            resolve();
        };
        const onAbort = (): void => {
            window.clearTimeout(timer);
            reject(new DOMException("Cancelled", "AbortError"));
        };
        if (signal.aborted) {
            onAbort();
            return;
        }
        const timer = window.setTimeout(done, ms);
        signal.addEventListener("abort", onAbort, {once: true});
    });
}
