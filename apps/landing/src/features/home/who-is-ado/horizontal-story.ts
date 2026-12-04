import { announceLayoutChange, gsap, sectionMotion } from "../motion";

const reveals = [
  { part: "[data-story-image]", from: { opacity: 0, x: 60, scale: 0.94 }, at: 0.05 },
  { part: "[data-story-copy]", from: { opacity: 0, y: 50 }, at: 0.12 },
  { part: "[data-story-thumb]", from: { opacity: 0, y: 30 }, at: 0.18 },
];

sectionMotion(
  "[data-story]",
  (section) => {
    const track = section.querySelector<HTMLElement>("[data-story-track]");
    const bar = section.querySelector<HTMLElement>("[data-story-bar]");
    const panels = [...section.querySelectorAll<HTMLElement>("[data-story-panel]")];
    const clipped = panels.some(
      (panel) => (panel.firstElementChild?.clientHeight ?? 0) > window.innerHeight,
    );
    if (!track || clipped) {
      return;
    }
    section.dataset.pinned = "";
    gsap.set(section, { height: window.innerHeight });

    const distance = () => track.scrollWidth - section.clientWidth;
    const travel = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${distance()}`,
        scrub: 0.9,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        refreshPriority: 3,
        onUpdate: (self) => {
          gsap.set(bar, { scaleX: self.progress });
        },
      },
    });

    for (const panel of panels) {
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: panel,
          containerAnimation: travel,
          start: "left 85%",
          end: "left 30%",
          scrub: true,
        },
      });
      for (const { part, from, at } of reveals) {
        const element = panel.querySelector(part);
        if (element) {
          timeline.from(element, { ...from, ease: "none" }, at);
        }
      }
    }

    announceLayoutChange();
    return () => {
      delete section.dataset.pinned;
    };
  },
  "(width >= 64rem)",
);
