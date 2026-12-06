import { expect, test } from "bun:test";
import { join } from "node:path";

const never = new Set([
  "next",
  "next-themes",
  "@gsap/react",
  "radix-ui",
  "class-variance-authority",
  "sonner",
  "react-day-picker",
  "react-colorful",
  "react-hook-form",
  "@hookform/resolvers",
  "react-markdown",
  "gray-matter",
  "tw-animate-css",
  "better-auth",
  "@tanstack/react-table",
  "dotenv",
  "tsx",
]);
const neverScopes = ["@radix-ui/", "@prisma/", "@refinedev/"];

interface Manifest {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

function forbiddenIn({
  dependencies = {},
  devDependencies = {},
}: Manifest): Array<string> {
  return [...Object.keys(dependencies), ...Object.keys(devDependencies)].filter(
    (name) => never.has(name) || neverScopes.some((scope) => name.startsWith(scope)),
  );
}

test("flags every forbidden name in dependencies and devDependencies", () => {
  expect(
    forbiddenIn({
      dependencies: { astro: "^7", next: "^16", "@radix-ui/react-dialog": "^1" },
      devDependencies: { "@prisma/client": "^7", tsx: "^4", typescript: "^6" },
    }),
  ).toEqual(["next", "@radix-ui/react-dialog", "@prisma/client", "tsx"]);
});

test("landing manifest lists no forbidden dependency", async () => {
  const manifest: Manifest = await Bun.file(
    join(import.meta.dir, "../apps/landing/package.json"),
  ).json();
  expect(forbiddenIn(manifest)).toEqual([]);
});

test("landing build clears the cached content data store", async () => {
  const manifest: Manifest = await Bun.file(
    join(import.meta.dir, "../apps/landing/package.json"),
  ).json();
  expect(manifest.scripts?.build).toBe("astro build --force");
});
