import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ORIGIN = "https://ado.fan";
const TITLE_MAX = 65;
const DESCRIPTION_MIN = 70;
const DESCRIPTION_MAX = 160;
const SIZE_MAX = 300_000;
const SIZE_WAIVERS = new Map([["index.html", 450_000]]);
const UNROUTED_LINKS = new Set(["/blog", "/tos", "/privacy"]);
const SOCIAL_TAGS = [
  ...["title", "description", "url", "image", "image:alt"].map((tag) => `og:${tag}`),
  ...["card", "title", "image"].map((tag) => `twitter:${tag}`),
];
const SONG_PAGE = /^search\/([^/]+)\/index\.html$/;
const LANGUAGE_PAGE = /^search\/([^/]+)\/[^/]+\/index\.html$/;
const EM_DASH = /—|&mdash;|&#0*8212;|&#x0*2014;/i;
const SCRIPT_URL = /^(?:javascript:|data:text\/html)/i;
const ENTITIES = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["colon", ":"],
  ["tab", "\t"],
  ["newline", "\n"],
]);

interface Element {
  tag: string;
  attributes: Map<string, string>;
}

function decode(text: string): string {
  return text.replaceAll(
    /&(?:#x([\da-f]+);?|#(\d+);?|([a-z]+);)/gi,
    (entity, hex?: string, decimal?: string, name?: string) => {
      if (name) {
        return ENTITIES.get(name.toLowerCase()) ?? entity;
      }
      const code = hex ? Number.parseInt(hex, 16) : Number(decimal);
      return code <= 0x10_ff_ff ? String.fromCodePoint(code) : entity;
    },
  );
}

function parsePage(html: string) {
  const elements: Array<Element> = [];
  const jsonLd: Array<string> = [];
  let title = "";
  let scriptedDescription = false;
  new HTMLRewriter()
    .on("*", {
      element(element) {
        const attributes = new Map<string, string>();
        for (const [name = "", value = ""] of element.attributes) {
          attributes.set(name, decode(value));
        }
        elements.push({ tag: element.tagName, attributes });
      },
    })
    .on("[data-description] script", {
      element() {
        scriptedDescription = true;
      },
    })
    .on("head > title", {
      text(chunk) {
        title += chunk.text;
      },
    })
    .on('script[type="application/ld+json"]', {
      element() {
        jsonLd.push("");
      },
      text(chunk) {
        jsonLd.push(`${jsonLd.pop()}${chunk.text}`);
      },
    })
    .transform(html.replaceAll(/<\/?noscript\b[^>]*>/gi, ""));

  const meta = (key: "name" | "property", value: string) =>
    elements
      .find(({ tag, attributes }) => tag === "meta" && attributes.get(key) === value)
      ?.attributes.get("content");

  return {
    elements,
    jsonLd,
    meta,
    scriptedDescription,
    title: decode(title),
    description: meta("name", "description") ?? "",
    noindex: meta("name", "robots")?.includes("noindex") ?? false,
  };
}

type Page = ReturnType<typeof parsePage>;

export function pageUrl(page: string): string {
  return new URL(`/${page.replace(/(?:^|\/)index\.html$|\.html$/, "")}`, ORIGIN).href;
}

export function sitemapLocs(xml: string): Array<string> {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc = ""]) => decode(loc));
}

function isBuilt(files: ReadonlySet<string>, path: string): boolean {
  const clean = path.replaceAll(/^\/|\/$/g, "");
  return files.has(clean) || files.has(clean ? `${clean}/index.html` : "index.html");
}

function mayHydrate(page: string, files: ReadonlySet<string>): boolean {
  if (page === "search/index.html") {
    return true;
  }
  const song = SONG_PAGE.exec(page)?.[1];
  return (
    song !== undefined &&
    [...files].some((file) => LANGUAGE_PAGE.exec(file)?.[1] === song)
  );
}

function headFailures(page: string, { elements, meta, noindex }: Page): Array<string> {
  if (noindex) {
    return [];
  }
  const failures = SOCIAL_TAGS.flatMap((tag) =>
    meta(tag.startsWith("og:") ? "property" : "name", tag) ? [] : [`missing ${tag}`],
  );
  const canonicals = elements.filter(
    ({ tag, attributes }) => tag === "link" && attributes.get("rel") === "canonical",
  );
  const href = canonicals[0]?.attributes.get("href") ?? "";
  if (
    canonicals.length !== 1 ||
    !URL.canParse(href) ||
    new URL(href).href !== pageUrl(page)
  ) {
    failures.push("canonical link is missing or points elsewhere");
  }
  return failures;
}

function textFailures({ title, description }: Page): Array<string> {
  const failures: Array<string> = [];
  if (!title) {
    failures.push("missing title");
  } else if (title.length > TITLE_MAX) {
    failures.push(
      `title is ${title.length} characters, keep it at ${TITLE_MAX} or fewer`,
    );
  }
  if (!description) {
    failures.push("missing description");
  } else if (
    description.length < DESCRIPTION_MIN ||
    description.length > DESCRIPTION_MAX
  ) {
    failures.push(
      `description is ${description.length} characters, keep it between ${DESCRIPTION_MIN} and ${DESCRIPTION_MAX}`,
    );
  }
  return failures;
}

function outlineFailures({ elements }: Page): Array<string> {
  const failures: Array<string> = [];
  const levels = elements
    .filter(({ tag }) => /^h[1-6]$/.test(tag))
    .map(({ tag }) => Number(tag[1]));
  if (levels.filter((level) => level === 1).length !== 1) {
    failures.push("needs exactly one h1");
  }
  const jump = levels.findIndex((level, index) => level > (levels[index - 1] ?? 0) + 1);
  if (jump !== -1) {
    failures.push(`heading jumps from h${levels[jump - 1] ?? 0} to h${levels[jump]}`);
  }
  if (elements.find(({ tag }) => tag === "html")?.attributes.get("lang") !== "en") {
    failures.push("html lang is not en");
  }
  return failures;
}

function linkFailures({ elements }: Page, files: ReadonlySet<string>): Array<string> {
  const failures: Array<string> = [];
  const ids = new Set(elements.map(({ attributes }) => attributes.get("id")));
  for (const { attributes } of elements) {
    for (const name of ["href", "src", "xlink:href"]) {
      const target = attributes.get(name);
      if (target === undefined) {
        continue;
      }
      if (SCRIPT_URL.test(target.replaceAll(/[\s\p{Cc}]/gu, ""))) {
        failures.push(`script URL in ${name}: ${target.slice(0, 80)}`);
      } else if (target.startsWith("#")) {
        if (!ids.has(target.slice(1))) {
          failures.push(`missing anchor ${target}`);
        }
      } else if (/^(?:\/|https?:)/i.test(target) && URL.canParse(target, ORIGIN)) {
        const { origin, pathname } = new URL(target, ORIGIN);
        if (
          origin === ORIGIN &&
          !UNROUTED_LINKS.has(pathname) &&
          !isBuilt(files, pathname)
        ) {
          failures.push(`broken link ${target}`);
        }
      }
    }
  }
  return failures;
}

function scriptFailures({ elements, scriptedDescription }: Page): Array<string> {
  const failures = elements.flatMap(({ tag, attributes }) =>
    [...attributes.keys()].flatMap((name) =>
      name.startsWith("on") ? [`inline event handler ${name} on <${tag}>`] : [],
    ),
  );
  if (scriptedDescription) {
    failures.push("script inside the description block");
  }
  return failures;
}

function imageFailures({ elements }: Page): Array<string> {
  return elements
    .filter(({ tag }) => tag === "img")
    .flatMap(({ attributes }) => {
      const source = attributes.get("src")?.slice(0, 80);
      return [
        ...(attributes.has("alt") ? [] : [`image without alt: ${source}`]),
        ...(attributes.has("data-description-image") ||
        (attributes.has("width") && attributes.has("height"))
          ? []
          : [`image without width and height: ${source}`]),
      ];
    });
}

export function checkPage(
  page: string,
  html: string,
  files: ReadonlySet<string>,
): Array<string> {
  const parsed = parsePage(html);
  const failures = [
    ...textFailures(parsed),
    ...outlineFailures(parsed),
    ...headFailures(page, parsed),
    ...linkFailures(parsed, files),
    ...imageFailures(parsed),
    ...scriptFailures(parsed),
  ];
  if (!page.startsWith("search/") && EM_DASH.test(html)) {
    failures.push("contains an em dash");
  }
  for (const json of parsed.jsonLd) {
    try {
      JSON.parse(json);
    } catch {
      failures.push("invalid JSON-LD");
    }
  }
  if (
    parsed.elements.some(({ tag }) => tag === "astro-island") &&
    !mayHydrate(page, files)
  ) {
    failures.push("astro-island is not allowed here");
  }
  return failures;
}

export function checkSite(
  files: ReadonlyMap<string, number>,
  read: (file: string) => string,
): Array<string> {
  const names = new Set(files.keys());
  const pages = [...names].filter((file) => file.endsWith(".html"));
  const failures: Array<string> = [];
  const seen = new Map<string, string>();
  const indexable = new Set<string>();

  for (const page of pages) {
    const html = read(page);
    const { title, description, noindex } = parsePage(html);
    const found = checkPage(page, html, names);
    for (const [kind, value] of Object.entries({ title, description })) {
      const key = `${kind}:${value}`;
      const first = seen.get(key);
      if (value && first) {
        found.push(`duplicate ${kind} of ${first}: ${value}`);
      }
      seen.set(key, first ?? page);
    }
    if (!noindex) {
      indexable.add(pageUrl(page));
    }
    failures.push(...found.map((message) => `${page}: ${message}`));
  }

  if (!pages.some((page) => SONG_PAGE.test(page))) {
    failures.push("search: no song page was built, check the content layout");
  }

  const listed = new Set(
    names.has("sitemap.xml")
      ? sitemapLocs(read("sitemap.xml")).map((loc) => new URL(loc, ORIGIN).href)
      : [],
  );
  for (const url of indexable) {
    if (!listed.has(url)) {
      failures.push(`sitemap.xml: missing ${url}`);
    }
  }
  for (const url of listed) {
    if (!indexable.has(url)) {
      failures.push(`sitemap.xml: lists ${url} which is not an indexable page`);
    }
  }

  if (
    !names.has("robots.txt") ||
    !read("robots.txt").includes(`Sitemap: ${ORIGIN}/sitemap.xml`)
  ) {
    failures.push("robots.txt: does not point at the sitemap");
  }

  for (const [file, size] of files) {
    if (!file.startsWith("_astro/") && size > (SIZE_WAIVERS.get(file) ?? SIZE_MAX)) {
      failures.push(
        `${file}: ${Math.round(size / 1024)} KB outside _astro, move it or shrink it`,
      );
    }
  }
  return failures;
}

const dist = join(import.meta.dir, "..", "apps", "landing", "dist");

export function builtFiles(): Map<string, number> {
  if (!existsSync(dist)) {
    throw new Error("Run `bun run --cwd apps/landing build` first");
  }
  const files = new Map<string, number>();
  for (const file of readdirSync(dist, { recursive: true, encoding: "utf8" })) {
    const stats = statSync(join(dist, file));
    if (stats.isFile()) {
      files.set(file, stats.size);
    }
  }
  return files;
}

if (import.meta.main) {
  const files = builtFiles();
  const failures = checkSite(files, (file) => readFileSync(join(dist, file), "utf8"));
  if (failures.length > 0) {
    process.stderr.write(`${failures.join("\n")}\n`);
    process.exit(1);
  }
  const pages = [...files.keys()].filter((file) => file.endsWith(".html"));
  process.stdout.write(`${pages.length} pages ok\n`);
}
