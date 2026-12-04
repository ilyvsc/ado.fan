const PLAIN_STEPS: Array<[RegExp, string]> = [
  [/<((?:https?:\/\/|mailto:)[^<>\s]+)>/g, "$1"],
  [/^[ \t]*\[[^\]]+\]:[ \t]*\S.*$/gm, ""],
  [/^[ \t]*#{1,6}[ \t].*$/gm, ""],
  [/^[ \t]*(?:={3,}|-{3,}|\*{3,}|_{3,})[ \t]*$/gm, ""],
  [/^[ \t]*(?:>[ \t]?)+/gm, ""],
  [/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, ""],
  [/<\/?[a-z][^<>\n]*>/gi, ""],
  [/!?\[([^\]]*)\](?:\((?:[^()]|\([^()]*\))*\)|\[[^\]]*\])/g, "$1"],
  [
    /(?<![\p{L}\p{N}*\\])\*{1,3}(?=[^\s*])(.+?)(?<=[^\s*])\*{1,3}(?![\p{L}\p{N}*])/gu,
    "$1",
  ],
  [/(?<![\p{L}\p{N}_\\])_{1,3}(?=[^\s_])(.+?)(?<=[^\s_])_{1,3}(?![\p{L}\p{N}_])/gu, "$1"],
  [/~~(?=\S)(.+?)(?<=\S)~~/g, "$1"],
  [/`+([^`]+)`+/g, "$1"],
  [/\\([\p{P}\p{S}])/gu, "$1"],
  [/\n{3,}/g, "\n\n"],
];

const SAFE_TARGET = /^(?:https?:|mailto:|\/|#)/i;

export function markdownToPlain(markdown: string): string {
  return PLAIN_STEPS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    markdown,
  ).trim();
}

export function escapeRawHtml(markdown: string): string {
  return markdown.replaceAll("<", "&lt;");
}

export function tidyDescriptionHtml(html: string): string {
  return html
    .replaceAll(
      /<(\/?)h([1-6])\b/g,
      (_, slash: string, level: string) => `<${slash}h${Math.min(6, Number(level) + 2)}`,
    )
    .replaceAll(/ (?:href|src)="([^"]*)"/g, (attribute, target: string) =>
      SAFE_TARGET.test(target) ? attribute : "",
    );
}
