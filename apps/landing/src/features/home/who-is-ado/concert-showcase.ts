import { animatedDialog, onKeyboardFocus, opensElsewhere } from "@/shared/lib/dialog";

import { announceLayoutChange, gsap, sectionMotion } from "../motion";

sectionMotion(
  "[data-concert-feed]",
  (section) => {
    for (const card of section.querySelectorAll<HTMLElement>("[data-concert-card]")) {
      gsap
        .timeline({ scrollTrigger: { trigger: card, start: "top 80%" } })
        .fromTo(
          card.querySelector("[data-concert-image]"),
          { clipPath: "inset(0 0 100% 0)" },
          { clipPath: "inset(0 0 0% 0)", duration: 1.1, ease: "power4.inOut" },
          0,
        )
        .from(
          card.querySelector("[data-concert-overlay]"),
          { opacity: 0, y: 30, duration: 0.7, ease: "power3.out" },
          0.5,
        )
        .from(
          card.querySelector("[data-concert-content]"),
          { opacity: 0, y: 24, duration: 0.7, ease: "power3.out" },
          0.65,
        );
    }
  },
  "(width < 64rem)",
);

function revealCard(card: HTMLElement, portraitOnRight: boolean): void {
  gsap
    .timeline({ scrollTrigger: { trigger: card, start: "top 60%" } })
    .fromTo(
      card.querySelector("[data-stack-title]"),
      { clipPath: "inset(0 0 100% 0)", y: 40 },
      { clipPath: "inset(0 0 0% 0)", y: 0, duration: 1, ease: "power4.out" },
      0.15,
    )
    .from(
      card.querySelector("[data-stack-headline]"),
      { opacity: 0, y: 20, duration: 0.6, ease: "power3.out" },
      0.45,
    )
    .from(
      card.querySelectorAll("[data-stack-paragraph]"),
      { opacity: 0, y: 20, stagger: 0.1, duration: 0.6, ease: "power3.out" },
      0.55,
    )
    .from(
      card.querySelectorAll("[data-stack-thumb]"),
      { opacity: 0, y: 24, stagger: 0.08, duration: 0.6, ease: "power3.out" },
      0.7,
    )
    .fromTo(
      card.querySelector("[data-stack-portrait]"),
      { clipPath: portraitOnRight ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" },
      { clipPath: "inset(0 0% 0 0%)", duration: 1.2, ease: "power4.inOut" },
      0,
    );

  gsap.fromTo(
    card.querySelector("[data-stack-portrait] img"),
    { scale: 1.15, yPercent: -4 },
    {
      scale: 1.15,
      yPercent: 4,
      ease: "none",
      scrollTrigger: {
        trigger: card,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );
}

function sinkCard(card: HTMLElement): void {
  gsap
    .timeline({
      scrollTrigger: {
        trigger: card,
        start: "bottom bottom",
        end: "bottom top",
        scrub: true,
      },
    })
    .to(card.querySelector("[data-stack-inner]"), { scale: 0.94, ease: "none" }, 0)
    .to(card.querySelector("[data-stack-veil]"), { opacity: 0.55, ease: "none" }, 0);
}

sectionMotion(
  "[data-concert-stack]",
  (stack) => {
    const cards = [...stack.querySelectorAll<HTMLElement>("[data-stack-card]")];
    const height = window.innerHeight;
    stack.dataset.pinned = "";
    gsap.set("[data-stack-inner]", { minHeight: height });
    for (const card of cards) {
      gsap.set(card, { top: height - card.offsetHeight });
    }

    const listeners = new AbortController();
    cards.forEach((card, index) => {
      revealCard(card, index % 2 === 0);
      sinkCard(card);
      const showCard = () => {
        const through = cards
          .slice(0, index + 1)
          .reduce((total, item) => total + item.offsetHeight, 0);
        window.scrollTo(
          0,
          window.scrollY + stack.getBoundingClientRect().top + through - height,
        );
      };
      for (const link of card.querySelectorAll("a")) {
        onKeyboardFocus(link, showCard, listeners.signal);
      }
    });

    announceLayoutChange();
    return () => {
      listeners.abort();
      delete stack.dataset.pinned;
    };
  },
  "(width >= 64rem)",
);

const dialog = document.querySelector<HTMLDialogElement>("[data-lightbox]");
const frame = dialog?.querySelector<HTMLElement>("[data-lightbox-frame]");
const closeButton = dialog?.querySelector<HTMLElement>("[data-lightbox-close]");

if (dialog && frame && closeButton) {
  const lightbox = animatedDialog(dialog, {
    enter: () =>
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(dialog, { opacity: 0, duration: 0.4 })
        .from(frame, { opacity: 0, scale: 0.96, y: 10, duration: 0.45 }, 0.05)
        .from(closeButton, { opacity: 0, y: -6, duration: 0.3 }, 0.2),
    leave: () =>
      gsap
        .timeline({ defaults: { ease: "power3.in" } })
        .to(frame, { opacity: 0, scale: 0.96, y: 10, duration: 0.28 })
        .to(dialog, { opacity: 0, duration: 0.22 }, 0.06),
  });
  let shown: HTMLImageElement | undefined;
  dialog.addEventListener("click", lightbox.close);

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "[data-lightbox-open]",
  )) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (opensElsewhere(event)) {
        return;
      }
      event.preventDefault();
      const alt = link.querySelector("img")?.alt ?? "";
      shown?.remove();
      shown = new Image();
      shown.src = link.href;
      shown.alt = alt;
      shown.className = "absolute inset-0 size-full object-contain p-4 md:p-10";
      frame.append(shown);
      dialog.setAttribute("aria-label", alt);
      lightbox.open();
    });
  }
}
