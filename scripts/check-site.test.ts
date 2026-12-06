import { describe, expect, test } from "bun:test";

import { checkPage, checkSite, pageUrl } from "./check-site.ts";
import { checkUrls, mapLegacyUrl } from "./check-urls.ts";

const SONG = "search/usseewa/index.html";
const LANGUAGE = "search/usseewa/ja/index.html";
const BARE_SONG = "search/zero/index.html";
const FILES = new Set([
  "index.html",
  "404.html",
  "search/index.html",
  SONG,
  LANGUAGE,
  BARE_SONG,
  "_astro/base.css",
]);
const DESCRIPTION = "d".repeat(80);

function indexedTags(page: string): string {
  return [
    `<link rel="canonical" href="${pageUrl(page)}">`,
    '<meta property="og:title" content="t">',
    '<meta property="og:description" content="d">',
    '<meta property="og:url" content="u">',
    '<meta property="og:image" content="i">',
    '<meta property="og:image:alt" content="a">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="t">',
    '<meta name="twitter:image" content="i">',
  ].join("");
}

function html(page: string, name = page): string {
  return [
    '<!DOCTYPE html><html lang="en"><head>',
    `<title>${name} - ado.fan</title>`,
    `<meta name="description" content="${name} ${DESCRIPTION}">`,
    page === "404.html" ? '<meta name="robots" content="noindex">' : indexedTags(page),
    '<script type="application/ld+json">{"@type":"WebPage"}</script>',
    "</head><body><h1>Ado</h1></body></html>",
  ].join("");
}

function check(page: string, from: string | RegExp = "", to = ""): Array<string> {
  return checkPage(
    page,
    html(page).replace(from, () => to),
    FILES,
  );
}

function withBody(page: string, body: string): Array<string> {
  return check(page, "</body>", `${body}</body>`);
}

const withTitle = (title: string) =>
  check(SONG, /<title>.*<\/title>/, `<title>${title}</title>`);
const withDescription = (description: string) =>
  check(
    SONG,
    /<meta name="description"[^>]*>/,
    `<meta name="description" content="${description}">`,
  );

describe("mapLegacyUrl", () => {
  test("the lyrics index moves to search without the trailing slash", () => {
    expect(mapLegacyUrl("https://ado.fan/lyrics/")).toBe("https://ado.fan/search");
  });
  test("a song keeps its trailing path", () => {
    expect(mapLegacyUrl("https://ado.fan/lyrics/usseewa")).toBe(
      "https://ado.fan/search/usseewa",
    );
  });
  test("other URLs are unchanged", () => {
    expect(mapLegacyUrl("https://ado.fan/")).toBe("https://ado.fan/");
    expect(mapLegacyUrl("https://ado.fan/lyricsbook")).toBe("https://ado.fan/lyricsbook");
  });
});

test("page URLs follow the built file", () => {
  expect(pageUrl("index.html")).toBe("https://ado.fan/");
  expect(pageUrl("search/index.html")).toBe("https://ado.fan/search");
  expect(pageUrl(SONG)).toBe("https://ado.fan/search/usseewa");
  expect(pageUrl("404.html")).toBe("https://ado.fan/404");
});

describe("page rules", () => {
  test("a complete page passes", () => {
    for (const page of FILES) {
      if (page.endsWith(".html")) {
        expect(check(page)).toEqual([]);
      }
    }
  });

  test("title is present and at most 65 decoded characters", () => {
    expect(withTitle("")).toContain("missing title");
    expect(withTitle("t".repeat(66))).toContain(
      "title is 66 characters, keep it at 65 or fewer",
    );
    expect(withTitle(`${"t".repeat(64)}&#39;`)).toEqual([]);
  });

  test("description is present and 70 to 160 decoded characters", () => {
    expect(check(SONG, /<meta name="description"[^>]*>/)).toContain(
      "missing description",
    );
    expect(withDescription("d".repeat(69))).toContain(
      "description is 69 characters, keep it between 70 and 160",
    );
    expect(withDescription("d".repeat(161))).toContain(
      "description is 161 characters, keep it between 70 and 160",
    );
    expect(withDescription("d".repeat(70))).toEqual([]);
    expect(withDescription(`${"d".repeat(159)}&amp;`)).toEqual([]);
  });

  test("there is exactly one h1", () => {
    expect(check(SONG, "<h1>Ado</h1>")).toContain("needs exactly one h1");
    expect(withBody(SONG, "<h1>again</h1>")).toContain("needs exactly one h1");
    expect(withBody(SONG, "<noscript><h1>again</h1></noscript>")).toContain(
      "needs exactly one h1",
    );
    expect(withBody(SONG, "<!-- <h1> --><script>'<h1>'</script>")).toEqual([]);
  });

  test("heading levels do not jump", () => {
    expect(withBody(SONG, "<h3>c</h3>")).toContain("heading jumps from h1 to h3");
    expect(withBody(SONG, "<h2>b</h2><h3>c</h3><h2>d</h2>")).toEqual([]);
  });

  test("html lang is en", () => {
    expect(check(SONG, '<html lang="en">', '<html lang="ja">')).toContain(
      "html lang is not en",
    );
  });

  test("UI pages carry no em dash, pages under search/ are content", () => {
    for (const page of ["index.html", "404.html"]) {
      expect(withBody(page, "<p>a — b</p>")).toContain("contains an em dash");
      expect(withBody(page, "<p>a &mdash; b</p>")).toContain("contains an em dash");
      expect(withBody(page, "<p>a - b</p>")).toEqual([]);
    }
    for (const page of ["search/index.html", SONG, LANGUAGE]) {
      expect(withBody(page, "<p>a — b</p>")).toEqual([]);
    }
  });

  test("canonical is present once and names this page", () => {
    const canonical = /<link rel="canonical"[^>]*>/;
    const message = "canonical link is missing or points elsewhere";
    expect(check(SONG, canonical)).toContain(message);
    expect(
      check(SONG, canonical, '<link rel="canonical" href="https://ado.fan/search">'),
    ).toContain(message);
    expect(withBody(SONG, `<link rel="canonical" href="${pageUrl(SONG)}">`)).toContain(
      message,
    );
  });

  test("Open Graph and Twitter tags are present and filled", () => {
    for (const name of ["title", "description", "url", "image", "image:alt"]) {
      const tag = new RegExp(`<meta property="og:${name}"[^>]*>`);
      expect(check(SONG, tag)).toContain(`missing og:${name}`);
      expect(check(SONG, tag, `<meta property="og:${name}" content="">`)).toContain(
        `missing og:${name}`,
      );
    }
    for (const name of ["card", "title", "image"]) {
      const tag = new RegExp(`<meta name="twitter:${name}"[^>]*>`);
      expect(check(SONG, tag)).toContain(`missing twitter:${name}`);
    }
  });

  test("a noindex page needs no canonical, Open Graph or Twitter tags", () => {
    expect(html("404.html")).not.toContain("og:title");
    expect(check("404.html")).toEqual([]);
    expect(check("404.html", '<meta name="robots" content="noindex">')).toContain(
      "missing og:title",
    );
  });

  test("JSON-LD parses", () => {
    expect(check(SONG, '{"@type":"WebPage"}', '{"@type":}')).toContain("invalid JSON-LD");
  });

  test("islands appear only on search and on songs with lyrics", () => {
    const island = "<astro-island></astro-island>";
    for (const page of ["index.html", "404.html", BARE_SONG, LANGUAGE]) {
      expect(withBody(page, island)).toContain("astro-island is not allowed here");
    }
    expect(withBody("search/index.html", island)).toEqual([]);
    expect(withBody(SONG, island)).toEqual([]);
  });

  test("href and src never run script", () => {
    for (const bad of [
      '<a href="javascript:alert(1)">a</a>',
      "<a href=' JaVa&#x09;Script&colon;alert(1)'>a</a>",
      "<a href=&#106;avascript:alert(1)>a</a>",
      '<iframe src="data:text/html,x"></iframe>',
      '<noscript><a href="javascript:alert(1)">a</a></noscript>',
    ]) {
      expect(withBody(SONG, bad).join()).toContain("script URL");
    }
    expect(
      withBody(
        SONG,
        '<p>href="javascript:alert(1)"</p><img src="data:image/png;base64,x" alt="" width="1" height="1">',
      ),
    ).toEqual([]);
  });

  test("no element carries an inline event handler", () => {
    expect(withBody(SONG, '<a onfocus="x">a</a>')).toContain(
      "inline event handler onfocus on <a>",
    );
    expect(
      withBody(
        "index.html",
        '<a title="<img loading="lazy" autofocus tabindex=0 onfocus=alert(1) ">a</a>',
      ),
    ).toContain("inline event handler onfocus on <a>");
    expect(withBody(SONG, "<noscript><b ONCLICK=x>b</b></noscript>")).toContain(
      "inline event handler onclick on <b>",
    );
    expect(withBody(SONG, '<a title="onclick=1" data-on="x">a</a>')).toEqual([]);
  });

  test("the description block carries no script element", () => {
    expect(
      withBody(
        SONG,
        '<div data-description><p><code>/b" title="<script>alert(1)</script></code></p></div>',
      ),
    ).toContain("script inside the description block");
    expect(
      withBody(SONG, "<div data-description><p>a</p></div><script>1</script>"),
    ).toEqual([]);
  });

  test("images carry alt, width and height", () => {
    expect(withBody(SONG, '<img src="/" width="1" height="1">').join()).toContain(
      "image without alt",
    );
    expect(withBody(SONG, '<img src="/" alt="a" width="1">').join()).toContain(
      "image without width and height",
    );
    expect(withBody(SONG, '<img src="/" alt="" width="1" height="1">')).toEqual([]);
  });

  test("only marked description images may omit width and height", () => {
    const image =
      '<img data-description-image loading="lazy" src="https://r2.ado.fan/a.webp" alt="a">';
    expect(withBody(SONG, image)).toEqual([]);
    expect(withBody(SONG, image.replace("data-description-image ", "")).join()).toContain(
      "image without width and height",
    );
    expect(withBody(SONG, image.replace(' alt="a"', "")).join()).toContain(
      "image without alt",
    );
  });

  test("anchors point at an id on the page", () => {
    expect(withBody(SONG, '<a href="#x">a</a>')).toContain("missing anchor #x");
    expect(withBody(SONG, '<a href="#x">a</a><div id="x"></div>')).toEqual([]);
  });

  test("internal links resolve to a built file", () => {
    for (const href of ["/nope", "https://ado.fan/nope", "/_astro/gone.js"]) {
      expect(withBody(SONG, `<a href="${href}">a</a>`)).toContain(`broken link ${href}`);
    }
    expect(withBody(SONG, '<noscript><a href="/nope">a</a></noscript>')).toContain(
      "broken link /nope",
    );
    for (const href of [
      "/",
      "/search",
      "/search/usseewa/ja?mode=1#top",
      "https://ado.fan",
      "/_astro/base.css",
      "//example.com/nope",
      "https://r2.ado.fan/nope",
      "mailto:hey@ado.fan",
      "/blog",
      "/tos",
      "/privacy",
    ]) {
      expect(withBody(SONG, `<a href="${href}">a</a>`)).toEqual([]);
    }
  });
});

function sitemap(...pages: Array<string>): string {
  return pages.map((page) => `<url><loc>${pageUrl(page)}</loc></url>`).join("\n");
}

const INDEXED = ["index.html", "search/index.html", SONG, LANGUAGE, BARE_SONG];

function site(over: Record<string, string | undefined> = {}): Array<string> {
  const contents = new Map<string, string | undefined>(
    Object.entries({
      ...Object.fromEntries(INDEXED.map((page) => [page, html(page)])),
      "404.html": html("404.html"),
      "_astro/base.css": "",
      "sitemap.xml": sitemap(...INDEXED),
      "robots.txt": "Sitemap: https://ado.fan/sitemap.xml\n",
      ...over,
    }),
  );
  const files = new Map(
    [...contents].flatMap(([file, text]) =>
      text === undefined ? [] : [[file, text.length] as const],
    ),
  );
  return checkSite(files, (file) => contents.get(file) ?? "");
}

const filler = (length: number) => " ".repeat(length);

describe("site rules", () => {
  test("a complete site passes", () => {
    expect(site()).toEqual([]);
  });

  test("page failures carry the file name", () => {
    expect(site({ [SONG]: html(SONG).replace('lang="en"', "") })).toEqual([
      `${SONG}: html lang is not en`,
    ]);
  });

  test("titles and descriptions are unique", () => {
    const failures = site({
      [BARE_SONG]: html(BARE_SONG, SONG),
    }).join("\n");
    expect(failures).toContain(`duplicate title of ${SONG}`);
    expect(failures).toContain(`duplicate description of ${SONG}`);
  });

  test("every sitemap URL is a built indexable page", () => {
    expect(
      site({ "sitemap.xml": sitemap(...INDEXED, "search/gone/index.html") }),
    ).toEqual([
      "sitemap.xml: lists https://ado.fan/search/gone which is not an indexable page",
    ]);
    expect(site({ "sitemap.xml": sitemap(...INDEXED, "404.html") })).toEqual([
      "sitemap.xml: lists https://ado.fan/404 which is not an indexable page",
    ]);
  });

  test("every indexable page is in the sitemap", () => {
    expect(site({ "sitemap.xml": sitemap(...INDEXED.slice(1)) })).toEqual([
      "sitemap.xml: missing https://ado.fan/",
    ]);
    expect(site({ "sitemap.xml": undefined }).join()).toContain("sitemap.xml: missing");
  });

  test("a build without songs fails", () => {
    const pages = ["index.html", "search/index.html"];
    expect(
      site({
        [SONG]: undefined,
        [LANGUAGE]: undefined,
        [BARE_SONG]: undefined,
        "sitemap.xml": sitemap(...pages),
      }),
    ).toEqual(["search: no song page was built, check the content layout"]);
  });

  test("robots.txt points at the sitemap", () => {
    const message = "robots.txt: does not point at the sitemap";
    expect(site({ "robots.txt": "User-agent: *" })).toEqual([message]);
    expect(site({ "robots.txt": undefined })).toEqual([message]);
  });

  test("large files outside _astro fail, the home page has its own ceiling", () => {
    expect(site({ "big.png": filler(300_001) }).join()).toContain("big.png: 293 KB");
    expect(site({ "_astro/big.js": filler(300_001) })).toEqual([]);
    expect(site({ "index.html": html("index.html") + filler(400_000) })).toEqual([]);
    expect(site({ "index.html": html("index.html") + filler(450_000) }).join()).toContain(
      "index.html: 4",
    );
    expect(site({ [SONG]: html(SONG) + filler(300_000) }).join()).toContain(`${SONG}: `);
  });
});

const vercel = (redirect: Record<string, string | number | boolean>) =>
  JSON.stringify({
    redirects: [{ source: "/lyrics/:path*", destination: "/search/:path*", ...redirect }],
  });

const withOrigin = (origin: string) =>
  JSON.stringify({
    redirects: [
      { source: "/lyrics/:path*", destination: "/search/:path*", statusCode: 301 },
    ],
    rewrites: [{ source: "/admin/:path*", destination: `${origin}/admin/:path*` }],
  });

describe("checkUrls", () => {
  const baseline = [
    "<loc>https://ado.fan</loc>",
    "<loc>https://ado.fan/lyrics/</loc>",
    "<loc>https://ado.fan/lyrics/usseewa</loc>",
  ].join("\n");
  const run = (over: Partial<Parameters<typeof checkUrls>[0]> = {}) =>
    checkUrls({ baseline, files: FILES, ...over });
  const noRedirect =
    "apps/landing/vercel.json: needs a /lyrics/:path* to /search/:path* redirect with statusCode 301 and no permanent flag";

  test("every legacy URL maps to a built page", () => {
    expect(run()).toEqual({ total: 3, mapped: 3, failures: [], warnings: [] });
  });

  test("a missing target fails", () => {
    expect(run({ files: new Set(["index.html", "search/index.html"]) })).toEqual({
      total: 3,
      mapped: 2,
      failures: [
        "https://ado.fan/lyrics/usseewa: no built page at https://ado.fan/search/usseewa",
      ],
      warnings: [],
    });
  });

  test("an empty baseline fails", () => {
    expect(run({ baseline: "" }).failures).toEqual(["baseline sitemap lists no URLs"]);
  });

  test("vercel.json must redirect lyrics with a 301", () => {
    const rejected = [
      "{}",
      vercel({}),
      vercel({ permanent: true }),
      vercel({ permanent: false }),
      vercel({ statusCode: 302 }),
      vercel({ statusCode: 308 }),
      vercel({ statusCode: 301, permanent: true }),
      vercel({ statusCode: 301, destination: "/search" }),
    ];
    for (const config of rejected) {
      expect(run({ vercel: config }).failures).toEqual([noRedirect]);
    }
    expect(run({ vercel: vercel({ statusCode: 301 }) }).failures).toEqual([]);
  });

  test("the placeholder admin origin warns without failing", () => {
    const pending = run({ vercel: withOrigin("https://admin-origin.invalid") });
    expect(pending.failures).toEqual([]);
    expect(pending.warnings).toEqual([
      expect.stringContaining("https://admin-origin.invalid"),
    ]);
    expect(run({ vercel: withOrigin("https://admin.example.com") }).warnings).toEqual([]);
  });
});
