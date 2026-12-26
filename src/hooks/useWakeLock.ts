import {useEffect} from "react";

// The screen stays on while `on` holds: the Sync pattern (a laptop on a projector would dim it), Expedite's transfers (a
// phone that locks pauses its page). The browser lets go of the lock when the tab is hidden, so it's asked for again on
// the way back. Nothing is said where it isn't supported or is refused (low battery, a setting): the screen may sleep.
export default function useWakeLock(on: boolean) {
    useEffect(() => {
        if (!on || !("wakeLock" in navigator)) return;
        let lock: WakeLockSentinel | null = null;
        let done = false;
        const ask = () => {
            if (document.visibilityState !== "visible") return;
            navigator.wakeLock.request("screen").then((got) => {
                if (done) void got.release();
                else lock = got;
            }).catch(() => undefined);
        };
        ask();
        document.addEventListener("visibilitychange", ask);
        return () => {
            done = true;
            document.removeEventListener("visibilitychange", ask);
            void lock?.release();
        };
    }, [on]);
}
