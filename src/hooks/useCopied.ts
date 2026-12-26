import {useRef, useState} from "react";
import {copyText} from "@/utils.ts";

/** How long a button says it worked. */
const SHOWN_MS = 1500;

/** The key of what just worked (a button's), for a moment; null the rest of the time. A new one gets its full moment. */
export function useFlash(): [string | null, (key: string) => void] {
    const [shown, setShown] = useState<string | null>(null);
    const timer = useRef(0);
    const flash = (key: string) => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setShown(null), SHOWN_MS);
        setShown(key);
    };
    return [shown, flash];
}

/** Copies a text, and says which one for a moment, by its key, once it's really copied. */
export default function useCopied(): [string | null, (key: string, text: string) => void] {
    const [copied, flash] = useFlash();
    const copy = (key: string, text: string) => {
        void copyText(text).then((done) => {
            if (done) flash(key);
        });
    };
    return [copied, copy];
}
