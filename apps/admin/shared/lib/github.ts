import { z } from "zod";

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
const GITHUB_API_REVALIDATE_SECONDS = 3600;

export const githubLinks = {
  repository: GITHUB_REPO_URL,
  stars: `${GITHUB_REPO_URL}/stargazers`,
  forks: `${GITHUB_REPO_URL}/forks`,
  issues: `${GITHUB_REPO_URL}/issues`,
  license: `${GITHUB_REPO_URL}/blob/develop/LICENSE`,
  commits: `${GITHUB_REPO_URL}/commits/develop`,
} as const;

const RepositorySchema = z.object({
  stargazers_count: z.number().optional(),
  forks_count: z.number().optional(),
  open_issues_count: z.number().optional(),
  updated_at: z.string().nullable().optional(),
});

const ContributorsSchema = z.array(
  z.object({
    login: z.string().optional(),
    avatar_url: z.string().optional(),
    html_url: z.string().optional(),
    contributions: z.number().optional(),
  }),
);

async function fetchGitHubJson<Schema extends z.ZodType>(
  url: string,
  schema: Schema,
): Promise<z.infer<Schema> | null> {
  try {
    const response = await fetch(url, {
      next: { revalidate: GITHUB_API_REVALIDATE_SECONDS },
      headers: { Accept: "application/vnd.github+json" },
    });

    if (!response.ok) {
      return null;
    }

    const parsed = schema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function getRepositoryStats(): Promise<GitHubRepoStats | null> {
  const repository = await fetchGitHubJson(GITHUB_REPO_API_URL, RepositorySchema);

  if (!repository) {
    return null;
  }

  return {
    stars: repository.stargazers_count ?? 0,
    forks: repository.forks_count ?? 0,
    openIssuesAndPullRequests: repository.open_issues_count ?? 0,
    updatedAt: repository.updated_at ?? null,
  };
}

async function getRepositoryContributors(): Promise<Array<GitHubContributor>> {
  const contributors = await fetchGitHubJson(
    `${GITHUB_REPO_API_URL}/contributors?per_page=6`,
    ContributorsSchema,
  );

  if (!contributors) {
    return [];
  }

  return contributors.flatMap((contributor) => {
    const { login, avatar_url: avatarUrl, html_url: profileUrl } = contributor;
    if (!login || !avatarUrl || !profileUrl) {
      return [];
    }

    return [
      {
        login,
        avatarUrl,
        profileUrl,
        contributions: contributor.contributions ?? 0,
      },
    ];
  });
}

export async function getGitHubFooterData(): Promise<GitHubData> {
  const [stats, contributors] = await Promise.all([
    getRepositoryStats(),
    getRepositoryContributors(),
  ]);

  return { stats, contributors };
}
