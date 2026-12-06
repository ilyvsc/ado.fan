import type { Options } from "@oxlint/plugins";

type OptionObject = Exclude<Extract<Options[number], object>, ReadonlyArray<unknown>>;

export function isOptionObject(value: unknown): value is OptionObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === "string";
}
