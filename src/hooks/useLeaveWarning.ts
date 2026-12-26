import {useEffect} from "react";

// While `on` holds, the browser asks before the page goes (the tab closed or reloaded, another site), in its own words:
// a page can't write them. Only while there's something to lose: some browsers don't keep a page that listens for this in
// their Back cache. iOS never asks.
export default function useLeaveWarning(on: boolean) {
    useEffect(() => {
        if (!on) return;
        const ask = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", ask);
        return () => window.removeEventListener("beforeunload", ask);
    }, [on]);
}
