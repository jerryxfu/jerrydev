import Shimmer from "@/components/Shimmer/Shimmer.tsx";
import {Experiment} from "./LabFrame.tsx";
import {useLab} from "./lab.ts";
import "./Shimmers.scss";

// The Shimmer as the site has it now, the trail picked here on 1 Dec, and the one before it, to compare. Its sweep
// paced by the Lab's speed, its rest as at 1× (as Motion's waits), so it keeps its place on the wall clock.
export default function Shimmers() {
    const {speed} = useLab();
    const uploading = (className?: string, start?: number) => (
        <Shimmer sweep={1.2 / speed} pause={0.4} start={start} className={className}>
            Uploading your file...
        </Shimmer>
    );

    return (
        <>
            <Experiment text="The Shimmer now: a trail, 9em, with a wider core, speeding up from 0.2 to 1.8 times its average speed.">
                {uploading()}
            </Experiment>
            <Experiment text="The one before 1 Dec: an even band, 6em, from 0.4 to 1.6 times.">
                {uploading("lab_shimmer-before", 0.4)}
            </Experiment>
        </>
    );
}
