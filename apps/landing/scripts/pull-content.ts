import { existsSync } from "node:fs";
import { join } from "node:path";

type Env = NodeJS.ProcessEnv;

export const contentDir = join(import.meta.dir, "..", "..", "..", "content");

function authEnv(token: string): Env {
  const basic = btoa(`x-access-token:${token}`);
  return {
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "http.https://github.com/.extraheader",
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basic}`,
  };
}

export function contentGit(env: Env) {
  const repo = env.CONTENT_REPO || "ilyvsc/ado-fan-fixtures";
  const token = env.CONTENT_TOKEN;
  return {
    url: token ? `https://github.com/${repo}.git` : `git@github.com:${repo}.git`,
    branch: env.CONTENT_BRANCH || "main",
    env: token ? authEnv(token) : {},
  };
}

if (import.meta.main) {
  const { url, branch, env } = contentGit(process.env);
  const cmd = existsSync(join(contentDir, ".git"))
    ? ["git", "-C", contentDir, "pull", "--ff-only"]
    : ["git", "clone", "--depth", "1", "--branch", branch, url, contentDir];
  const { exitCode } = Bun.spawnSync({
    cmd,
    env: { ...process.env, ...env },
    stdio: ["inherit", "inherit", "inherit"],
  });
  process.exit(exitCode ?? 1);
}
