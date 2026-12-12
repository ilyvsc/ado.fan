import { z } from "zod";

import { prisma } from "@/prisma/client";

const GithubProfileSchema = z.object({
  name: z.string().nullish(),
  login: z.string().nullish(),
  avatar_url: z.string().nullish(),
});

/** Refreshes name/username/avatar from GitHub onto the linked user. */
export async function syncGithubProfile(
  userId: string,
  accessToken: string | null | undefined,
) {
  if (!accessToken) {
    return;
  }

  try {
    const response = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      return;
    }

    const parsed = GithubProfileSchema.safeParse(await response.json());
    if (!parsed.success) {
      return;
    }
    const profile = parsed.data;

    await prisma.user.update({
      where: { id: userId },
      data: {
        ...(profile.name && { name: profile.name }),
        ...(profile.login && { username: profile.login }),
        ...(profile.avatar_url && { image: profile.avatar_url }),
      },
    });
  } catch (error) {
    console.error("GitHub profile sync failed", error);
  }
}
