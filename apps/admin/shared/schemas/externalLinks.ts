import { z } from "zod";

import type { Prisma } from "@/prisma/client";

const nonEmptyString = z.string().trim().min(1);

const ExternalLinkSchema = z.object({
  type: z.enum(["youtubeVideo", "nicoVideo", "link", "embed"]),
  value: nonEmptyString,
  title: nonEmptyString.nullable().optional(),
  description: nonEmptyString.nullable().optional(),
});

export const ExternalLinksSchema = z.array(ExternalLinkSchema).default([]);

export type ExternalLinks = z.infer<typeof ExternalLinksSchema>;

type JsonColumnValue =
  | string
  | number
  | boolean
  | null
  | Array<JsonColumnValue>
  | { [key: string]: JsonColumnValue | undefined };

const JsonColumnValueSchema: z.ZodType<JsonColumnValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(JsonColumnValueSchema),
    z.record(z.string(), JsonColumnValueSchema.optional()),
  ]),
);

const JsonColumnSchema = z.array(JsonColumnValueSchema);

export function toExternalLinksColumn(
  links: Array<unknown> | undefined,
): Prisma.InputJsonValue | undefined {
  if (links === undefined) {
    return undefined;
  }
  return JsonColumnSchema.parse(links);
}

export function parseExternalLinks(json: Prisma.JsonValue): ExternalLinks {
  if (json === null || json === undefined) {
    return [];
  }
  const result = ExternalLinksSchema.safeParse(json);
  return result.success ? result.data : [];
}
