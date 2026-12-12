import { expect, test } from "bun:test";

import { resolveDark } from "../src/scripts/theme";

test("a saved light or dark theme wins over the system", () => {
  expect(resolveDark("dark", false)).toBe(true);
  expect(resolveDark("light", true)).toBe(false);
});

test("system, missing and unknown values follow the system", () => {
  for (const saved of ["system", null, "sepia"]) {
    expect(resolveDark(saved, true)).toBe(true);
    expect(resolveDark(saved, false)).toBe(false);
  }
});
