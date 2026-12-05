interface Reveal {
  rootMargin?: string;
  duration: number;
  stagger?: number;
}

interface Sighting {
  isIntersecting: boolean;
  boundingClientRect: { top: number };
}

export function hasReached(entries: ReadonlyArray<Sighting>): boolean {
  return entries.some(
    (entry) => entry.isIntersecting || entry.boundingClientRect.top < 0,
  );
}

export function revealOnScroll(
  trigger: Element,
  targets: Iterable<HTMLElement>,
  { rootMargin = "0px", duration, stagger = 0 }: Reveal,
): void {
  const elements = [...targets];
  for (const [index, element] of elements.entries()) {
    element.dataset.reveal = "waiting";
    element.style.transitionDuration = `${duration}ms`;
    element.style.transitionDelay = `${index * stagger}ms`;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (!hasReached(entries)) {
        return;
      }
      observer.disconnect();
      for (const element of elements) {
        element.dataset.reveal = "shown";
      }
    },
    { rootMargin },
  );
  observer.observe(trigger);
}
