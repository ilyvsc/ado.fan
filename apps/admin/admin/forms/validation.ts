import type { FieldValues, Path, Resolver } from "react-hook-form";
import type { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";

export type ParseableSchema = Record<string, { isOptional?: () => boolean } | undefined>;

export function isFieldRequired<T extends FieldValues>(
  schema: ParseableSchema | undefined,
  name: Path<T>,
) {
  if (!schema) {
    return false;
  }
  return !schema[name as string]?.isOptional?.();
}

export function toFieldValuesResolver(
  schema: z.ZodType<FieldValues, FieldValues>,
): Resolver {
  return zodResolver(schema);
}

export function isNumericFilterValue(value: unknown): value is number {
  return Number.isFinite(value);
}
