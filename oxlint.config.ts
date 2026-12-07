import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  options: { typeAware: true, typeCheck: true },
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    ".astro/**",
    ".claude/**",
    ".superpowers/**",
    ".vercel/**",
    "dist/**",
    ".next/**",
    "content/**",
    "apps/admin/prisma/generated/**",
  ],
  jsPlugins: [{ name: "anti-slop", specifier: "./tools/anti-slop/index.ts" }],
  rules: {
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": "error",
    "anti-slop/no-module-mocking": "error",
    "anti-slop/no-runtime-typeof": ["warn", { allowInTypeGuards: true }],
    "anti-slop/no-shape-in-symbol-names": "error",
    "anti-slop/no-unknown-parameters": "error",
    "anti-slop/require-safety-comment-for-type-assertion": "off",
  },
  overrides: [
    {
      files: ["*.astro"],
      globals: {
        Astro: "readonly",
      },
    },
    {
      files: ["apps/admin/**"],
      rules: {
        "eslint/no-console": ["error", { allow: ["error", "warn"] }],
      },
    },
    {
      files: ["apps/admin/admin/provider.ts"],
      rules: {
        "typescript/no-unsafe-type-assertion": "off",
      },
    },
    {
      files: ["apps/admin/shared/components/ui/**"],
      rules: {
        "import/no-namespace": "off",
      },
    },
    {
      files: ["apps/admin/prisma/seed.ts", "apps/admin/prisma/seeds/**"],
      rules: {
        "eslint/no-console": "off",
      },
    },
  ],
});
