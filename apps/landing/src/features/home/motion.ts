import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Setup = (section: HTMLElement) => void | (() => void);

export function sectionMotion(selector: string, setup: Setup): void {
  const section = document.querySelector<HTMLElement>(selector);
  if (!section) {
    return;
  }
  let media: gsap.MatchMedia | undefined;
  const start = () => {
    media = gsap.matchMedia(section);
    media.add("(prefers-reduced-motion: no-preference)", () => setup(section));
  };
  start();
  window.addEventListener("pagehide", () => {
    media?.revert();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      start();
    }
  });
}

export { gsap };
