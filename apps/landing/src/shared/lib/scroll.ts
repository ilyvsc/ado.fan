import { gsap } from "gsap";

const clampUnit = gsap.utils.clamp(0, 1);

interface PinnedRange {
  viewWidth: number;
  distance: number;
  start: number;
  end: number;
}

export function fadeFrom(progress: number, threshold: number): number {
  return clampUnit((progress - threshold) / (1 - threshold));
}

export function scrollPositionFor(
  centre: number,
  { viewWidth, distance, start, end }: PinnedRange,
): number {
  if (distance <= 0) {
    return start;
  }
  return start + clampUnit((centre - viewWidth / 2) / distance) * (end - start);
}
