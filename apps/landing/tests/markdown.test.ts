import { expect, test } from "bun:test";

import config from "../astro.config.mjs";
import {
  escapeRawHtml,
  markdownToPlain,
  tidyDescriptionHtml,
} from "../src/shared/lib/markdown";

test("links and images become their text", () => {
  expect(
    markdownToPlain(
      'A [cover](https://x.test/a_(b) "t") of ![the art](https://x.test/i.png) by [Ado][1].\n\n[1]: https://ado.fan',
    ),
  ).toBe("A cover of the art by Ado.");
});

test("emphasis, code and strikethrough markers are removed", () => {
  expect(markdownToPlain("**Bold**, *soft*, __strong__, _quiet_, `code`, ~~old~~")).toBe(
    "Bold, soft, strong, quiet, code, old",
  );
});

test("asterisks and underscores inside words are kept", () => {
  expect(markdownToPlain("Shut the f*** up, f*ck and snake_case_name")).toBe(
    "Shut the f*** up, f*ck and snake_case_name",
  );
});

test("heading lines are dropped, list and quote markers are removed", () => {
  expect(
    markdownToPlain("## About\n\n- one\n* two\n1. three\n> four\n\nTitle\n==="),
  ).toBe("one\ntwo\nthree\nfour\n\nTitle");
});

test("raw html tags, autolinks and escapes are reduced to text", () => {
  expect(
    markdownToPlain(String.raw`<b>Bold</b> at <https://ado.fan> costs 1\. Love < hate`),
  ).toBe("Bold at https://ado.fan costs 1. Love < hate");
});

test("plain prose and its paragraphs are unchanged", () => {
  const text = "Ado's first song.\n\nA second paragraph, 2020 - 2021.";
  expect(markdownToPlain(text)).toBe(text);
});

test("raw html cannot reach the renderer", () => {
  expect(
    escapeRawHtml('<script>alert(1)</script> <img src=x onerror="y">'),
  ).not.toContain("<");
});

test("web and mail autolinks survive escaping so they render as links", () => {
  expect(escapeRawHtml("<https://ado.fan/a> <MAILTO:a@b.c> <javascript:x> <b>")).toBe(
    "<https://ado.fan/a> <MAILTO:a@b.c> &lt;javascript:x> &lt;b>",
  );
});

test("code fences render without a syntax highlighter", () => {
  expect(config.markdown?.syntaxHighlight).toBe(false);
});

test("relative images are dropped from rendered descriptions", () => {
  expect(
    tidyDescriptionHtml(
      '<p>a<img __ASTRO_IMAGE_="{&quot;alt&quot;:&quot;x > y&quot;,&quot;src&quot;:&quot;./a.png&quot;}">b<img src="images/a.png" alt="c"><img src="https://r2.ado.fan/a.webp" alt="d"></p>',
    ),
  ).toBe(
    '<p>ab<img data-description-image loading="lazy" src="https://r2.ado.fan/a.webp" alt="d"></p>',
  );
});

test("web and root description images are kept, lazy and marked", () => {
  expect(tidyDescriptionHtml('<img src="/b.webp" alt="b">')).toBe(
    '<img data-description-image loading="lazy" src="/b.webp" alt="b">',
  );
});

test("data images become their alt text", () => {
  expect(
    tidyDescriptionHtml('<p><img src="data:image/png;base64,x" alt="a <script> b"></p>'),
  ).toBe("<p>a &lt;script&gt; b</p>");
});

test("every description heading and footnote label is an h3", () => {
  expect(
    tidyDescriptionHtml(
      '<h1 id="a">A</h1><h2>B</h2><h6>C</h6><h2 class="sr-only" id="footnote-label">D</h2>',
    ),
  ).toBe(
    '<h3 id="a">A</h3><h3>B</h3><h3>C</h3><h3 class="sr-only" id="footnote-label">D</h3>',
  );
});

test("links keep web, mail, root and anchor targets only", () => {
  expect(
    tidyDescriptionHtml(
      '<a href="https://ado.fan">a</a><a href="mailto:a@b.c">b</a><a href="/search">c</a><a href="#d">d</a>',
    ),
  ).toBe(
    '<a href="https://ado.fan">a</a><a href="mailto:a@b.c">b</a><a href="/search">c</a><a href="#d">d</a>',
  );
  expect(
    tidyDescriptionHtml(
      '<a href="javascript:alert(1)">a</a><img src="data:text/html,x" alt="b">',
    ),
  ).toBe("<a>a</a>b");
});
