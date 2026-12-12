import { PAGE_SIZE } from "./sort";

const STAGGER_MS = 30;

export const entrance = "transition duration-500 ease-out starting:opacity-0";

export function stagger(index: number, step = STAGGER_MS) {
  return { transitionDelay: `${(index % PAGE_SIZE) * step}ms` };
}

export function scrollWindow(top: number): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
}
