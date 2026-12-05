import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { RosesCrown, RosesCrownSprite } from "../src/shared/components/RosesCrown";

test("each crown points at the one shared drawing instead of repeating it", () => {
  const crown = renderToStaticMarkup(createElement(RosesCrown, { className: "h-10" }));
  const sprite = renderToStaticMarkup(createElement(RosesCrownSprite));

  expect(crown).toContain('<use href="#roses-crown">');
  expect(crown).not.toContain("<path");
  expect(sprite).toContain('<g id="roses-crown"><path');
});
