import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";

import { t } from "@/i18n";

import { scrollWindow } from "../utils/motion";

const SHOW_AFTER_PX = 300;

export function ScrollToTopButton() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      start: SHOW_AFTER_PX,
      end: Number.MAX_SAFE_INTEGER,
      onToggle: ({ isActive }) => {
        setShow(isActive);
      },
    });
    return () => {
      trigger.kill();
    };
  }, []);

  if (!show) {
    return null;
  }

  return (
    <button
      type="button"
      aria-label={t("searchScrollTop")}
      onClick={() => {
        scrollWindow(0);
      }}
      className="fixed right-4 bottom-4 z-40 flex size-11 cursor-pointer items-center justify-center rounded-lg border border-foreground/15 bg-background transition-colors hover:bg-ado-primary hover:text-ado-primary-foreground"
    >
      <ChevronUp className="size-5" aria-hidden="true" />
    </button>
  );
}
