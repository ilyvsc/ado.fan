import { animatedDialog, onKeyboardFocus, opensElsewhere } from "@/shared/lib/dialog";
import { scrollPositionFor, yearCounter } from "@/shared/lib/scroll";
import { videoEmbed } from "@/shared/lib/video";

import { announceLayoutChange, gsap, sectionMotion } from "../home/motion";

const WIDE = "(width >= 48rem)";
const NARROW = "(width < 48rem)";
const CONTROLS_HIDE_MS = 3000;

const panelOf = (toggle: HTMLButtonElement) =>
  document.querySelector<HTMLElement>(`#${toggle.getAttribute("aria-controls")}`);
const outlineLength = (_: number, path: SVGPathElement) => path.getTotalLength();

function initYearPanels(): void {
  const toggles = [
    ...document.querySelectorAll<HTMLButtonElement>("[data-year-numeral]"),
  ];
  const wide = matchMedia(WIDE);
  const open = new Set(toggles.slice(0, 1));
  const sync = () => {
    for (const toggle of toggles) {
      const expanded = wide.matches || open.has(toggle);
      const panel = panelOf(toggle);
      toggle.disabled = wide.matches;
      toggle.setAttribute("aria-expanded", String(expanded));
      if (panel) {
        panel.hidden = !expanded;
      }
    }
    announceLayoutChange();
  };

  for (const toggle of toggles) {
    toggle.addEventListener("click", () => {
      const opening = !open.delete(toggle);
      if (opening) {
        open.add(toggle);
      }
      sync();
      if (opening && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
        gsap.fromTo(
          panelOf(toggle),
          { clipPath: "inset(0 0 100% 0)" },
          {
            clipPath: "inset(0 0 0% 0)",
            duration: 0.3,
            ease: "power2.out",
            clearProps: "clipPath",
          },
        );
      }
    });
  }
  wide.addEventListener("change", sync);
  sync();
}

function initPlayer(): void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-player]");
  const find = (name: string) =>
    dialog?.querySelector<HTMLElement>(`[data-player-${name}]`);
  const backdrop = find("backdrop");
  const body = find("body");
  const panel = find("panel");
  const heading = find("title");
  const japanese = find("japanese");
  const missing = find("missing");
  const closeButton = find("close");
  const source = dialog
    ?.querySelector<HTMLTemplateElement>("[data-player-template]")
    ?.content.querySelector("iframe");
  if (
    !dialog ||
    !backdrop ||
    !body ||
    !panel ||
    !heading ||
    !japanese ||
    !missing ||
    !closeButton ||
    !source
  ) {
    return;
  }

  const player = animatedDialog(dialog, {
    enter: () =>
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .from(backdrop, { opacity: 0, duration: 0.5 }, 0)
        .fromTo(
          panel,
          { clipPath: "inset(100% 0 0 0)", y: 60 },
          { clipPath: "inset(0% 0 0 0)", y: 0, duration: 0.9 },
          0.15,
        )
        .from("[data-player-line]", { yPercent: 120, stagger: 0.1, duration: 0.8 }, 0.25),
    leave: () =>
      gsap
        .timeline({ defaults: { ease: "power3.in" } })
        .to(panel, { clipPath: "inset(100% 0 0 0)", y: 40, duration: 0.45 }, 0)
        .to(backdrop, { opacity: 0, duration: 0.4 }, 0.1),
  });

  let frame: HTMLIFrameElement | undefined;
  let idle: ReturnType<typeof setTimeout> | undefined;
  const showControls = () => {
    delete closeButton.dataset.idle;
    clearTimeout(idle);
    idle = setTimeout(() => {
      closeButton.dataset.idle = "";
    }, CONTROLS_HIDE_MS);
  };

  dialog.addEventListener("mousemove", showControls);
  dialog.addEventListener("click", player.close);
  body.addEventListener("click", (event) => {
    event.stopPropagation();
  });
  closeButton.addEventListener("click", player.close);
  dialog.addEventListener("close", () => {
    clearTimeout(idle);
    frame?.remove();
    frame = undefined;
  });

  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-play]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (opensElsewhere(event)) {
        return;
      }
      event.preventDefault();
      const { youtube, nico, color } = link.dataset;
      const name = link.querySelector("[data-card-title]")?.textContent?.trim() ?? "";
      const named = (text = "") => text.replace("{name}", name);
      heading.textContent = name;
      japanese.textContent =
        link.querySelector("[data-card-japanese]")?.textContent?.trim() ?? "";
      dialog.setAttribute("aria-label", named(dialog.dataset.label));
      dialog.style.setProperty("--theme-color", color ?? null);
      const id = youtube || nico;
      const video = id ? videoEmbed(youtube ? "youtube" : "nico", id) : undefined;
      missing.hidden = Boolean(video);
      frame?.remove();
      frame = undefined;
      if (video) {
        frame = document.importNode(source);
        frame.title = named(dialog.dataset.videoTitle);
        frame.allow = video.allow;
        frame.src = video.src;
        panel.append(frame);
      }
      player.open();
      showControls();
    });
  }
}

function initTimeline(section: HTMLElement): void | (() => void) {
  const view = section.querySelector<HTMLElement>("[data-timeline-view]");
  const track = section.querySelector<HTMLElement>("[data-timeline-track]");
  const fill = section.querySelector<HTMLElement>("[data-timeline-fill]");
  const knob = section.querySelector<HTMLElement>("[data-timeline-knob]");
  const yearLabel = section.querySelector<HTMLElement>("[data-timeline-year]");
  const counter = section.querySelector<HTMLElement>("[data-timeline-counter]");
  const skip = section.querySelector<HTMLButtonElement>("[data-timeline-skip]");
  if (!view || !track || !yearLabel || !counter || !skip) {
    return;
  }
  const years = [...section.querySelectorAll<HTMLElement>("[data-year-section]")];

  const showYear = (index: number) => {
    const current = years[index];
    if (!current) {
      return;
    }
    yearLabel.textContent = current.dataset.yearSection ?? "";
    counter.textContent = yearCounter(index, years.length);
    for (const year of years) {
      year.toggleAttribute("data-inactive", year !== current);
    }
  };
  const spy = () => {
    const centre = view.getBoundingClientRect().width / 2;
    showYear(
      years.findIndex((year) => {
        const box = year.getBoundingClientRect();
        return box.left <= centre && box.right >= centre;
      }),
    );
  };

  section.dataset.pinned = "";
  const distance = () => {
    const last = years.at(-1);
    return last
      ? last.offsetLeft + last.offsetWidth / 2 - view.clientWidth / 2
      : track.offsetWidth - view.clientWidth;
  };
  gsap.set([track, ...years, ...section.querySelectorAll("[data-song-card]")], {
    willChange: "transform, opacity",
  });
  showYear(0);

  const travel = gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    scrollTrigger: {
      trigger: section,
      pin: true,
      start: () =>
        section.offsetHeight > window.innerHeight ? "bottom bottom" : "top top",
      end: () => `+=${distance()}`,
      scrub: true,
      invalidateOnRefresh: true,
      refreshPriority: 1,
      onUpdate: (self) => {
        spy();
        gsap.set(fill, { scaleX: self.progress });
        gsap.set(knob, { xPercent: self.progress * 100 });
        skip.disabled = self.progress >= 0.95;
      },
    },
  });

  for (const year of years) {
    const numeral = year.querySelector("[data-year-numeral]");
    const cards = year.querySelectorAll("[data-song-card]");
    gsap
      .timeline({
        scrollTrigger: {
          trigger: year,
          containerAnimation: travel,
          start: "left right",
          end: "right left",
          scrub: true,
        },
      })
      .fromTo(
        year,
        { opacity: 0, scale: 0.92, xPercent: 8 },
        { opacity: 1, scale: 1, xPercent: 0, ease: "power3.out", duration: 1.2 },
        0,
      )
      .fromTo(
        numeral,
        { opacity: 0, yPercent: 18, scale: 0.9 },
        { opacity: 1, yPercent: 0, scale: 1, ease: "power3.out", duration: 1 },
        0.1,
      )
      .fromTo(
        cards,
        { opacity: 0, y: 36, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, stagger: 0.08, ease: "power3.out", duration: 1 },
        0.2,
      )
      .to(
        cards,
        {
          opacity: 0,
          y: -28,
          scale: 0.97,
          stagger: 0.05,
          ease: "power2.in",
          duration: 0.9,
        },
        2.4,
      )
      .to(numeral, { opacity: 0, yPercent: -18, scale: 0.9, ease: "power2.in" }, 2.5)
      .to(
        year,
        { opacity: 0, scale: 0.92, xPercent: -8, ease: "power2.in", duration: 1.2 },
        2.6,
      );
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  skip.addEventListener(
    "click",
    () => {
      const end = travel.scrollTrigger?.end;
      if (end === undefined) {
        return;
      }
      window.scrollTo({ top: end, behavior: "smooth" });
    },
    { signal },
  );
  for (const link of section.querySelectorAll<HTMLElement>("[data-play]")) {
    onKeyboardFocus(
      link,
      () => {
        const trigger = travel.scrollTrigger;
        const card = link.parentElement;
        const year = link.closest<HTMLElement>("[data-year-section]");
        if (!trigger || !card || !year) {
          return;
        }
        window.scrollTo(
          0,
          scrollPositionFor(year.offsetLeft + card.offsetLeft + card.offsetWidth / 2, {
            viewWidth: view.clientWidth,
            distance: distance(),
            start: trigger.start,
            end: trigger.end,
          }),
        );
      },
      signal,
    );
  }

  announceLayoutChange();
  return () => {
    listeners.abort();
    delete section.dataset.pinned;
    for (const year of years) {
      delete year.dataset.inactive;
    }
    skip.disabled = false;
  };
}

function revealYears(section: HTMLElement): void {
  for (const year of section.querySelectorAll<HTMLElement>("[data-year-section]")) {
    gsap.from(year.querySelector("[data-year-numeral]"), {
      opacity: 0,
      x: -24,
      duration: 0.6,
      ease: "power2.out",
      scrollTrigger: { trigger: year, start: "top 85%" },
    });
    gsap.from(year.querySelectorAll("[data-song-card]"), {
      opacity: 0,
      y: 24,
      stagger: 0.08,
      duration: 0.6,
      ease: "power2.out",
      scrollTrigger: { trigger: year, start: "top 80%" },
    });
  }
}

function revealHeader(header: HTMLElement): void {
  gsap
    .timeline({
      scrollTrigger: { trigger: header, start: "top 80%", once: true },
      defaults: { ease: "power3.out" },
    })
    .fromTo(
      "[data-header-title]",
      { clipPath: "inset(0 0 100% 0)", y: 60 },
      { clipPath: "inset(0 0 0% 0)", y: 0, duration: 1.1, ease: "power4.out" },
    )
    .from(
      "[data-header-fade]",
      { opacity: 0, y: 28, duration: 0.8, stagger: 0.12 },
      "-=0.5",
    );
}

function traceCrown(crown: HTMLElement): void {
  const drawing = [...document.querySelectorAll("#roses-crown > path")];
  crown.querySelector("svg")?.replaceChildren(...drawing.map((path) => path.cloneNode()));
  const paths = [...crown.querySelectorAll("path")];
  gsap.set(paths, {
    fillOpacity: 0,
    stroke: "currentColor",
    strokeWidth: 4,
    strokeOpacity: 1,
    strokeDasharray: outlineLength,
    strokeDashoffset: outlineLength,
  });
  gsap
    .timeline({ scrollTrigger: { trigger: crown, start: "top 85%" } })
    .to(paths, { strokeDashoffset: 0, duration: 2, stagger: 0.12, ease: "power2.inOut" })
    .to(
      paths,
      { fillOpacity: 1, strokeOpacity: 0, duration: 0.8, ease: "power2.out" },
      "-=0.6",
    );
}

initYearPanels();
initPlayer();
sectionMotion("[data-timeline-header]", revealHeader);
sectionMotion("[data-timeline-crown]", traceCrown, NARROW);
sectionMotion("[data-timeline]", initTimeline, WIDE);
sectionMotion("[data-timeline]", revealYears, NARROW);
