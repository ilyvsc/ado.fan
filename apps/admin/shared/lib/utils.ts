import type { ClassValue } from "clsx";
import type { CSSProperties } from "react";

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines and conditionally applies CSS class names, then merges
 * conflicting Tailwind CSS classes into a single optimized string.
 *
 * @param inputs - Class values accepted by `clsx`, including strings,
 * arrays, objects, and conditional class expressions.
 * @returns A merged class name string with Tailwind conflicts resolved.
 *
 * @example
 * cn("px-2", "px-4", "text-sm") // => "px-4 text-sm"
 *
 * @example
 * cn("btn", isActive && "btn-active") // => "btn btn-active"
 *
 */
type CssVariables = Record<`--${string}`, string | undefined>;

export function cssVariables(variables: CssVariables): CSSProperties & CssVariables {
  return variables;
}

export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs));
}
