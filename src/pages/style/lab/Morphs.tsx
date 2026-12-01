import {useState} from "react";
import Morph, {MORPH, type MorphTiming} from "@/components/Morph/Morph.tsx";
import {Experiment} from "./LabFrame.tsx";
import {useLab} from "./lab.ts";
import "./Morphs.scss";

// Morph (components/Morph) as the site has it now, moving at once (picked here on 1 Dec), and the one before, kept to
// compare: its old letters eased in, barely moving at first, and the new ones waited 0.3 s, so the theme toggle's name
// changed a beat after the click. A click on either changes both, to the next theme's name, as the toggle does. Their
// times are divided by the Lab's speed.

const NAMES = ["Light", "Night", "Blush", "Burgundy", "Glacier", "Latte"];

const TIMINGS: { text: string; timing: Partial<MorphTiming> }[] = [
    {
        text: "Morph now: the old letters leave on the click, easing out, the new ones 0.15 s after, a light blur. Click either.",
        timing: {},
    },
    {
        text: "The one before 1 Dec: the old letters eased in, the new ones waited 0.3 s, and both blurred twice as much.",
        timing: {out: 0.34, gap: 0.3, in: 0.6, blur: 4, outEase: "power2.in"},
    },
];

// A timing's seconds at the Lab's speed.
const paced = (timing: Partial<MorphTiming>, speed: number): Partial<MorphTiming> => {
    const t = {...MORPH, ...timing};
    return {...timing, out: t.out / speed, outStagger: t.outStagger / speed, gap: t.gap / speed, in: t.in / speed,
        inStagger: t.inStagger / speed};
};

export default function Morphs() {
    const {speed} = useLab();
    const [at, setAt] = useState(0);
    const name = NAMES[at % NAMES.length] ?? "";

    return (
        <>
            {TIMINGS.map(({text, timing}) => (
                <Experiment key={text} text={text}>
                    <button type="button" className="lab_morph" onClick={() => setAt((was) => was + 1)}>
                        <Morph text={name} timing={paced(timing, speed)} />
                    </button>
                </Experiment>
            ))}
        </>
    );
}
