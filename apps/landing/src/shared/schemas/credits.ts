import { z } from "astro/zod";

const nonEmptyString = z.string().trim().min(1);

const CreditEntitySchema = z.object({
  name: nonEmptyString,
  romanizedName: z.preprocess(
    (v) => (v === "" ? undefined : v),
    nonEmptyString.optional(),
  ),
});

const CreditEntrySchema = z.object({
  role: nonEmptyString,
  entities: z.array(CreditEntitySchema).nonempty(),
});

export const CreditsSchema = z.strictObject({
  credits: z.array(CreditEntrySchema).default([]),
});

export type Credits = z.infer<typeof CreditsSchema>;
