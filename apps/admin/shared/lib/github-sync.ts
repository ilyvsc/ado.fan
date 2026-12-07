// Server-only: reads GITHUB_SYNC_TOKEN. Only imported by server actions and the cron route.
import { z } from "zod";

import type { FixtureFile } from "@/db/export/serialize-fixtures";

const GITHUB_API_VERSION = "2026-03-10";

// Server actions run serially per browser tab, so a hung GitHub call would
// silently freeze every other action until it resolves.
const GITHUB_TIMEOUT_MS = 15_000;

interface SyncConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  base: string;
}

export function getSyncConfig(): SyncConfig {
  const token = process.env.GITHUB_SYNC_TOKEN;
  const repo = process.env.GITHUB_SYNC_REPO; // "owner/repo"

  if (!token || !repo) {
    throw new Error("GITHUB_SYNC_TOKEN and GITHUB_SYNC_REPO must be set.");
  }

  const [owner, name] = repo.split("/");
  if (!owner || !name) {
    throw new Error(`Invalid GITHUB_SYNC_REPO: ${repo}`);
  }

  return {
    token,
    owner,
    repo: name,
    branch: process.env.GITHUB_SYNC_BRANCH ?? "content",
    base: process.env.GITHUB_SYNC_BASE ?? "develop",
  };
}

async function githubRequest<Schema extends z.ZodType>(
  config: SyncConfig,
  path: string,
  schema: Schema,
  init?: { method?: string; body?: string },
): Promise<{ status: number; data: z.infer<Schema> | null }> {
  const response = await fetch(
    `https://api.github.com/repos/${config.owner}/${config.repo}${path}`,
    {
      method: init?.method,
      body: init?.body,
      headers: {
        Authorization: `Bearer ${config.token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": GITHUB_API_VERSION,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    },
  );
  if (response.status === 204) {
    return { status: response.status, data: null };
  }
  const parsed = schema.safeParse(await response.json());
  return { status: response.status, data: parsed.success ? parsed.data : null };
}

function assertSuccess(status: number, step: string) {
  if (status < 200 || status >= 300) {
    throw new Error(`GitHub ${step} failed (${status}).`);
  }
}

type GraphqlVariableValue =
  | string
  | number
  | boolean
  | null
  | ReadonlyArray<GraphqlVariableValue>
  | { readonly [key: string]: GraphqlVariableValue };

const GraphqlEnvelopeSchema = z.object({
  data: z.unknown().optional(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

async function githubGraphql<Schema extends z.ZodType>(
  config: SyncConfig,
  query: string,
  variables: Record<string, GraphqlVariableValue>,
  schema: Schema,
): Promise<z.infer<Schema>> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    body: JSON.stringify({ query, variables }),
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });

  const envelope = GraphqlEnvelopeSchema.safeParse(await response.json());
  const errors = envelope.success ? envelope.data.errors : undefined;
  const payload = schema.safeParse(envelope.success ? envelope.data.data : undefined);
  if (!response.ok || errors?.length || !payload.success) {
    const reason = errors?.[0]?.message ?? `status ${response.status}`;
    throw new Error(`GitHub GraphQL request failed: ${reason}`);
  }
  return payload.data;
}

const ShaObjectSchema = z.object({ object: z.object({ sha: z.string() }) });

// Returns the head sha of the content branch, creating the branch from base if missing.
async function ensureContentBranch(config: SyncConfig): Promise<string> {
  const contentRef = await githubRequest(
    config,
    `/git/ref/heads/${config.branch}`,
    ShaObjectSchema.partial(),
  );
  const contentSha = contentRef.data?.object?.sha;
  if (contentRef.status === 200 && contentSha) {
    return contentSha;
  }

  const baseRef = await githubRequest(
    config,
    `/git/ref/heads/${config.base}`,
    ShaObjectSchema,
  );
  const baseSha = baseRef.data?.object.sha;
  if (baseRef.status !== 200 || !baseSha) {
    throw new Error(`Base branch ${config.base} not found.`);
  }

  const createdRef = await githubRequest(config, "/git/refs", z.unknown(), {
    method: "POST",
    body: JSON.stringify({
      ref: `refs/heads/${config.branch}`,
      sha: baseSha,
    }),
  });

  assertSuccess(createdRef.status, `branch ${config.branch} creation`);
  return baseSha;
}

export interface CommitResult {
  sha: string;
  url: string;
}

export async function commitFixtureFiles(
  files: Array<FixtureFile>,
  message: string,
  coAuthors: Array<string> = [],
): Promise<CommitResult> {
  if (!files.length) {
    throw new Error("No files to commit.");
  }
  const config = getSyncConfig();
  const headSha = await ensureContentBranch(config);

  const coAuthorTrailers = coAuthors
    .map((coAuthor) => `Co-Authored-By: ${coAuthor}`)
    .join("\n");

  const result = await githubGraphql(
    config,
    `
    mutation CreateContentCommit($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) {
        commit {
          oid
          url
        }
      }
    }
  `,
    {
      input: {
        branch: {
          repositoryNameWithOwner: `${config.owner}/${config.repo}`,
          branchName: config.branch,
        },
        expectedHeadOid: headSha,
        message: {
          headline: message,
          ...(coAuthorTrailers && { body: coAuthorTrailers }),
        },
        fileChanges: {
          additions: files.map((file) => ({
            path: file.path,
            contents: Buffer.from(file.content, "utf8").toString("base64"),
          })),
        },
      },
    },
    z.object({
      createCommitOnBranch: z
        .object({
          commit: z.object({ oid: z.string(), url: z.string() }).nullable().catch(null),
        })
        .nullable()
        .catch(null),
    }),
  );

  const commit = result.createCommitOnBranch?.commit;
  if (!commit) {
    throw new Error("GitHub did not return the created commit.");
  }
  return { sha: commit.oid, url: commit.url };
}

const COMMIT_SHA = /^[0-9a-f]{40}$/;

// Cross-check stored commit shas against the remote repo (admin -> GitHub
// direction). One aliased GraphQL query covers every sha in a single call.
export async function verifyCommits(shas: Array<string>): Promise<Map<string, boolean>> {
  const validShas = shas.filter((sha) => COMMIT_SHA.test(sha));
  if (!validShas.length) {
    return new Map();
  }
  const config = getSyncConfig();

  const aliasedLookups = validShas
    .map((sha, index) => `commit${index}: object(oid: "${sha}") { oid }`)
    .join("\n");
  const data = await githubGraphql(
    config,
    `query VerifyCommits($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        ${aliasedLookups}
      }
    }`,
    { owner: config.owner, name: config.repo },
    z.object({
      repository: z
        .record(z.string(), z.object({ oid: z.string() }).nullable().catch(null))
        .nullable()
        .catch(null),
    }),
  );

  return new Map(
    validShas.map((sha, index) => [
      sha,
      data.repository?.[`commit${index}`]?.oid === sha,
    ]),
  );
}

// Open a PR content -> base, or return the existing open one. Null if there is
// no diff. With commentOnExisting, an already-open PR gets the body as a new
// comment so every sync's attribution stays on record.
export async function ensureContentPr(
  body: string,
  commentOnExisting = false,
): Promise<string | null> {
  const config = getSyncConfig();

  const openPullRequests = await githubRequest(
    config,
    `/pulls?state=open&head=${config.owner}:${config.branch}&base=${config.base}`,
    z.array(z.object({ html_url: z.string(), number: z.number() })),
  );
  const existingPullRequest = openPullRequests.data?.[0];
  if (openPullRequests.status === 200 && existingPullRequest) {
    if (commentOnExisting) {
      const comment = await githubRequest(
        config,
        `/issues/${existingPullRequest.number}/comments`,
        z.unknown(),
        { method: "POST", body: JSON.stringify({ body }) },
      );
      assertSuccess(comment.status, "PR comment creation");
    }
    return existingPullRequest.html_url;
  }

  const createdPr = await githubRequest(
    config,
    "/pulls",
    z.object({ html_url: z.string().optional() }),
    {
      method: "POST",
      body: JSON.stringify({
        title: "content: sync admin edits to fixtures",
        head: config.branch,
        base: config.base,
        body,
      }),
    },
  );
  return createdPr.data?.html_url ?? null;
}

export interface ContentPrInfo {
  url: string;
  number: number;
  title: string;
  state: "open" | "merged" | "closed";
  updatedAt: string;
}

// Most recent PR from the content branch, open or already resolved, for
// display purposes. Independent of ensureContentPr's open-only lookup.
export async function getLatestContentPr(): Promise<ContentPrInfo | null> {
  const config = getSyncConfig();
  const pulls = await githubRequest(
    config,
    `/pulls?state=all&head=${config.owner}:${config.branch}&base=${config.base}&sort=updated&direction=desc&per_page=1`,
    z.array(
      z.object({
        html_url: z.string(),
        number: z.number(),
        title: z.string(),
        state: z.enum(["open", "closed"]),
        merged_at: z.string().nullable(),
        updated_at: z.string(),
      }),
    ),
  );
  const pr = pulls.data?.[0];
  if (pulls.status !== 200 || !pr) {
    return null;
  }

  return {
    url: pr.html_url,
    number: pr.number,
    title: pr.title,
    state: pr.merged_at ? "merged" : pr.state,
    updatedAt: pr.updated_at,
  };
}
