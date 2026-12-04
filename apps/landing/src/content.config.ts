import type { Loader } from "astro/loaders";

import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";
import { readFile } from "node:fs/promises";

import { escapeRawHtml, tidyDescriptionHtml } from "@/shared/lib/markdown";
import {
  albumSchema,
  lyricsFrontmatterSchema,
  songMetaSchema,
} from "@/shared/schemas/content";

const renderedDescription = z.object({ descriptionHtml: z.string().optional() });
const metaDescription = z.object({ description: z.string().optional() });

function files(pattern: string) {
  return glob({ pattern, base: "../../content", generateId: ({ entry }) => entry });
}

function withDescriptionHtml(
  loader: Loader,
  markdownOf: (
    data: z.output<typeof metaDescription>,
    filePath: string,
  ) => Promise<string> | string | undefined,
): Loader {
  return {
    name: loader.name,
    load: (context) =>
      loader.load({
        ...context,
        async parseData(props) {
          const data = await context.parseData(props);
          const markdown = await markdownOf(
            metaDescription.parse(data),
            props.filePath ?? "",
          );
          const rendered = markdown
            ? await context.renderMarkdown(escapeRawHtml(markdown))
            : undefined;
          return {
            ...data,
            descriptionHtml: tidyDescriptionHtml(rendered?.html ?? "") || undefined,
          };
        },
      }),
  };
}

export const collections = {
  songs: defineCollection({
    loader: withDescriptionHtml(files("songs/**/meta.json"), (data) => data.description),
    schema: songMetaSchema.extend(renderedDescription.shape),
  }),
  descriptions: defineCollection({
    loader: withDescriptionHtml(files("songs/**/description.md"), (_, filePath) =>
      readFile(filePath, "utf8"),
    ),
    schema: renderedDescription,
  }),
  lyrics: defineCollection({
    loader: files("songs/**/lyrics/*.md"),
    schema: lyricsFrontmatterSchema,
  }),
  albums: defineCollection({ loader: files("albums/*.json"), schema: albumSchema }),
};
