import { onKeyboardFocus } from "@/shared/lib/dialog";
import { scrollPositionFor } from "@/shared/lib/scroll";
import { glideTo, jumpTo } from "@/shared/lib/smooth-scroll";

import { announceLayoutChange, gsap, sectionMotion } from "../motion";

function arrowStep(key: string): number {
  if (key === "ArrowRight") {
    return 1;
  }
  return key === "ArrowLeft" ? -1 : 0;
}

function frameImages(panel: HTMLElement, trigger: ScrollTrigger.Vars): void {
  for (const frame of panel.querySelectorAll("[data-story-frame]")) {
    gsap.fromTo(
      frame,
      { clipPath: "inset(0 100% 0 0)" },
      { clipPath: "inset(0 0% 0 0)", ease: "none", scrollTrigger: { ...trigger } },
    );
    gsap.fromTo(
      frame.querySelector("img"),
      { scale: 1.35 },
      { scale: 1.05, ease: "none", scrollTrigger: { ...trigger } },
    );
  }
}

function driftLayers(panel: HTMLElement, travel: gsap.core.Tween): void {
  for (const layer of panel.querySelectorAll<HTMLElement>("[data-depth]")) {
    const shift = () => Number(layer.dataset["depth"]) * window.innerWidth;
    gsap.fromTo(
      layer,
      { x: shift },
      {
        x: () => -shift(),
        ease: "none",
        scrollTrigger: {
          trigger: panel,
          containerAnimation: travel,
          start: "left right",
          end: "right left",
          scrub: true,
          invalidateOnRefresh: true,
        },
      },
    );
  }
}

function playDisc(panel: HTMLElement, travel: gsap.core.Tween): void {
  const disc = panel.querySelector("[data-story-disc]");
  if (!disc) {
    return;
  }
  const inPanel = { trigger: panel, containerAnimation: travel, scrub: true };
  gsap.fromTo(
    disc,
    { xPercent: 0 },
    {
      xPercent: 46,
      ease: "none",
      scrollTrigger: { ...inPanel, start: "left 75%", end: "left left" },
    },
  );
  gsap.fromTo(
    disc,
    { rotation: 0 },
    {
      rotation: 540,
      ease: "none",
      scrollTrigger: { ...inPanel, start: "left right", end: "right left" },
    },
  );
}

function fanPrints(panel: HTMLElement, travel: gsap.core.Tween): void {
  for (const print of panel.querySelectorAll<HTMLElement>("[data-story-print]")) {
    gsap.fromTo(
      print,
      { xPercent: 0, yPercent: 0, rotation: 0 },
      {
        xPercent: Number(print.dataset["x"]),
        yPercent: Number(print.dataset["y"]),
        rotation: Number(print.dataset["turn"]),
        ease: "power1.out",
        scrollTrigger: {
          trigger: panel,
          containerAnimation: travel,
          start: "left 70%",
          end: "left left",
          scrub: true,
        },
      },
    );
  }
}

function pinPosters(section: HTMLElement): void | (() => void) {
  const track = section.querySelector<HTMLElement>("[data-story-track]");
  const panels = [...section.querySelectorAll<HTMLElement>("[data-story-panel]")];
  const chapters = [...section.querySelectorAll<HTMLButtonElement>("[data-dock-tab]")];
  if (!track) {
    return;
  }
  section.dataset.pinned = "";
  const clipped = panels.some(
    (panel) =>
      (panel.querySelector<HTMLElement>("[data-story-body]")?.offsetHeight ?? 0) >
      window.innerHeight,
  );
  if (clipped) {
    delete section.dataset.pinned;
    return;
  }
  gsap.set(section, { height: window.innerHeight });

  const last = panels.length - 1;
  const distance = () => track.scrollWidth - section.clientWidth;
  const mark = (progress: number) => {
    const reach = progress * last;
    const active = Math.round(reach);
    chapters.forEach((chapter, index) => {
      chapter.toggleAttribute("data-active", index === active);
      chapter.ariaCurrent = index === active ? "step" : "false";
    });
  };
  mark(0);

  const travel = gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => `+=${distance()}`,
      scrub: true,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      refreshPriority: section.hasAttribute("data-eras") ? 1 : 4,
      onUpdate: (self) => {
        mark(self.progress);
      },
    },
  });

  panels.forEach((panel, index) => {
    const first = index === 0;
    const inPanel = { trigger: panel, containerAnimation: travel };
    driftLayers(panel, travel);
    playDisc(panel, travel);
    fanPrints(panel, travel);
    frameImages(
      panel,
      first
        ? { trigger: section, start: "top 80%", end: "top 15%", scrub: true }
        : { ...inPanel, start: "left 85%", end: "left 25%", scrub: true },
    );
    gsap.from(panel.querySelectorAll("[data-story-reveal]"), {
      opacity: 0,
      y: 48,
      duration: 0.9,
      ease: "expo.out",
      stagger: 0.07,
      scrollTrigger: {
        ...(first
          ? { trigger: section, start: "top 55%" }
          : { ...inPanel, start: "left 60%" }),
        toggleActions: "play none none reverse",
      },
    });
  });

  const goTo = (index: number, move = glideTo) => {
    const trigger = travel.scrollTrigger;
    const panel = panels[index];
    if (!trigger || !panel) {
      return;
    }
    move(
      scrollPositionFor(panel.offsetLeft + panel.offsetWidth / 2, {
        viewWidth: section.clientWidth,
        distance: distance(),
        start: trigger.start,
        end: trigger.end,
      }),
    );
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  chapters.forEach((chapter, index) => {
    chapter.addEventListener(
      "click",
      () => {
        goTo(index);
      },
      { signal },
    );
  });
  panels.forEach((panel, index) => {
    for (const link of panel.querySelectorAll("a")) {
      onKeyboardFocus(
        link,
        () => {
          goTo(index, jumpTo);
        },
        signal,
      );
    }
  });
  document.addEventListener(
    "keydown",
    (event) => {
      const trigger = travel.scrollTrigger;
      const arrow = arrowStep(event.key);
      const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
      if (!arrow || !trigger?.isActive || modified) {
        return;
      }
      if (document.activeElement?.closest("input, textarea, select, dialog[open]")) {
        return;
      }
      event.preventDefault();
      goTo(gsap.utils.clamp(0, last, Math.round(trigger.progress * last) + arrow));
    },
    { signal },
  );

  announceLayoutChange();
  return () => {
    listeners.abort();
    delete section.dataset.pinned;
  };
}

for (const selector of ["[data-story]", "[data-eras]"]) {
  sectionMotion(selector, pinPosters, "(width >= 64rem)");
}
