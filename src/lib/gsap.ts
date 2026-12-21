"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

/** Everything animated is registered under this, so reduced-motion users get the finished state. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const PINNABLE = `${MOTION_OK} and (min-width: 1024px) and (min-height: 700px)`;

export { gsap, ScrollTrigger, SplitText, useGSAP };
