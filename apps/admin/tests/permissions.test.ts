import { expect, test } from "bun:test";

import {
  can,
  effectiveLevels,
  isInviteRole,
  isLevel,
  isResource,
  isRole,
  parseInvitePermissions,
  resolveRole,
  RESOURCES,
} from "../admin/lib/permissions";

test("isRole accepts only the three roles", () => {
  expect(["superadmin", "admin", "contributor"].every(isRole)).toBe(true);
  expect(isRole("owner")).toBe(false);
  expect(isRole("")).toBe(false);
  expect(isRole(null)).toBe(false);
  expect(isRole(undefined)).toBe(false);
});

test("isInviteRole excludes superadmin", () => {
  expect(isInviteRole("admin")).toBe(true);
  expect(isInviteRole("contributor")).toBe(true);
  expect(isInviteRole("superadmin")).toBe(false);
  expect(isInviteRole("Admin")).toBe(false);
});

test("isLevel and isResource reject unknown strings", () => {
  expect(["none", "read", "write"].every(isLevel)).toBe(true);
  expect(isLevel("admin")).toBe(false);
  expect(RESOURCES.every(isResource)).toBe(true);
  expect(isResource("sessions")).toBe(false);
  expect(isResource("toString")).toBe(false);
});

test("resolveRole falls back to contributor, the baseline an unknown role already got", () => {
  expect(resolveRole("admin")).toBe("admin");
  expect(resolveRole("superadmin")).toBe("superadmin");
  expect(resolveRole(null)).toBe("contributor");
  expect(resolveRole(undefined)).toBe("contributor");
  expect(resolveRole("root")).toBe("contributor");
  expect(can(resolveRole("root"), [], "songs", "write")).toBe(false);
  expect(can(resolveRole("root"), [], "songs", "read")).toBe(true);
  expect(can(resolveRole("root"), [], "members", "read")).toBe(false);
});

test("effectiveLevels covers every resource and applies overrides", () => {
  expect(effectiveLevels("superadmin", [])).toEqual({
    songs: "write",
    albums: "write",
    externalLinks: "write",
    members: "write",
    roles: "write",
  });
  expect(effectiveLevels("admin", [])).toEqual({
    songs: "write",
    albums: "write",
    externalLinks: "write",
    members: "read",
    roles: "read",
  });
  expect(
    effectiveLevels("contributor", [
      { resource: "songs", level: "write" },
      { resource: "albums", level: "none" },
    ]),
  ).toEqual({
    songs: "write",
    albums: "none",
    externalLinks: "read",
    members: "none",
    roles: "none",
  });
  expect(Object.keys(effectiveLevels("admin", [])).toSorted()).toEqual(
    [...RESOURCES].toSorted(),
  );
});

test("parseInvitePermissions keeps valid levels per resource and drops the rest", () => {
  expect(parseInvitePermissions(null)).toEqual({});
  expect(parseInvitePermissions("write")).toEqual({});
  expect(parseInvitePermissions(["songs", "write"])).toEqual({});
  expect(parseInvitePermissions({})).toEqual({});
  expect(parseInvitePermissions({ songs: "write", albums: "read" })).toEqual({
    songs: "write",
    albums: "read",
  });
  expect(
    parseInvitePermissions({ songs: "write", albums: "root", externalLinks: 3 }),
  ).toEqual({ songs: "write" });
  expect(parseInvitePermissions({ sessions: "write", songs: "none" })).toEqual({
    songs: "none",
  });
});
