import { expect, test } from "bun:test";

import { getContrastColor, themeStyle } from "../src/shared/lib/color";

test("themeStyle ignores empty and invalid colours", () => {
  expect(themeStyle("")).toBeUndefined();
  expect(themeStyle("nope")).toBeUndefined();
  expect(themeStyle("#EE948F")?.["--theme-contrast"]).toBe("black");
});

test("getContrastColor extremes", () => {
  expect(getContrastColor("#FFFFFF")).toBe("black");
  expect(getContrastColor("#000000")).toBe("white");
});

test("themeStyle pairs the surface with the contrast colour", () => {
  expect(themeStyle("#000000")).toEqual({
    "--theme-surface": "oklch(from #000000 min(l, 0.35) min(c, 0.20) h)",
    "--theme-contrast": "white",
  });
  expect(themeStyle("#ffffff")).toEqual({
    "--theme-surface": "oklch(from #ffffff max(l, 0.75) min(c, 0.20) h)",
    "--theme-contrast": "black",
  });
});

test("themeStyle accepts only a hash and six hex digits", () => {
  for (const color of [undefined, "#FFF", "EE948F", "#EE948F00", "#EE948G"]) {
    expect(themeStyle(color)).toBeUndefined();
  }
});
