import {useEffect, useRef, useState} from "react";
import {ArrowDown, ArrowUp} from "lucide-react";
import Button from "@/components/Button/Button.tsx";
import {type PartState, type UploadSnapshot} from "../types.ts";
import {formatBytes, formatEta, formatSpeed, LONG_WAIT_PAUSE} from "../utils.ts";
import Shimmer from "@/components/Shimmer/Shimmer.tsx";
import "./UploadProgress.scss";

interface Props {
    snapshot: UploadSnapshot;
    /** The file's SHA-256, computed alongside: how far it's got, 0 to 1. */
    hashProgress: number | null;
    /** Finalize without the hash, rather than wait for it. */
    onSkipHash: () => void;
}

const SPEED_WINDOW_MS = 3000;

type Moment = { t: number; snapshot: UploadSnapshot };
type Dir = "up" | "down" | "flat";

// Also a live room's part squares (LiveView).
export const STATE_LETTER: Record<PartState, string> = {
    queued: "Q", uploading: "U", done: "D", retrying: "R", failed: "F"
};

// Bytes a second from the first of these moments to the last: the file's, or a part's, as `bytes` reads them.
function speedOver(moments: Moment[], bytes: (snapshot: UploadSnapshot) => number): number {
    const first = moments[0];
    const last = moments.at(-1);
    if (!first || !last || last.t <= first.t) return 0;
    return Math.max(0, (bytes(last.snapshot) - bytes(first.snapshot)) / ((last.t - first.t) / 1000));
}

export default function UploadProgress({snapshot, hashProgress, onSkipHash}: Props) {
    // The last few seconds' snapshots, the newest last: all the speeds are read from them.
    const recent = useRef<Moment[]>([]);
    const [flashing, setFlashing] = useState<Set<number>>(new Set());
    const [stats, setStats] = useState<{
        overallSpeed: number; eta: number; tick: number;
        parts: Map<number, { speed: number; dir: Dir }>;
    }>({overallSpeed: 0, eta: Infinity, tick: 0, parts: new Map()});

    // A snapshot more, and those too old for the speeds dropped. A part whose state changed flashes.
    useEffect(() => {
        const t = Date.now();
        const before = recent.current.at(-1)?.snapshot;
        recent.current = [...recent.current.filter((m) => m.t >= t - SPEED_WINDOW_MS), {t, snapshot}];

        const changed = snapshot.parts.filter((p, i) => before && before.parts[i]?.state !== p.state);
        for (const {partNumber} of changed) {
            setFlashing((s) => new Set(s).add(partNumber));
            window.setTimeout(() => {
                setFlashing((s) => {
                    const next = new Set(s);
                    next.delete(partNumber);
                    return next;
                });
            }, 600);
        }
    }, [snapshot]);

    // recompute displayed speeds (ticker cadence, readable flashes)
    useEffect(() => {
        const id = window.setInterval(() => {
            const latest = recent.current.at(-1)?.snapshot;
            if (!latest) return;
            // Again, as nothing new may have come since (a stalled upload): its speed falls to nothing.
            const cut = Date.now() - SPEED_WINDOW_MS;
            const moments = recent.current.filter((m) => m.t >= cut);
            const overallSpeed = speedOver(moments, (s) => s.uploadedBytes);
            const speeds = latest.parts.map((_, i) => speedOver(moments, (s) => s.parts[i]?.loaded ?? 0));

            setStats((last) => ({
                overallSpeed,
                eta: overallSpeed > 0 ? (latest.totalBytes - latest.uploadedBytes) / overallSpeed : Infinity,
                tick: last.tick + 1,
                parts: new Map(latest.parts.map(({partNumber}, i) => {
                    const speed = speeds[i] ?? 0;
                    const before = last.parts.get(partNumber)?.speed ?? 0;
                    return [partNumber, {speed, dir: speed > before * 1.03 ? "up" : speed < before * 0.97 ? "down" : "flat"}];
                })),
            }));
        }, 500); // refresh rate
        return () => window.clearInterval(id);
    }, []);

    const pct = snapshot.totalBytes > 0 ? (snapshot.uploadedBytes / snapshot.totalBytes) * 100 : 0;
    // Every byte is up but the hash isn't done: the drop is finalized once it is, or when the sender skips it.
    const hashing = hashProgress != null && hashProgress < 1;
    const waitingForHash = hashing && snapshot.uploadedBytes >= snapshot.totalBytes;
    const hashPct = Math.floor((hashProgress ?? 0) * 100);

    // active parts (with a bar); sorted most-complete first
    const activeParts = snapshot.parts
        .filter((p) => p.state === "uploading" || p.state === "retrying")
        .sort((a, b) => (b.loaded / b.total) - (a.loaded / a.total));

    return (
        <div className="expedite_progress">
            <div className="expedite_progress-head">
                <p className="expedite_progress-title">
                    <Shimmer pause={LONG_WAIT_PAUSE}>{waitingForHash ? "Finishing the SHA-256..." : "Uploading your file..."}</Shimmer>
                </p>
            </div>

            {/* Global progress */}
            <div className="expedite_progress-overall">
                <div className="expedite_progress-bar">
                    <div className="expedite_progress-fill" style={{width: `${pct}%`}} />
                </div>
                <div className="expedite_progress-meta">
                    <span>{pct.toFixed(1)}%</span>
                    <span>{formatBytes(snapshot.uploadedBytes)} / {formatBytes(snapshot.totalBytes)}</span>
                    <span>{formatSpeed(stats.overallSpeed)}</span>
                    <span>ETA {formatEta(stats.eta)}</span>
                    {hashProgress != null && <span>SHA-256 {hashing ? `${hashPct}%` : "done"}</span>}
                </div>
            </div>

            {waitingForHash && (
                <div className="expedite_progress-hash">
                    <p>Uploaded. Its SHA-256 is {hashPct}% done, so the receiver can check their download against it.</p>
                    <Button onClick={onSkipHash}>Skip</Button>
                </div>
            )}

            {/* Grid — stable order, nothing shifts */}
            {snapshot.mode === "multipart" && (
                <>
                    <div className="expedite_progress-grid">
                        {snapshot.parts.map((p) => (
                            <span
                                key={p.partNumber}
                                className={`expedite_grid-cell state-${p.state}${flashing.has(p.partNumber) ? " flash" : ""}`}
                            >
                                {STATE_LETTER[p.state]}
                            </span>
                        ))}
                    </div>
                    <p className="expedite_progress-legend">
                        Q queued · U uploading · D done · R retrying · F failed
                    </p>
                </>
            )}

            {/* Active-part cards */}
            <div className="expedite_progress-cards">
                {activeParts.map((p) => {
                    const st = stats.parts.get(p.partNumber);
                    const dir = st?.dir ?? "flat";
                    const ppct = p.total > 0 ? (p.loaded / p.total) * 100 : 0;
                    return (
                        <div
                            key={p.partNumber}
                            className={`expedite_progress-card${flashing.has(p.partNumber) ? " flash" : ""}`}
                        >
                            <div className="expedite_card-row">
                                <span className="expedite_card-name">Part {p.partNumber}</span>
                                <span className="expedite_card-status">
                                    {p.state === "retrying" ? "retrying..." : "uploading"}
                                </span>
                                <span
                                    key={`${p.partNumber}-${stats.tick}`}
                                    className={`expedite_card-speed tick-${dir}`}
                                >
                                    {dir === "up" && <ArrowUp size={11} className="arrow-up" />}
                                    {dir === "down" && <ArrowDown size={11} className="arrow-down" />}
                                    {formatSpeed(st?.speed ?? 0)}
                                </span>
                            </div>
                            <div className="expedite_card-bar">
                                <div className="expedite_card-fill" style={{width: `${ppct}%`}} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}