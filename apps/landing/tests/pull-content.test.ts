import { expect, test } from "bun:test";
import { join } from "node:path";

import { contentDir, contentGit } from "../scripts/pull-content";

test("token adds an auth header and keeps the remote url clean", () => {
  const g = contentGit({ CONTENT_TOKEN: "t0k" });
  expect(g.url).toBe("https://github.com/ilyvsc/ado-fan-fixtures.git");
  expect(g.url).not.toContain("t0k");
  const { stdout } = Bun.spawnSync({
    cmd: ["git", "config", "--get-urlmatch", "http.extraheader", g.url],
    env: { ...process.env, ...g.env },
  });
  expect(stdout.toString().trim()).toBe(
    `AUTHORIZATION: basic ${btoa("x-access-token:t0k")}`,
  );
});
test("no token uses ssh and no extra env", () => {
  const g = contentGit({});
  expect(g.url).toBe("git@github.com:ilyvsc/ado-fan-fixtures.git");
  expect(g.env).toEqual({});
});
test("repo and branch come from the environment", () => {
  const g = contentGit({ CONTENT_REPO: "a/b", CONTENT_BRANCH: "develop" });
  expect(g.url).toBe("git@github.com:a/b.git");
  expect(g.branch).toBe("develop");
});
test("branch defaults to main", () => {
  expect(contentGit({}).branch).toBe("main");
});
test("content dir is resolved from the script, not the cwd", () => {
  const { stdout } = Bun.spawnSync({
    cmd: [
      process.execPath,
      "-e",
      `import { contentDir } from "${import.meta.dir}/../scripts/pull-content"; console.log(contentDir)`,
    ],
    cwd: "/",
  });
  const fromElsewhere = stdout.toString().trim();
  expect(fromElsewhere.endsWith("/content")).toBe(true);
  expect(fromElsewhere).toBe(contentDir);
  expect(contentDir).toBe(join(import.meta.dir, "..", "..", "..", "content"));
});
