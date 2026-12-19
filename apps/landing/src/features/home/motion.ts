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

export function revealSection(selector: string): void {
  sectionMotion(selector, (section) => {
    const reveal = (target: string, from: gsap.TweenVars, to: gsap.TweenVars) => {
      for (const element of section.querySelectorAll(target)) {
        gsap.fromTo(element, from, {
          ...to,
          scrollTrigger: {
            trigger: element.closest(".line-mask") ?? element,
            start: "top 85%",
          },
        });
      }
    };

    reveal(
      "[data-wipe]",
      { yPercent: 100 },
      { yPercent: 0, duration: 1.2, ease: "power4.out" },
    );
    reveal(
      "[data-rise]",
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" },
    );
    reveal(
      "[data-unveil]",
      { clipPath: "inset(100% 0 0 0)" },
      { clipPath: "inset(0% 0 0 0)", duration: 1.1, ease: "power4.inOut" },
    );
  });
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
