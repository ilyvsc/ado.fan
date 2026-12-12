export type LyricsViewMode = "tabs" | "compare" | "lined";

export interface LyricsUrlState {
  mode: LyricsViewMode;
  left: string;
  right: string;
}

type LyricsSide = "left" | "right";

const PARAMS = ["lang", "left", "right", "mode"];

export function parseLyricsUrlState(
  params: { get(key: string): string | null },
  languages: Array<string>,
): LyricsUrlState {
  const [first = "ja", second = first] = languages;
  const valid = (code: string | null) =>
    code && languages.includes(code) ? code : undefined;

  const lang = valid(params.get("lang"));
  let right = valid(params.get("right")) ?? second;

  if (lang) {
    return { mode: "tabs", left: lang, right };
  }

  const left = valid(params.get("left")) ?? first;
  if (left === right) {
    right = languages.find((code) => code !== left) ?? right;
  }

  return { mode: params.get("mode") === "lined" ? "lined" : "compare", left, right };
}

export function serializeLyricsUrlState(
  state: LyricsUrlState,
  base: URLSearchParams,
): URLSearchParams {
  const params = new URLSearchParams(base);
  for (const key of PARAMS) {
    params.delete(key);
  }
  if (state.mode === "tabs") {
    params.set("lang", state.left);
    return params;
  }
  params.set("left", state.left);
  params.set("right", state.right);
  if (state.mode === "lined") {
    params.set("mode", "lined");
  }
  return params;
}

export function swapLyricsLanguages(state: LyricsUrlState): LyricsUrlState {
  return { ...state, left: state.right, right: state.left };
}

export function selectLyricsLanguage(
  state: LyricsUrlState,
  side: LyricsSide,
  code: string,
): LyricsUrlState {
  const other = side === "left" ? "right" : "left";
  if (state.mode !== "tabs" && code === state[other]) {
    return swapLyricsLanguages(state);
  }
  return { ...state, [side]: code };
}
