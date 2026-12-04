import { existsSync } from "node:fs";
import { join } from "node:path";

type Env = {
  CONTENT_REPO?: string;
  CONTENT_BRANCH?: string;
  CONTENT_TOKEN?: string;
};

export const contentDir = join(import.meta.dir, "..", "content");

export function contentGit(env: Env) {
  const repo = env.CONTENT_REPO || "ilyvsc/ado-fan-fixtures";
  const token = env.CONTENT_TOKEN;
  return {
    url: token ? `https://github.com/${repo}.git` : `git@github.com:${repo}.git`,
    branch: env.CONTENT_BRANCH || "main",
    args: token
      ? ["-c", `http.extraheader=AUTHORIZATION: basic ${btoa(`x-access-token:${token}`)}`]
      : [],
  };
}

if (import.meta.main) {
  const { url, branch, args } = contentGit(process.env);
  const cmd = existsSync(join(contentDir, ".git"))
    ? ["git", ...args, "-C", contentDir, "pull", "--ff-only"]
    : ["git", ...args, "clone", "--depth", "1", "--branch", branch, url, contentDir];
  const { exitCode } = Bun.spawnSync({
    cmd,
    stdio: ["inherit", "inherit", "inherit"],
  });
  process.exit(exitCode ?? 1);
}
