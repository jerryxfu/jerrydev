import LabFrame from "./LabFrame.tsx";
import Shimmers from "./Shimmers.tsx";
import Morphs from "./Morphs.tsx";
import Rolls from "./Rolls.tsx";

// The Lab's experiments. To try something: write it as a component in this folder, with its styles in a .scss beside
// it, then drop it in below. Take it out when it's settled. For example:
//
//     // lab/Buttons.tsx
//     import {Experiment} from "./LabFrame.tsx";
//     import {useLab} from "./lab.ts";        // the speed and the pause, for one that paces itself
//     import "./Buttons.scss";
//
//     export default function Buttons() {
//         return (
//             <>
//                 <Experiment text="Rounder: the radius a step up.">
//                     <button className="lab_round">Send</button>
//                 </Experiment>
//                 <Experiment text="Flat: no border, a ground instead.">
//                     <button className="lab_flat">Send</button>
//                 </Experiment>
//             </>
//         );
//     }
//
// then <Buttons /> inside <LabFrame> here.
export default function Lab() {
    return (
        <LabFrame>
            <Shimmers />
            <Morphs />
            <Rolls />
        </LabFrame>
    );
}
