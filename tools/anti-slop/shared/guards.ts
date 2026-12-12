import type { Options } from "@oxlint/plugins";

type OptionValue = Options[number];

type OptionObject = Exclude<Extract<OptionValue, object>, ReadonlyArray<unknown>>;

export function isOptionObject(value: unknown): value is OptionObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function optionValue(option: OptionObject, key: string): OptionValue | undefined {
  return option[key];
}

export function isString(value: unknown): value is string {
  return typeof value === "string";
}
