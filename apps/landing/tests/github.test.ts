import { expect, test } from "bun:test";

import { getBuildGitHubData, getGitHubFooterData } from "../src/shared/lib/github";

const nothing = { stats: null, contributors: [] };

function fakeFetch(respond: (url: string) => Response | Promise<Response>): typeof fetch {
  return Object.assign(
    async (input: Parameters<typeof fetch>[0]) => respond(new Request(input).url),
    { preconnect: fetch.preconnect },
  );
}

test("a rejecting fetch gives no stats and no contributors", async () => {
  const offline = fakeFetch(() => Promise.reject(new Error("offline")));
  expect(await getGitHubFooterData(offline)).toEqual(nothing);
});

test("a rate limited response gives no stats and no contributors", async () => {
  const limited = fakeFetch(() => Response.json({}, { status: 403 }));
  expect(await getGitHubFooterData(limited)).toEqual(nothing);
});

test("maps the payloads and drops incomplete contributors", async () => {
  const profile = "https://github.com/a";
  const avatar = "https://avatars.githubusercontent.com/u/1";
  const github = fakeFetch((url) =>
    Response.json(
      url.includes("/contributors")
        ? [
            { login: "a", avatar_url: avatar, html_url: profile, contributions: 7 },
            { avatar_url: avatar, html_url: profile },
            { login: "b", html_url: profile },
            { login: "c", avatar_url: avatar },
            { login: "d", avatar_url: avatar, html_url: profile },
          ]
        : {
            stargazers_count: 12,
            forks_count: 3,
            open_issues_count: 5,
            updated_at: "2026-11-30T10:00:00Z",
          },
    ),
  );

  expect(await getGitHubFooterData(github)).toEqual({
    stats: {
      stars: 12,
      forks: 3,
      openIssuesAndPullRequests: 5,
      updatedAt: "2026-11-30T10:00:00Z",
    },
    contributors: [
      { login: "a", avatarUrl: avatar, profileUrl: profile, contributions: 7 },
      { login: "d", avatarUrl: avatar, profileUrl: profile, contributions: 0 },
    ],
  });
});

test("a successful response with a junk body never throws", async () => {
  const page = fakeFetch(() => new Response("<html></html>"));
  expect(await getGitHubFooterData(page)).toEqual(nothing);

  const junk = fakeFetch((url) =>
    Response.json(url.includes("/contributors") ? [null, 7] : { updated_at: "soon" }),
  );
  expect(await getGitHubFooterData(junk)).toEqual({
    stats: { stars: 0, forks: 0, openIssuesAndPullRequests: 0, updatedAt: null },
    contributors: [],
  });
});

test("the build asks GitHub once however many pages render the footer", async () => {
  let calls = 0;
  const counting = fakeFetch(() => {
    calls += 1;
    return Response.json({}, { status: 403 });
  });

  await Promise.all([getBuildGitHubData(counting), getBuildGitHubData(counting)]);
  await getBuildGitHubData(counting);

  expect(calls).toBe(2);
});
