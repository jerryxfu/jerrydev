import {apiBaseUrl} from "../../../main.tsx";
import type {LiveItem, LiveMember, LiveRoom, UploadSnapshot} from "../types.ts";
import {fetchComplete, putToR2, type UploadPlan} from "../uploadEngine.ts";

// A live room's calls to the API (routes/expedite/live.ts there). Plain functions, as the transfer engines are; the
// room's state is useLiveRoom's, your seats are in seats.ts.

/** A call to the room. One that isn't a success throws the API's message. */
async function call<T>(
    path: string,
    {method = "GET", token, body, signal, keepalive}: {
        method?: string; token?: string; body?: unknown; signal?: AbortSignal; keepalive?: boolean
    } = {}
): Promise<T> {
    const res = await fetch(`${apiBaseUrl}/expedite/live${path}`, {
        method,
        headers: {
            ...(body !== undefined ? {"Content-Type": "application/json"} : {}),
            ...(token ? {"X-Live-Token": token} : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
        keepalive,
    });
    return answer<T>(res);
}

async function answer<T>(res: Response): Promise<T> {
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error?.message || `The room didn't answer (${res.status})`);
    return json?.data as T;
}

export const createRoom = () => call<LiveRoom>("", {method: "POST"});

/** A seat in the room: yours again with its token, else a new one. */
export const joinRoom = (code: string, token: string | null) =>
    call<LiveRoom>(`/${code}/join`, {method: "POST", body: token ? {token} : {}});

/** Your page is still open: you show as here (the API counts you away 90 s after the last one). */
export const checkIn = (code: string, token: string) => call<void>(`/${code}/here`, {method: "POST", token});

export const rename = (code: string, token: string, id: string, name: string) =>
    call<{ name: string }>(`/${code}/members/${id}`, {method: "PATCH", token, body: {name}});

/** Leave (your own id), or remove someone (the room's creator). */
export const removeMember = (code: string, token: string, id: string) =>
    call<void>(`/${code}/members/${id}`, {method: "DELETE", token});

export const endRoom = (code: string, token: string) => call<void>(`/${code}`, {method: "DELETE", token});

export const sendText = (code: string, token: string, text: string, language: string | null) =>
    call<{ id: string }>(`/${code}/items`, {method: "POST", token, body: {kind: "text", text, ...(language ? {language} : {})}});

/** Deletes one of your items. `keepalive` for a page that's closing: the upload it stops must still be told. */
export const deleteItem = (code: string, token: string, id: string, keepalive = false) =>
    call<void>(`/${code}/items/${id}`, {method: "DELETE", token, keepalive});

/**
 * Sends a file to your box: the API makes its item (the others see it coming), the bytes go to R2 by its links, then the
 * API is told it's whole. `onStart` gets the item's id, for its progress. A file given up (cancelled, failed) is deleted.
 */
export async function sendFile(
    code: string, token: string, file: File,
    onStart: (id: string) => void, onProgress: (s: UploadSnapshot) => void, signal: AbortSignal
): Promise<void> {
    const plan = await call<UploadPlan & { id: string }>(`/${code}/items`, {
        method: "POST", token, signal,
        body: {kind: "file", fileName: file.name, fileSize: file.size, mimeType: file.type || "application/octet-stream"},
    });
    onStart(plan.id);
    try {
        const parts = await putToR2(file, plan, onProgress, signal);
        const res = await fetchComplete(`${apiBaseUrl}/expedite/live/${code}/items/${plan.id}/complete`, {
            method: "POST",
            headers: {"Content-Type": "application/json", "X-Live-Token": token},
            body: JSON.stringify({parts}),
            signal,
        });
        await answer(res);
    } catch (err) {
        void deleteItem(code, token, plan.id, true).catch(() => undefined);
        throw err;
    }
}

export interface StreamHandlers {
    members: (data: { ownerId: string; members: LiveMember[] }) => void;
    items: (items: LiveItem[]) => void;
    /** The room ended (its creator, or its hour), or you were removed from it. */
    closed: (why: "ended" | "removed") => void;
    /** The stream was refused or can't be reopened. */
    lost: () => void;
}

/**
 * The room's stream (EventSource reconnects on its own when the connection drops). Returns how to close it. After
 * `ended` or `removed` it's closed here, or EventSource would reopen it.
 */
export function openStream(code: string, token: string, on: StreamHandlers): () => void {
    const source = new EventSource(`${apiBaseUrl}/expedite/live/${code}/events?token=${encodeURIComponent(token)}`);
    source.addEventListener("members", (e) => on.members(JSON.parse(e.data)));
    source.addEventListener("items", (e) => on.items(JSON.parse(e.data)));
    for (const why of ["ended", "removed"] as const) {
        source.addEventListener(why, () => {
            source.close();
            on.closed(why);
        });
    }
    source.onerror = () => {
        if (source.readyState === EventSource.CLOSED) on.lost();
    };
    return () => source.close();
}
