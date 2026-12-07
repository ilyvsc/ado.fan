"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Music, Play, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Song } from "@/types/song";

import { NicoNicoPlayer, YouTubePlayer } from "@/components/VideoPlayer";
import { cssVariables, cn } from "@/lib/utils";

function ImmersivePlayer({
  song,
  showControls,
  onClose,
  onMouseMove,
  dialogRef,
}: {
  song: Song;
  showControls: boolean;
  onClose: () => void;
  onMouseMove: () => void;
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, [dialogRef]);

  useGSAP(
    () => {
      const root = scopeRef.current;
      if (!root) {
        return;
      }

      const q = gsap.utils.selector(root);
      const backdrop = q(".player-backdrop")[0];
      const titleLines = q(".player-title-line");
      const panel = q(".player-panel")[0];

      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

      if (backdrop) {
        tl.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0);
      }

      if (panel) {
        tl.fromTo(
          panel,
          { clipPath: "inset(100% 0 0 0)", y: 60 },
          { clipPath: "inset(0% 0 0 0)", y: 0, duration: 0.9 },
          0.15,
        );
      }

      tl.fromTo(
        titleLines,
        { yPercent: 120 },
        { yPercent: 0, stagger: 0.1, duration: 0.8 },
        0.25,
      );
    },
    { scope: scopeRef },
  );

  const handleExit = () => {
    const root = scopeRef.current;
    if (!root) {
      onClose();
      return;
    }

    const q = gsap.utils.selector(root);
    const backdrop = q(".player-backdrop")[0];
    const panel = q(".player-panel")[0];

    const tl = gsap.timeline({
      defaults: { ease: "power3.in" },
      onComplete: onClose,
    });

    if (panel) {
      tl.to(panel, { clipPath: "inset(100% 0 0 0)", y: 40, duration: 0.45 }, 0);
    }
    if (backdrop) {
      tl.to(backdrop, { autoAlpha: 0, duration: 0.4 }, 0.1);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${song.title.english} video player`}
      onClick={handleExit}
      onCancel={(e) => {
        e.preventDefault();
        handleExit();
      }}
      onMouseMove={onMouseMove}
      className="fixed inset-0 z-50 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 outline-none"
      style={cssVariables({ "--theme-color": song.themeColor })}
    >
      <div
        ref={scopeRef}
        className="relative flex h-full w-full items-center justify-center p-4 md:p-10"
      >
        <div className="player-backdrop absolute inset-0 bg-black/80 backdrop-blur-sm" />

        <div
          role="presentation"
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="relative z-10 w-full max-w-4xl space-y-5"
        >
          <div className="flex items-end justify-between gap-6">
            <div className="space-y-1">
              <span className="block overflow-hidden">
                <span className="player-title-line block font-serif text-3xl leading-none font-bold text-white md:text-5xl">
                  {song.title.english}
                </span>
              </span>
              {song.title.japanese && (
                <span className="block overflow-hidden">
                  <span className="player-title-line block font-jp-serif text-lg font-medium text-(--theme-color) md:text-xl">
                    {song.title.japanese}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleExit}
              aria-label="Close player"
              className={cn(
                "rounded-full border border-white/20 p-3 text-white/70 transition-all duration-300 hover:border-white/50 hover:text-white",
                showControls ? "opacity-100" : "opacity-0",
              )}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="player-panel relative aspect-video w-full overflow-hidden bg-black">
            {song.youtubeId ? (
              <YouTubePlayer song={song} />
            ) : song.nicoId ? (
              <NicoNicoPlayer song={song} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-white/40">
                <Music className="h-12 w-12" />
                <span className="text-lg uppercase">Song Unavailable</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function SongCard({ song }: { song: Song }) {
  const [isExpanded, setExpandedState] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const handleMouseMove = () => {
    setShowControls(true);
  };

  const toggleOpen = () => {
    if (!isExpanded) {
      window.dispatchEvent(new CustomEvent("timeline-play", { detail: song.id }));
      setShowControls(true);
    }
    setExpandedState((prev) => !prev);
  };

  useEffect(() => {
    if (!isExpanded || !showControls) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setShowControls(false);
    }, 3000);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [isExpanded, showControls]);

  useLayoutEffect(() => {
    if (!isExpanded) {
      return;
    }
    dialogRef.current?.focus();

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isExpanded]);

  useEffect(() => {
    const handlePlay = (e: Event) => {
      const playingId: unknown = "detail" in e ? e.detail : undefined;
      if (playingId !== song.id) {
        setExpandedState(false);
      }
    };
    window.addEventListener("timeline-play", handlePlay);
    return () => {
      window.removeEventListener("timeline-play", handlePlay);
    };
  }, [song.id]);

  return (
    <>
      <div
        ref={containerRef}
        data-song-card
        className="group relative isolate flex w-full flex-col items-start md:w-2xl"
        style={cssVariables({ "--theme-color": song.themeColor })}
      >
        <button
          type="button"
          onClick={toggleOpen}
          className="relative flex w-full items-center gap-4 rounded-xl p-2 text-left transition-colors duration-300 hover:bg-ado-primary/35 md:gap-6"
        >
          <div className="relative shrink-0">
            <div className="relative size-16 overflow-hidden md:size-20 lg:size-24 xl:size-26">
              {song.coverArt ? (
                <Image
                  src={song.coverArt}
                  alt={song.title.english}
                  fill
                  sizes="96px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-ado-secondary-foreground/10">
                  <Music className="h-8 w-8 text-ado-secondary-foreground opacity-100 transition-opacity duration-300 group-hover:opacity-0" />
                </div>
              )}

              <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                <Play className="h-8 w-8 fill-current text-ado-secondary-foreground" />
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center select-text">
            <h3 className="truncate font-serif text-2xl leading-tight font-bold tracking-tight text-ado-secondary-foreground 3xl:text-5xl md:text-3xl lg:text-4xl">
              {song.title.english}
            </h3>

            {song.title.japanese && (
              <span className="mt-1 truncate font-jp-serif text-base font-medium text-ado-secondary-foreground/70 3xl:text-2xl md:text-lg lg:text-xl">
                {song.title.japanese}
              </span>
            )}
          </div>
        </button>
      </div>

      {isExpanded &&
        createPortal(
          <ImmersivePlayer
            song={song}
            showControls={showControls}
            onClose={() => {
              setExpandedState(false);
            }}
            onMouseMove={handleMouseMove}
            dialogRef={dialogRef}
          />,
          document.body,
        )}
    </>
  );
}
