import { describe, expect, test } from "bun:test";
import { dirname, join } from "node:path";

import config from "../astro.config.mjs";
import { escapeRawHtml, tidyDescriptionHtml } from "../src/shared/lib/markdown";

interface Satteri {
  satteri: () => {
    createRenderer: (options: typeof config.markdown) => Promise<{
      render: (
        markdown: string,
        options: { frontmatter: Record<string, never> },
      ) => Promise<{ code: string }>;
    }>;
  };
}

const astro = dirname(Bun.resolveSync("astro/package.json", import.meta.dir));
const { satteri }: Satteri = await import(
  Bun.resolveSync("@astrojs/markdown-satteri", astro)
);
const renderer = await satteri().createRenderer(config.markdown);

const TAGS = new Set(
  "a blockquote br code del em h3 hr img input li ol p pre section strong sup table tbody td th thead tr ul".split(
    " ",
  ),
);
const BANNED = new Set(["style", "autofocus", "srcdoc", "formaction", "tabindex"]);
const STRAY = new RegExp(`<(?!/?(?:${[...TAGS].join("|")})[\\s>])`);

async function rendered(markdown: string): Promise<string> {
  const { code } = await renderer.render(escapeRawHtml(markdown), { frontmatter: {} });
  return code;
}

async function described(markdown: string): Promise<string> {
  return tidyDescriptionHtml(await rendered(markdown));
}

function target(value: string): string {
  return value
    .replaceAll(/&#x([\da-f]+);?/gi, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replaceAll(/&#(\d+);?/g, (_, decimal: string) =>
      String.fromCodePoint(Number(decimal)),
    )
    .replaceAll(/&colon;/gi, ":")
    .replaceAll(/&(?:tab|newline);|[\s\p{Cc}]/giu, "");
}

function violations(html: string): Array<string> {
  const found: Array<string> = STRAY.test(html) ? ["stray <"] : [];
  new HTMLRewriter()
    .on("*", {
      element(element) {
        const tag = element.tagName;
        if (!TAGS.has(tag)) {
          found.push(`element ${tag}`);
        }
        for (const [name = "", value = ""] of element.attributes) {
          if (name.startsWith("on") || BANNED.has(name)) {
            found.push(`attribute ${name} on ${tag}`);
          }
          if (/[<>]/.test(value)) {
            found.push(`raw angle bracket in ${name} on ${tag}`);
          }
          if (/^(?:javascript|data|vbscript):/i.test(target(value))) {
            if (name === "href" || name === "src") {
              found.push(`script URL in ${name} on ${tag}`);
            }
          }
        }
      },
    })
    .transform(html);
  return found;
}

describe("injection through the real renderer", () => {
  test("a tag inside a link title cannot close the title", async () => {
    expect(
      await described(
        '[a](https://x "<img autofocus tabindex=0 onfocus=alert(1) ") ` src="https://q" alt=">`',
      ),
    ).toBe(
      '<p><a href="https://x" title="&lt;img autofocus tabindex=0 onfocus=alert(1) ">a</a> <code> src="https://q" alt="&gt;</code></p>\n',
    );
  });

  test("code text cannot swallow the quote that holds a link title", async () => {
    expect(await described('` src="x` [a](/b "<script>alert(1)</script>")')).toBe(
      '<p><code> src="x</code> <a href="/b" title="&lt;script&gt;alert(1)&lt;/script&gt;">a</a></p>\n',
    );
  });

  test.each([
    `[a](https://x '"><script>alert(1)</script>')`,
    '[a](https://x "<img src=x onerror=alert(1)>")',
    "![<img src=x onerror=alert(1)>](https://r2.ado.fan/a.webp)",
    '!["><script>alert(1)</script>](data:image/png;base64,AAAA)',
    String.raw`![a](https://r2.ado.fan/a.webp "<script>\"</script>")`,
    '![<svg onload=alert(1)>](./a.png "<img onerror=x>")',
    '[a][r]\n\n[r]: https://x "<svg onload=alert(1)>"',
    "[b][s]\n\n[s]: javascript:alert(1)",
    '![c][t]\n\n[t]: https://r2.ado.fan/a.webp "<img src=x onerror=alert(1)>"',
    '[[<img onerror=alert(1) src=x>]](https://x "[<script>]")',
    "![a [b <iframe onload=x>] c](https://r2.ado.fan/a.webp)",
    '`<script>alert("1")</script>`',
    '` src="x` [a](/b "` onclick=alert(1) <a ")',
    '` <img alt="` [a](/b "\' onerror=alert(1) >")',
    '```"><img/onerror=alert(1)>\nx\n```',
    "[a](javascript&#58;alert(1))",
    "[a](&#106;avascript:alert(1))",
    "[a](javascript&colon;alert(1))",
    "![a](javascript&#x3A;alert(1))",
    "[a](data:text/html;base64,AAAA) [b](vbscript:x)",
    '<https://x/"onmouseover=alert(1)>',
    "<javascript:alert(1)>",
    'x[^"><img>]\n\n[^"><img>]: <script>alert(1)</script>',
    '## "><script>alert(1)</script>',
    '|a|\n|-|\n|[x](/y "<script>")|',
    '- [ ] [a](/b "<input autofocus onfocus=alert(1)>")',
    "&lt;script&gt;alert(1)&lt;/script&gt; <b onclick=x>",
  ])("%s stays inert", async (markdown) => {
    expect(violations(await described(markdown))).toEqual([]);
  });
});

test("anything but a well formed allowed tag is text", () => {
  expect(
    tidyDescriptionHtml(
      '<script>x</script><p onclick="a" style="b" autofocus>1 < 2</p><img src=x onerror=alert(1)><!-- c --><a href="/ok" formaction="x" srcdoc="y" ONFOCUS="z">l</a><input type="text">',
    ),
  ).toBe(
    '&lt;script&gt;x&lt;/script&gt;<p>1 &lt; 2</p>&lt;img src=x onerror=alert(1)>&lt;!-- c --><a href="/ok">l</a>&lt;input type="text"&gt;',
  );
});

test("link and image targets are judged after entity decoding", () => {
  expect(
    tidyDescriptionHtml(
      '<a href="&#106;avascript:x">a</a><a href="&#104;ttps://ado.fan/?a=1&amp;b=2">b</a><img src="&#100;ata:x" alt="c">',
    ),
  ).toBe('<a>a</a><a href="&#104;ttps://ado.fan/?a=1&amp;b=2">b</a>c');
});

test("ordinary markdown passes through unchanged", async () => {
  const raw = await rendered(
    [
      String.raw`Ado's [site](https://ado.fan "The & \"site\"") is *great*, **really** ~~not~~.  `,
      "Mail <hey@ado.fan>, <https://ado.fan/a>, [search](/search) and [top](#about).",
      "",
      "- one",
      "- two",
      "",
      "3. three",
      "",
      "- [x] done",
      "- [ ] open",
      "",
      "> quote",
      "",
      "```js",
      "const a = 1;",
      "```",
      "",
      "---",
    ].join("\n"),
  );
  for (const part of [
    '<a href="https://ado.fan" title="The &amp; &quot;site&quot;">site</a>',
    '<ol start="3">',
    '<input type="checkbox" checked disabled>',
    '<code class="language-js">',
  ]) {
    expect(raw).toContain(part);
  }
  expect(tidyDescriptionHtml(raw)).toBe(raw);
});

test("headings, footnotes, images and tables still render", async () => {
  const output = await described(
    '## About\n\nFoot[^1]\n\n![art](https://r2.ado.fan/a.webp "Art")\n\n| a | b |\n|:-:|---|\n| 1 | 2 |\n\n[^1]: Note',
  );
  for (const part of [
    '<h3 id="about">About</h3>',
    '<sup><a href="#user-content-fn-1" id="user-content-fnref-1" data-footnote-ref aria-describedby="footnote-label">1</a></sup>',
    '<img data-description-image loading="lazy" src="https://r2.ado.fan/a.webp" alt="art" title="Art">',
    "<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>",
    "<td>1</td>",
    '<section data-footnotes class="footnotes"><h3 class="sr-only" id="footnote-label">Footnotes</h3>',
    '<a href="#user-content-fnref-1" data-footnote-backref="" aria-label="Back to reference 1" class="data-footnote-backref">↩</a>',
  ]) {
    expect(output).toContain(part);
  }
  expect(violations(output)).toEqual([]);
});

test("the description block is marked for the site check", async () => {
  const source = await Bun.file(
    join(import.meta.dir, "../src/features/lyrics/reader/SongDescription.astro"),
  ).text();
  expect(source).toMatch(/<div\s+data-description\s/);
});
