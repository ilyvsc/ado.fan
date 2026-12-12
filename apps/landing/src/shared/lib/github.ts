import { z } from "astro/zod";

export interface GitHubRepoStats {
  stars: number;
  forks: number;
  openIssuesAndPullRequests: number;
  updatedAt: string | null;
}

export interface GitHubContributor {
  login: string;
  avatarUrl: string;
  profileUrl: string;
  contributions: number;
}

export interface GitHubData {
  stats: GitHubRepoStats | null;
  contributors: Array<GitHubContributor>;
}

const GITHUB_REPO_URL = "https://github.com/ilyvsc/ado.fan";
const GITHUB_REPO_API_URL = "https://api.github.com/repos/ilyvsc/ado.fan";
const REQUEST_TIMEOUT_MS = 10_000;

export const githubLinks = {
  repository: GITHUB_REPO_URL,
  stars: `${GITHUB_REPO_URL}/stargazers`,
  forks: `${GITHUB_REPO_URL}/forks`,
  issues: `${GITHUB_REPO_URL}/issues`,
  license: `${GITHUB_REPO_URL}/blob/develop/LICENSE`,
  commits: `${GITHUB_REPO_URL}/commits/develop`,
} as const;

const repositorySchema = z.object({
  stargazers_count: z.number().default(0),
  forks_count: z.number().default(0),
  open_issues_count: z.number().default(0),
  updated_at: z.string().nullish(),
});

const contributorSchema = z.object({
  login: z.string().min(1),
  avatar_url: z.string().min(1),
  html_url: z.string().min(1),
  contributions: z.number().default(0),
});

async function fetchGitHubJson<T>(
  url: string,
  schema: z.ZodType<T>,
  fetchImpl: typeof fetch,
): Promise<T | null> {
  try {
    const response = await fetchImpl(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    return schema.safeParse(await response.json()).data ?? null;
  } catch {
    return null;
  }
}

async function getRepositoryStats(
  fetchImpl: typeof fetch,
): Promise<GitHubRepoStats | null> {
  const repository = await fetchGitHubJson(
    GITHUB_REPO_API_URL,
    repositorySchema,
    fetchImpl,
  );

  if (!repository) {
    return null;
  }

  return {
    stars: repository.stargazers_count,
    forks: repository.forks_count,
    openIssuesAndPullRequests: repository.open_issues_count,
    updatedAt: z.iso.datetime().safeParse(repository.updated_at).data ?? null,
  };
}

async function getRepositoryContributors(
  fetchImpl: typeof fetch,
): Promise<Array<GitHubContributor>> {
  const entries = await fetchGitHubJson(
    `${GITHUB_REPO_API_URL}/contributors?per_page=6`,
    z.array(z.unknown()),
    fetchImpl,
  );

  return (entries ?? []).flatMap((entry) => {
    const { data } = contributorSchema.safeParse(entry);
    if (!data) {
      return [];
    }

    return [
      {
        login: data.login,
        avatarUrl: data.avatar_url,
        profileUrl: data.html_url,
        contributions: data.contributions,
      },
    ];
  });
}

export async function getGitHubFooterData(
  fetchImpl: typeof fetch = fetch,
): Promise<GitHubData> {
  const [stats, contributors] = await Promise.all([
    getRepositoryStats(fetchImpl),
    getRepositoryContributors(fetchImpl),
  ]);

  return { stats, contributors };
}

let buildData: Promise<GitHubData> | undefined;

export function getBuildGitHubData(fetchImpl: typeof fetch = fetch): Promise<GitHubData> {
  buildData ??= getGitHubFooterData(fetchImpl);
  return buildData;
}
