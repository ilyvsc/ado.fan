import type { Credits } from "@/shared/schemas/credits";

export function featuredNames(credits: Credits | null | undefined): string | undefined {
  const names =
    credits?.credits
      .filter(({ role }) => role.toLowerCase().includes("feat"))
      .flatMap(({ entities }) =>
        entities.map(({ name, romanizedName }) => romanizedName ?? name),
      ) ?? [];
  return names.length > 0 ? [...new Set(names)].join(", ") : undefined;
}
