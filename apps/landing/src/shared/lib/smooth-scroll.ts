import { gsap } from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

if (document.querySelector("#smooth-content")) {
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const smoother = ScrollSmoother.create({ smooth: 1 });
    return () => {
      smoother.kill();
    };
  });
  window.addEventListener("hashchange", showHash);
  window.addEventListener(
    "load",
    () => {
      if (!window.scrollY) {
        showHash();
      }
    },
    { once: true },
  );
}

function showHash(): void {
  const smoother = ScrollSmoother.get();
  const target = document.getElementById(location.hash.slice(1));
  if (!smoother || !target) {
    return;
  }
  smoother.wrapper().scrollTop = 0;
  smoother.scrollTop(smoother.offset(target, "top top"));
}

export function glideTo(top: number): void {
  const smoother = ScrollSmoother.get();
  if (smoother) {
    smoother.scrollTo(top, true);
    return;
  }
  window.scrollTo({ top });
}

export function glideToElement(target: Element, edge: "top" | "bottom" = "top"): void {
  const smoother = ScrollSmoother.get();
  if (smoother) {
    smoother.scrollTo(target, true, `${edge} top`);
    return;
  }
  window.scrollTo({ top: window.scrollY + target.getBoundingClientRect()[edge] });
}

export function jumpTo(top: number): void {
  const smoother = ScrollSmoother.get();
  if (smoother) {
    smoother.scrollTop(top);
    return;
  }
  window.scrollTo(0, top);
}

export function followHash(event: MouseEvent, link: HTMLAnchorElement): void {
  const target = document.getElementById(link.hash.slice(1));
  if (!target || event.ctrlKey || event.metaKey || event.shiftKey) {
    return;
  }
  event.preventDefault();
  glideToElement(target);
}
