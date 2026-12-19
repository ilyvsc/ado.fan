import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";

import { PAGE_SIZE } from "./sort";

const STAGGER_MS = 30;

export const entrance = "transition duration-500 ease-out starting:opacity-0";

export function stagger(index: number, step = STAGGER_MS) {
  return { transitionDelay: `${(index % PAGE_SIZE) * step}ms` };
}

export function scrollWindow(top: number): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gsap.registerPlugin(ScrollToPlugin);
  gsap.to(window, {
    scrollTo: { y: top, autoKill: true },
    duration: reduced ? 0 : 0.6,
    ease: "power2.out",
  });
}
