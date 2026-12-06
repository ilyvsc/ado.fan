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
    "anti-slop/no-runtime-typeof": "warn",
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
      files: ["tools/**"],
      rules: {
        "anti-slop/no-runtime-typeof": "off",
        "anti-slop/no-unknown-parameters": "off",
      },
    },
    {
      files: ["apps/admin/**"],
      rules: {
        "typescript/no-unsafe-type-assertion": "off",
        "import/no-namespace": "off",
        "eslint/no-console": "off",
        "react/button-has-type": "off",
        "react/no-unescaped-entities": "off",
        "quality/no-array-filter-map": "off",
        "eslint/no-empty": "off",
        "@nkzw/no-instanceof": "off",
        "typescript/no-unsafe-return": "off",
        "react/purity": "off",
        "anti-slop/no-runtime-typeof": "off",
        "anti-slop/no-unknown-parameters": "off",
      },
    },
  ],
});
