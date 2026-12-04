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
const WEB_IMAGE = /^(?:https?:|\/)/i;
const NOT_RELATIVE = /^(?:[a-z][a-z\d+.-]*:|\/|#)/i;
const NOT_AUTOLINK = /<(?!(?:https?:\/\/|mailto:)[^<>\s]*>)/gi;
const HTML_TOKEN =
  /<(?:(\/?)([a-z][a-z\d]*)((?:\s+[^\s"'<>/=]+(?:="[^"]*")?)*)\s*\/?>)?/gi;
const HTML_ATTRIBUTE = /([^\s"'<>/=]+)(?:="([^"]*)")?/g;
const CHARACTER_REFERENCE =
  /&(?:#x([\da-f]+);?|#(\d+);?|(amp|colon|sol|num|tab|newline);)/gi;
const REFERENCES = new Map([
  ["amp", "&"],
  ["colon", ":"],
  ["sol", "/"],
  ["num", "#"],
  ["tab", "\t"],
  ["newline", "\n"],
]);
const LINK_ATTRIBUTES = [
  "href",
  "title",
  "id",
  "class",
  "aria-label",
  "aria-describedby",
  "data-footnote-ref",
  "data-footnote-backref",
];
const ELEMENTS = new Map<string, Array<string>>([
  ["a", LINK_ATTRIBUTES],
  ["blockquote", []],
  ["br", []],
  ["code", ["class"]],
  ["del", []],
  ["em", []],
  ["h3", ["id", "class"]],
  ["hr", []],
  ["img", ["src", "alt", "title"]],
  ["input", ["type", "checked", "disabled"]],
  ["li", ["id", "class"]],
  ["ol", ["start", "class"]],
  ["p", []],
  ["pre", []],
  ["section", ["class", "data-footnotes"]],
  ["strong", []],
  ["sup", []],
  ["table", []],
  ["tbody", []],
  ["td", []],
  ["th", []],
  ["thead", []],
  ["tr", []],
  ["ul", ["class"]],
]);

type Attributes = Array<[name: string, value: string | undefined]>;

export function markdownToPlain(markdown: string): string {
  return PLAIN_STEPS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    markdown,
  ).trim();
}

export function escapeRawHtml(markdown: string): string {
  return markdown.replaceAll(NOT_AUTOLINK, "&lt;");
}

function escapeAngles(text: string): string {
  return text.replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function decodeReferences(value: string): string {
  return value.replaceAll(
    CHARACTER_REFERENCE,
    (reference, hex?: string, decimal?: string, name?: string) => {
      if (name) {
        return REFERENCES.get(name.toLowerCase()) ?? reference;
      }
      const code = hex ? Number.parseInt(hex, 16) : Number(decimal);
      return code <= 0x10_ff_ff ? String.fromCodePoint(code) : reference;
    },
  );
}

function writeTag(name: string, attributes: Attributes): string {
  const written = attributes.map(([attribute, value]) =>
    value === undefined ? ` ${attribute}` : ` ${attribute}="${escapeAngles(value)}"`,
  );
  return `<${name}${written.join("")}>`;
}

function rebuildImage(found: Map<string, string | undefined>, kept: Attributes) {
  const source = decodeReferences(found.get("src") ?? "");
  if (found.has("__astro_image_") || (found.has("src") && !NOT_RELATIVE.test(source))) {
    return "";
  }
  if (!WEB_IMAGE.test(source)) {
    return escapeAngles(found.get("alt") ?? "");
  }
  return writeTag("img", [
    ["data-description-image", undefined],
    ["loading", "lazy"],
    ...kept,
  ]);
}

function rebuildTag(token: string, closing: string, tag: string, source: string): string {
  const name = tag.toLowerCase().replace(/^h[1-6]$/, "h3");
  const allowed = ELEMENTS.get(name);
  if (!allowed) {
    return escapeAngles(token);
  }
  if (closing) {
    return `</${name}>`;
  }
  const found = new Map<string, string | undefined>();
  for (const [, attribute = "", value] of source.matchAll(HTML_ATTRIBUTE)) {
    found.set(attribute.toLowerCase(), value);
  }
  const href = found.get("href");
  if (href !== undefined && !SAFE_TARGET.test(decodeReferences(href))) {
    found.delete("href");
  }
  const kept: Attributes = [...found].filter(([attribute]) =>
    allowed.includes(attribute),
  );
  if (name === "img") {
    return rebuildImage(found, kept);
  }
  if (name === "input" && !(found.get("type") === "checkbox" && found.has("disabled"))) {
    return escapeAngles(token);
  }
  return writeTag(name, kept);
}

export function tidyDescriptionHtml(html: string): string {
  return html.replaceAll(
    HTML_TOKEN,
    (token, closing: string, tag: string | undefined, attributes: string) =>
      tag ? rebuildTag(token, closing, tag, attributes) : "&lt;",
  );
}
