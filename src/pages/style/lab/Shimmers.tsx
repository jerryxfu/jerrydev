import Shimmer, {PAUSE, SWEEP} from "@/components/Shimmer/Shimmer.tsx";
import {Experiment} from "./LabFrame.tsx";
import {useLab} from "./lab.ts";
import "./Shimmers.scss";

// The Shimmer as the site has it now, picked here on 17 Dec ("Firm"), a version that keeps the text's own colour (to
// try), and the trail before it, to compare. Each sweep paced by the Lab's speed, its rest as at 1× (as Motion's waits),
// so it keeps its place on the wall clock.
export default function Shimmers() {
    const {speed} = useLab();

    return (
        <>
            <Experiment text="Now: the text rests at 80% and a light 5em band with a flat middle crosses it in 1.5 s, speeding up from 0.2 to 1.8 times its average speed.">
                <Shimmer sweep={SWEEP / speed} pause={PAUSE}>Uploading your file...</Shimmer>
            </Experiment>
            <Experiment text="Full colour: the text keeps its own colour, and the band fades it toward the page: light on a light theme, dark on a dark one.">
                <Shimmer sweep={SWEEP / speed} pause={PAUSE} className="lab_shimmer-full">Uploading your file...</Shimmer>
            </Experiment>
            <Experiment text="Before 17 Dec: the text at its full colour, and a 9em trail that fades it most of the way to white, in 1.2 s.">
                <Shimmer sweep={1.2 / speed} pause={PAUSE} className="lab_shimmer-before">Uploading your file...</Shimmer>
            </Experiment>
        </>
    );
}
