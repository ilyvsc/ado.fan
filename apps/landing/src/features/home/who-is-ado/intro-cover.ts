import { gsap, sectionMotion } from "../motion";

sectionMotion(
  "[data-intro-cover]",
  (cover) => {
    gsap
      .timeline({
        scrollTrigger: {
          trigger: cover,
          start: "top 55%",
          toggleActions: "play none none reverse",
        },
      })
      .fromTo(
        "[data-intro-art]",
        { clipPath: "inset(0 0 0 100%)" },
        { clipPath: "inset(0 0 0 0%)", duration: 1.2, ease: "power4.inOut" },
        0,
      )
      .from(
        "[data-intro-line]",
        {
          yPercent: 115,
          duration: 1.1,
          ease: "expo.out",
          delay: (index: number) => (index % 3) * 0.12,
        },
        0.2,
      )
      .from(
        "[data-intro-copy]",
        { opacity: 0, y: 32, duration: 0.7, ease: "power3.out", stagger: 0.12 },
        0.7,
      );

    gsap.fromTo(
      "[data-intro-art] img",
      { scale: 1.18, yPercent: -6 },
      {
        scale: 1.18,
        yPercent: 6,
        ease: "none",
        scrollTrigger: {
          trigger: cover,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    );
  },
  "(width >= 64rem)",
);
