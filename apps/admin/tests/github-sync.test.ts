import { afterEach, beforeEach, expect, test } from "bun:test";

import {
  commitFixtureFiles,
  ensureContentPr,
  getLatestContentPr,
  verifyCommits,
} from "../shared/lib/github-sync";
import { isString } from "../shared/lib/guards";

interface Call {
  url: string;
  method: string;
  body: string | undefined;
}

type Responder = (call: Call) => Response;

const originalFetch = globalThis.fetch;
const originalEnv = {
  token: process.env.GITHUB_SYNC_TOKEN,
  repo: process.env.GITHUB_SYNC_REPO,
};

function stubFetch(respond: Responder): Array<Call> {
  const calls: Array<Call> = [];
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const call: Call = {
        url: new Request(input).url,
        method: init?.method ?? "GET",
        body: isString(init?.body) ? init.body : undefined,
      };
      calls.push(call);
      return respond(call);
    },
    { preconnect: fetch.preconnect },
  );
  return calls;
}

type Body = string | number | boolean | null | Array<Body> | { [key: string]: Body };

function json(value: Body, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return String(error);
  }
  return "";
}

beforeEach(() => {
  process.env.GITHUB_SYNC_TOKEN = "token";
  process.env.GITHUB_SYNC_REPO = "owner/repo";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env.GITHUB_SYNC_TOKEN = originalEnv.token;
  process.env.GITHUB_SYNC_REPO = originalEnv.repo;
});

const pull = {
  html_url: "https://github.com/owner/repo/pull/7",
  number: 7,
  title: "content: sync admin edits to fixtures",
  state: "closed",
  merged_at: "2026-01-02T00:00:00Z",
  updated_at: "2026-01-03T00:00:00Z",
};

test("getLatestContentPr reports a merged pull request", async () => {
  stubFetch(() => json([pull]));
  expect(await getLatestContentPr()).toEqual({
    url: pull.html_url,
    number: 7,
    title: pull.title,
    state: "merged",
    updatedAt: pull.updated_at,
  });
});

test("getLatestContentPr is null for an empty list, an error status or a malformed body", async () => {
  stubFetch(() => json([]));
  expect(await getLatestContentPr()).toBeNull();
  stubFetch(() => json({ message: "Not Found" }, 404));
  expect(await getLatestContentPr()).toBeNull();
  stubFetch(() => json([{ ...pull, number: "7" }]));
  expect(await getLatestContentPr()).toBeNull();
});

test("ensureContentPr returns the open pull request and comments when asked", async () => {
  const calls = stubFetch((call) =>
    call.method === "POST" ? json({}, 201) : json([pull]),
  );
  expect(await ensureContentPr("body", true)).toBe(pull.html_url);
  expect(calls.map((c) => c.method)).toEqual(["GET", "POST"]);
  expect(calls[1]?.url).toContain("/issues/7/comments");
});

test("ensureContentPr creates a pull request when none is open", async () => {
  const calls = stubFetch((call) =>
    call.method === "POST"
      ? json({ html_url: "https://example.test/pr/9" }, 201)
      : json([]),
  );
  expect(await ensureContentPr("body")).toBe("https://example.test/pr/9");
  expect(calls.map((c) => c.method)).toEqual(["GET", "POST"]);
});

test("ensureContentPr falls through to creation when the list call fails and returns null on a validation error", async () => {
  stubFetch((call) =>
    call.method === "POST"
      ? json({ message: "Validation Failed" }, 422)
      : json({ message: "Server Error" }, 500),
  );
  expect(await ensureContentPr("body")).toBeNull();
});

test("verifyCommits maps each sha to whether the remote knows it", async () => {
  const known = "a".repeat(40);
  const unknown = "b".repeat(40);
  const calls = stubFetch(() =>
    json({ data: { repository: { commit0: { oid: known }, commit1: null } } }),
  );
  const result = await verifyCommits([known, unknown, "not-a-sha"]);
  expect(result.get(known)).toBe(true);
  expect(result.get(unknown)).toBe(false);
  expect(result.has("not-a-sha")).toBe(false);
  expect(calls).toHaveLength(1);
});

test("verifyCommits throws with the GraphQL error message", async () => {
  stubFetch(() => json({ errors: [{ message: "Bad credentials" }] }, 401));
  expect(await rejection(verifyCommits(["a".repeat(40)]))).toContain(
    "GitHub GraphQL request failed: Bad credentials",
  );
});

test("verifyCommits reports the status when the error body is not JSON", async () => {
  stubFetch(() => new Response("<html>Bad gateway</html>", { status: 502 }));
  expect(await rejection(verifyCommits(["a".repeat(40)]))).toContain(
    "GitHub GraphQL request failed: status 502",
  );
});

test("verifyCommits reads a malformed repository as unverified, not as an error", async () => {
  const sha = "a".repeat(40);
  stubFetch(() => json({ data: { repository: "oops" } }));
  expect((await verifyCommits([sha])).get(sha)).toBe(false);
  stubFetch(() => json({ data: { repository: { commit0: { oid: 5 } } } }));
  expect((await verifyCommits([sha])).get(sha)).toBe(false);
});

test("commitFixtureFiles reuses the content branch head and returns the commit", async () => {
  const calls = stubFetch((call) => {
    if (call.url.endsWith("/git/ref/heads/content")) {
      return json({ object: { sha: "head-sha" } });
    }
    return json({
      data: {
        createCommitOnBranch: {
          commit: { oid: "new-oid", url: "https://example.test/c" },
        },
      },
    });
  });
  const result = await commitFixtureFiles([{ path: "a.md", content: "x" }], "msg");
  expect(result).toEqual({ sha: "new-oid", url: "https://example.test/c" });
  expect(calls).toHaveLength(2);
  expect(calls[1]?.body).toContain('"expectedHeadOid":"head-sha"');
});

test("commitFixtureFiles creates the content branch from base when it is missing", async () => {
  const calls = stubFetch((call) => {
    if (call.url.endsWith("/git/ref/heads/content")) {
      return json({ message: "Not Found" }, 404);
    }
    if (call.url.endsWith("/git/ref/heads/develop")) {
      return json({ object: { sha: "base-sha" } });
    }
    if (call.url.endsWith("/git/refs")) {
      return json({}, 201);
    }
    return json({
      data: { createCommitOnBranch: { commit: { oid: "o", url: "u" } } },
    });
  });
  await commitFixtureFiles([{ path: "a.md", content: "x" }], "msg");
  const created = calls.find((c) => c.url.endsWith("/git/refs"));
  expect(created?.body).toContain('"sha":"base-sha"');
  expect(calls.at(-1)?.body).toContain('"expectedHeadOid":"base-sha"');
});

test("commitFixtureFiles throws when the base branch is missing", async () => {
  stubFetch(() => json({ message: "Not Found" }, 404));
  expect(
    await rejection(commitFixtureFiles([{ path: "a.md", content: "x" }], "msg")),
  ).toContain("Base branch develop not found.");
});

test("commitFixtureFiles throws when GitHub returns no commit", async () => {
  stubFetch((call) =>
    call.url.endsWith("/git/ref/heads/content")
      ? json({ object: { sha: "head-sha" } })
      : json({ data: { createCommitOnBranch: { commit: { oid: 1 } } } }),
  );
  expect(
    await rejection(commitFixtureFiles([{ path: "a.md", content: "x" }], "msg")),
  ).toContain("GitHub did not return the created commit.");
});
