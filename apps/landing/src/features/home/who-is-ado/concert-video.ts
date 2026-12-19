import { fadeFrom } from "@/shared/lib/scroll";

import { announceLayoutChange, gsap, ScrollTrigger, sectionMotion } from "../motion";

function revealContent(): void {
  gsap
    .timeline({ scrollTrigger: { trigger: "[data-content-logo]", start: "top 78%" } })
    .from(
      "[data-content-logo]",
      { opacity: 0, y: 30, scale: 0.94, duration: 0.9, ease: "power3.out" },
      0,
    )
    .fromTo(
      "[data-content-title]",
      { clipPath: "inset(0 0 100% 0)", y: 60 },
      { clipPath: "inset(0 0 0% 0)", y: 0, duration: 1.2, ease: "power4.out" },
      0.35,
    )
    .from(
      "[data-content-headline]",
      { opacity: 0, y: 28, duration: 0.8, ease: "power3.out" },
      0.75,
    )
    .from(
      "[data-content-paragraph]",
      { opacity: 0, y: 24, stagger: 0.15, duration: 0.7, ease: "power3.out" },
      1.05,
    );
}

function revealFigure(figure: HTMLElement, index: number): void {
  const image = figure.querySelector("img");
  const delay = index * 0.15;
  const once = { trigger: figure, start: "top 85%" };

  gsap.fromTo(
    figure,
    { clipPath: "inset(100% 0 0 0)" },
    {
      clipPath: "inset(0% 0 0 0)",
      duration: 1.2,
      delay,
      ease: "power4.inOut",
      scrollTrigger: { ...once },
    },
  );
  gsap.fromTo(
    image,
    { scale: 1.25 },
    { scale: 1.1, duration: 1.6, delay, ease: "power3.out", scrollTrigger: { ...once } },
  );
  gsap.fromTo(
    image,
    { yPercent: -5 },
    {
      yPercent: 5,
      ease: "none",
      scrollTrigger: {
        trigger: figure,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );
}

sectionMotion(
  "[data-concert-video]",
  (section) => {
    const stage = section.querySelector<HTMLElement>("[data-video-stage]");
    const video = section.querySelector<HTMLVideoElement>("[data-video]");
    const flood = section.querySelector<HTMLElement>("[data-video-flood]");
    const content = section.querySelector<HTMLElement>("[data-video-content]");
    if (!stage || !video || !flood || !content) {
      return;
    }
    const facts = [...section.querySelectorAll<HTMLElement>("[data-video-fact]")];
    const height = window.innerHeight;
    section.dataset.pinned = "";
    gsap.set(stage, { height });
    gsap.set(content, { marginTop: -height });

    const scrub = (progress: number) => {
      if (video.duration) {
        gsap.to(video, {
          currentTime: progress * video.duration,
          duration: 0.5,
          ease: "power3.out",
          overwrite: true,
        });
      }
      gsap.set(video, { scale: 1 + progress * 0.08 });
      gsap.set(flood, { opacity: fadeFrom(progress, 0.5) });
      for (const fact of facts) {
        const entered = gsap.utils.clamp(
          0,
          1,
          (progress - Number(fact.dataset["at"])) / 0.07,
        );
        gsap.set(fact, {
          opacity: entered * (1 - gsap.utils.clamp(0, 1, (progress - 0.35) / 0.08)),
          x: (entered - 1) * 80,
        });
      }
    };
    const pin = ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: "+=180%",
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      refreshPriority: 3,
      onUpdate: (self) => {
        scrub(self.progress);
      },
    });

    const listeners = new AbortController();
    video.addEventListener(
      "loadedmetadata",
      () => {
        scrub(pin.progress);
      },
      { signal: listeners.signal },
    );
    ScrollTrigger.create({
      trigger: stage,
      start: "top 200%",
      once: true,
      onEnter: () => {
        if (!video.src) {
          video.preload = "auto";
          video.src = video.dataset.src ?? "";
        }
      },
    });

    revealContent();
    for (const [index, figure] of section
      .querySelectorAll<HTMLElement>("[data-content-figure]")
      .entries()) {
      revealFigure(figure, index);
    }

    announceLayoutChange();
    return () => {
      listeners.abort();
      gsap.killTweensOf(video);
      delete section.dataset.pinned;
    };
  },
  "(width >= 64rem)",
);
