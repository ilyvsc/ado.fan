import { z } from "astro/zod";

const nonEmptyString = z.string().trim().min(1);

const ExternalLinkSchema = z.object({
  type: z.enum(["youtubeVideo", "nicoVideo", "link", "embed"]),
  value: nonEmptyString,
  title: nonEmptyString.nullable().optional(),
  description: nonEmptyString.nullable().optional(),
});

export const ExternalLinksSchema = z.array(ExternalLinkSchema).default([]);

export type ExternalLinks = z.infer<typeof ExternalLinksSchema>;
