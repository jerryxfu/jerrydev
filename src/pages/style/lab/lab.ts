import {createContext, useContext} from "react";

// What the Lab's controls set, for an experiment that paces itself (a Shimmer's sweep and pause by the speed). The CSS
// and GSAP animations inside the Lab follow both on their own (LabFrame).
export type LabControls = { speed: number; paused: boolean };

export const LabContext = createContext<LabControls>({speed: 1, paused: false});

export const useLab = () => useContext(LabContext);
