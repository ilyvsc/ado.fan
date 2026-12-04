import { gsap, sectionMotion } from "../motion";

function revealFrames(section: HTMLElement): void {
  for (const frame of section.querySelectorAll<HTMLElement>("[data-reveal-frame]")) {
    gsap.fromTo(
      frame,
      { opacity: 0, y: 24 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: frame, start: "top 82%" },
      },
    );
    gsap.to(frame.querySelector("img"), {
      yPercent: -4,
      ease: "none",
      scrollTrigger: {
        trigger: frame,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });
  }
}

sectionMotion(
  "[data-story-intro]",
  (section) => {
    gsap
      .timeline({ scrollTrigger: { trigger: section, start: "top 80%" } })
      .fromTo(
        "[data-intro-heading]",
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 1.2, ease: "power4.inOut" },
        0,
      )
      .from(
        "[data-intro-text]",
        { opacity: 0, y: 20, duration: 0.6, ease: "power3.out" },
        0.3,
      );

    gsap.to("[data-intro-column]", {
      y: -40,
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });

    revealFrames(section);
  },
  "(width >= 64rem)",
);

sectionMotion(
  "[data-story-feed]",
  (section) => {
    gsap.from("[data-story-block]", {
      opacity: 0,
      y: 30,
      stagger: 0.12,
      duration: 0.7,
      ease: "power3.out",
      scrollTrigger: { trigger: section, start: "top 85%" },
    });

    gsap.set("[data-overlay]", { display: "block" });
    gsap
      .timeline({
        scrollTrigger: {
          trigger: section.querySelector("[data-overlay-frame]"),
          start: "top 90%",
          end: "top 40%",
          scrub: true,
        },
      })
      .fromTo(
        "[data-overlay='first']",
        { yPercent: -100 },
        { yPercent: 100, ease: "none" },
        0,
      )
      .to("[data-overlay='second']", { yPercent: -100, ease: "none" }, 0);

    revealFrames(section);
  },
  "(width < 64rem)",
);
