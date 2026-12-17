import {useState} from "react";
import Roll from "@/components/Roll/Roll.tsx";
import {Experiment} from "./LabFrame.tsx";
import "./Rolls.scss";

// Roll (components/Roll) as the site has it now, calmer since 17 Dec (picked here; Jerry: "extremely snappy, a bit too
// snappy"), and the one before, kept to compare. A click on either changes both, to the next count: up, up, then down.
// Their CSS follows the Lab's speed.

const COUNTS = ["9 files", "12 files", "128 files", "64 files"];

const ROLLS = [
    {text: "Now: the digits roll in 0.45 s, the travel spread out, so the roll shows; the words fade in 0.35 s. Click to see.", className: undefined},
    {text: "Before 17 Dec: the digits rolled in 0.22 s, most of the way in the first 50 ms; the words faded in 0.25 s. Click to see.", className: "lab_roll-before"},
];

export default function Rolls() {
    const [at, setAt] = useState(0);
    const text = COUNTS[at % COUNTS.length] ?? "";

    return (
        <>
            {ROLLS.map(({text: line, className}) => (
                <Experiment key={line} text={line}>
                    <button type="button" className="lab_roll" onClick={() => setAt((was) => was + 1)}>
                        <Roll text={text} className={className} />
                    </button>
                </Experiment>
            ))}
        </>
    );
}
