"use server";

import type {
  ContentEntityType,
  LastChange,
  PendingPreview,
  RecentChange,
} from "@/db/queries/admin/changes";
import type { RequeueRun, SyncRun } from "@/db/sync";

import { requireResource, requireSuperadmin } from "@/admin/auth/guard";
import {
  getLastChange,
  getPendingPreview,
  getRecentChanges,
} from "@/db/queries/admin/changes";
import { requeueMissingCommits, runSync } from "@/db/sync";

export async function getEntityLastChange(
  entity: ContentEntityType,
  id: string,
): Promise<LastChange | null> {
  await requireResource(entity === "song" ? "songs" : "albums", "read");
  return getLastChange(entity, id);
}

export async function listRecentChanges(): Promise<Array<RecentChange>> {
  await requireResource("songs", "read");
  return getRecentChanges();
}

export async function listPendingSync(): Promise<Array<PendingPreview>> {
  await requireSuperadmin();
  return getPendingPreview();
}

export async function syncPendingToGithub(): Promise<SyncRun> {
  await requireSuperadmin();
  return runSync();
}

export async function requeueUnverifiedChanges(): Promise<RequeueRun> {
  await requireSuperadmin();
  return requeueMissingCommits();
}
