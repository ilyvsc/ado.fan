import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { LAYOUT_CHANGE_EVENT } from "@/shared/lib/events";
import { jumpTo } from "@/shared/lib/smooth-scroll";

gsap.registerPlugin(ScrollTrigger);

const MOTION = "(prefers-reduced-motion: no-preference)";

type Setup = (section: HTMLElement) => void | (() => void);

interface Section {
  start: () => void;
  stop: () => void;
}

const sections: Array<Section> = [];
let leftAt = 0;
let announcing = false;

window.addEventListener(LAYOUT_CHANGE_EVENT, () => {
  ScrollTrigger.refresh();
});

export function announceLayoutChange(): void {
  if (announcing) {
    return;
  }
  announcing = true;
  requestAnimationFrame(() => {
    announcing = false;
    window.dispatchEvent(new Event(LAYOUT_CHANGE_EVENT));
  });
}

export function sectionMotion(selector: string, setup: Setup, query?: string): void {
  const section = document.querySelector<HTMLElement>(selector);
  if (!section) {
    return;
  }
  const condition = query ? `${MOTION} and ${query}` : MOTION;
  let media: gsap.MatchMedia | undefined;
  const start = () => {
    media = gsap.matchMedia(section);
    media.add(condition, () => setup(section));
  };
  start();
  sections.push({ start, stop: () => media?.revert() });
}

window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    return;
  }
  leftAt = window.scrollY;
  for (const section of sections) {
    section.stop();
  }
});
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) {
    return;
  }
  for (const section of sections) {
    section.start();
  }
  ScrollTrigger.refresh();
  jumpTo(leftAt);
});

export { gsap, ScrollTrigger };
