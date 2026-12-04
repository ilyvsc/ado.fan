import type { LucideIcon } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";

import { clsx } from "clsx";
import {
  AlignLeft,
  ArrowRightLeft,
  ChevronDown,
  Columns2,
  Languages,
  LayoutGrid,
  Minus,
  Plus,
  Type,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import type { LyricsLanguage } from "@/types/lyrics";

import { t } from "@/i18n";
import { LAYOUT_CHANGE_EVENT } from "@/shared/lib/events";

import type { LyricsUrlState, LyricsViewMode } from "./url-state";

import {
  labelLang,
  linedPairs,
  lyricsClasses,
  lyricsLangTag,
  lyricsStanzas,
  tabKeyTarget,
} from "./lyrics";
import {
  parseLyricsUrlState,
  selectLyricsLanguage,
  serializeLyricsUrlState,
  swapLyricsLanguages,
} from "./url-state";

const DEFAULT_FONT = 16;
const MIN_FONT = 12;
const MAX_FONT = 32;
const FONT_STEP = 2;
const PANEL_ID = "lyrics-panel";
const URL_CHANGE = "ado:lyrics-url";

const tabId = (code: string) => `lyrics-tab-${code}`;
const remSize = (fontSize: number) => ({ fontSize: `${(fontSize + 2) / 16}rem` });

const MODES: Array<{ mode: LyricsViewMode; label: string; icon: LucideIcon }> = [
  { mode: "tabs", label: t("lyricsModeTabs"), icon: LayoutGrid },
  { mode: "compare", label: t("lyricsModeCompare"), icon: Columns2 },
  { mode: "lined", label: t("lyricsModeLined"), icon: AlignLeft },
];

const pillButton =
  "flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-foreground";
const pillState = (active: boolean) =>
  active
    ? "bg-(--theme-surface) text-(--theme-contrast)"
    : "text-muted-foreground hover:bg-foreground/10 hover:text-foreground";
const iconButton =
  "cursor-pointer rounded-full p-2 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground";

function ControlPill({
  children,
  ...attributes
}: {
  children: ReactNode;
  role?: "tablist";
  "aria-label"?: string;
}) {
  return (
    <div
      {...attributes}
      className="flex flex-wrap items-center rounded-full border border-foreground/10 bg-background/80 p-1 backdrop-blur-sm transition-colors hover:border-foreground/20"
    >
      {children}
    </div>
  );
}

function LanguageSelect({
  value,
  label,
  languages,
  onChange,
}: {
  value: string;
  label: string;
  languages: Array<LyricsLanguage>;
  onChange: (code: string) => void;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        aria-label={label}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="cursor-pointer appearance-none rounded-full bg-transparent py-2 pr-7 pl-3 text-xs font-semibold text-foreground transition-colors hover:bg-(--theme-surface)/10"
      >
        {languages.map((language) => (
          <option
            key={language.code}
            value={language.code}
            lang={labelLang(language.code)}
            className="bg-background"
          >
            {language.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-3 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

function Stanzas({ lines, fontSize }: { lines: Array<string>; fontSize: number }) {
  return (
    <div className={lyricsClasses.text} style={remSize(fontSize)}>
      {lyricsStanzas(lines).map((stanza, index) => (
        <p key={`${index}-${stanza}`} className={lyricsClasses.stanza}>
          {stanza}
        </p>
      ))}
    </div>
  );
}

function CompareColumn({
  language,
  fontSize,
}: {
  language: LyricsLanguage;
  fontSize: number;
}) {
  return (
    <section lang={lyricsLangTag(language.code)} className={lyricsClasses.column}>
      <h3 className="mb-6 flex justify-center">
        <span className={lyricsClasses.chip}>
          <Languages className="size-3.5" aria-hidden="true" />
          <span lang={labelLang(language.code)} className="leading-4">
            {language.label}
          </span>
        </span>
      </h3>
      <Stanzas lines={language.lines} fontSize={fontSize} />
    </section>
  );
}

function LinedRow({
  language,
  text,
  tone,
  fontSize,
}: {
  language: LyricsLanguage;
  text: string;
  tone: string;
  fontSize: number;
}) {
  if (!text) {
    return null;
  }
  return (
    <div className="flex items-baseline gap-4">
      <span className="w-6 shrink-0 rounded-sm bg-(--theme-surface) text-center text-xs font-bold tracking-widest text-(--theme-contrast) uppercase select-none sm:w-7">
        {language.code.slice(0, 2)}
      </span>
      <p
        lang={lyricsLangTag(language.code)}
        className={clsx("min-w-0 leading-relaxed wrap-break-word", tone)}
        style={remSize(fontSize)}
      >
        {text}
      </p>
    </div>
  );
}

function LinedView({
  left,
  right,
  fontSize,
}: {
  left: LyricsLanguage;
  right: LyricsLanguage;
  fontSize: number;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {linedPairs(left.lines, right.lines).map((pair) => (
        <div key={`${left.code}-${right.code}-${pair.index}`} className="space-y-1">
          <LinedRow
            language={left}
            text={pair.left}
            tone="text-foreground"
            fontSize={fontSize}
          />
          <LinedRow
            language={right}
            text={pair.right}
            tone="text-muted-foreground"
            fontSize={fontSize}
          />
        </div>
      ))}
    </div>
  );
}

function Modes({
  languages,
  state,
  left,
  right,
  onChange,
  fontSize,
  onFontSize,
}: {
  languages: Array<LyricsLanguage>;
  state: LyricsUrlState;
  left: LyricsLanguage;
  right: LyricsLanguage;
  onChange: (next: LyricsUrlState) => void;
  fontSize: number;
  onFontSize: (next: number) => void;
}) {
  const several = languages.length > 1;
  const view = several ? state.mode : "tabs";

  function onTabKey(event: KeyboardEvent, index: number) {
    const target = tabKeyTarget(event.key, index, languages.length);
    const language = target === undefined ? undefined : languages[target];
    if (!language) {
      return;
    }
    event.preventDefault();
    onChange(selectLyricsLanguage(state, "left", language.code));
    document.getElementById(tabId(language.code))?.focus();
  }

  return (
    <section aria-labelledby="lyrics-heading" className="relative">
      <div className={lyricsClasses.header}>
        <h2 id="lyrics-heading" className={lyricsClasses.heading}>
          {t("lyricsHeading")}
        </h2>

        <div
          role="group"
          aria-label={t("lyricsControls")}
          className="flex flex-wrap items-center gap-2"
        >
          {several && (
            <ControlPill>
              {MODES.map(({ mode, label, icon: Icon }) => (
                <button
                  key={mode}
                  type="button"
                  title={label}
                  aria-pressed={view === mode}
                  onClick={() => {
                    onChange({ ...state, mode });
                  }}
                  className={clsx(pillButton, pillState(view === mode))}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span className={view === mode ? undefined : "sr-only"}>{label}</span>
                </button>
              ))}
            </ControlPill>
          )}

          <ControlPill>
            <button
              type="button"
              aria-label={t("lyricsFontSmaller")}
              onClick={() => {
                onFontSize(Math.max(MIN_FONT, fontSize - FONT_STEP));
              }}
              className={iconButton}
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-1 px-1 text-muted-foreground">
              <Type className="size-3" aria-hidden="true" />
              <output className="min-w-6 text-center text-xs font-medium tabular-nums select-none">
                {fontSize}
              </output>
            </div>
            <button
              type="button"
              aria-label={t("lyricsFontLarger")}
              onClick={() => {
                onFontSize(Math.min(MAX_FONT, fontSize + FONT_STEP));
              }}
              className={iconButton}
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </ControlPill>

          {view === "tabs" ? (
            <ControlPill role="tablist" aria-label={t("lyricsLanguage")}>
              {languages.map((language, index) => {
                const selected = language.code === left.code;
                return (
                  <button
                    key={language.code}
                    id={tabId(language.code)}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={PANEL_ID}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => {
                      onChange(selectLyricsLanguage(state, "left", language.code));
                    }}
                    onKeyDown={(event) => {
                      onTabKey(event, index);
                    }}
                    className={clsx(pillButton, pillState(selected))}
                  >
                    <span lang={labelLang(language.code)}>{language.label}</span>
                  </button>
                );
              })}
            </ControlPill>
          ) : (
            <ControlPill>
              <LanguageSelect
                value={left.code}
                label={t("lyricsLeftLanguage")}
                languages={languages}
                onChange={(code) => {
                  onChange(selectLyricsLanguage(state, "left", code));
                }}
              />
              <button
                type="button"
                aria-label={t("lyricsSwap")}
                onClick={() => {
                  onChange(swapLyricsLanguages(state));
                }}
                className={clsx(iconButton, "group")}
              >
                <ArrowRightLeft
                  className="size-3.5 transition-transform duration-200 group-active:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </button>
              <LanguageSelect
                value={right.code}
                label={t("lyricsRightLanguage")}
                languages={languages}
                onChange={(code) => {
                  onChange(selectLyricsLanguage(state, "right", code));
                }}
              />
            </ControlPill>
          )}
        </div>
      </div>

      {view === "tabs" && (
        <div
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={tabId(left.code)}
          tabIndex={0}
          className={lyricsClasses.single}
        >
          <div lang={lyricsLangTag(left.code)}>
            <Stanzas lines={left.lines} fontSize={fontSize} />
          </div>
        </div>
      )}
      {view === "compare" && (
        <div className={lyricsClasses.columns}>
          <CompareColumn language={left} fontSize={fontSize} />
          <CompareColumn language={right} fontSize={fontSize} />
        </div>
      )}
      {view === "lined" && <LinedView left={left} right={right} fontSize={fontSize} />}
    </section>
  );
}

function watchUrl(onChange: () => void) {
  window.addEventListener(URL_CHANGE, onChange);
  return () => {
    window.removeEventListener(URL_CHANGE, onChange);
  };
}

function replaceUrl(next: LyricsUrlState) {
  const query = serializeLyricsUrlState(
    next,
    new URLSearchParams(window.location.search),
  ).toString();
  window.history.replaceState(window.history.state, "", `?${query}`);
  window.dispatchEvent(new Event(URL_CHANGE));
}

export default function LyricsModes({
  languages,
  children,
}: {
  languages: Array<LyricsLanguage>;
  children?: ReactNode;
}) {
  const search = useSyncExternalStore(
    watchUrl,
    () => window.location.search,
    () => null,
  );
  const [fontSize, setFontSize] = useState(DEFAULT_FONT);

  useEffect(() => {
    window.dispatchEvent(new Event(LAYOUT_CHANGE_EVENT));
  }, [search, fontSize]);

  const state =
    search === null
      ? undefined
      : parseLyricsUrlState(
          new URLSearchParams(search),
          languages.map((language) => language.code),
        );
  const left = languages.find((language) => language.code === state?.left);
  const right = languages.find((language) => language.code === state?.right);
  const ready = state && left && right;

  return (
    <>
      {ready && (
        <Modes
          languages={languages}
          state={state}
          left={left}
          right={right}
          onChange={replaceUrl}
          fontSize={fontSize}
          onFontSize={setFontSize}
        />
      )}
      <div className="group/lyrics" data-enhanced={ready ? "" : undefined}>
        {children}
      </div>
    </>
  );
}
