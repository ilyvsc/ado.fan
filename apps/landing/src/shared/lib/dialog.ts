interface Transitions {
  enter: () => gsap.core.Timeline;
  leave: () => gsap.core.Timeline;
}

const moving = () => matchMedia("(prefers-reduced-motion: no-preference)").matches;
let returnTarget: Element | null = null;

export function opensElsewhere(event: MouseEvent): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

export function needsReveal<Target>(
  target: Target,
  focusVisible: boolean,
  returningTo: Target | null,
): boolean {
  return focusVisible && target !== returningTo;
}

export function onKeyboardFocus(
  target: Element,
  reveal: () => void,
  signal: AbortSignal,
): void {
  target.addEventListener(
    "focus",
    () => {
      if (needsReveal(target, target.matches(":focus-visible"), returnTarget)) {
        requestAnimationFrame(reveal);
      }
    },
    { signal },
  );
}

export function animatedDialog(dialog: HTMLDialogElement, { enter, leave }: Transitions) {
  let entering: gsap.core.Timeline | undefined;
  let leaving: gsap.core.Timeline | undefined;

  const close = () => {
    if (!moving()) {
      dialog.close();
      return;
    }
    if (leaving) {
      return;
    }
    leaving = leave();
    leaving.eventCallback("onComplete", () => {
      dialog.close();
    });
  };

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => {
    leaving?.revert();
    entering?.revert();
    leaving = undefined;
    entering = undefined;
    returnTarget = null;
    document.documentElement.style.overflow = "";
  });

  return {
    close,
    open() {
      returnTarget = document.activeElement;
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
      if (moving()) {
        entering = enter();
      }
    },
  };
}
