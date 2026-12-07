import type { Override } from "@/admin/lib/permissions";

import { isResource } from "@/admin/lib/permissions";
import { prisma } from "@/prisma/client";

/** Per-user resource permission overrides, layered on top of their role. */
export async function loadOverrides(userId: string): Promise<Array<Override>> {
  const rows = await prisma.userPermission.findMany({
    where: { userId },
    select: { resource: true, level: true },
  });
  return rows.flatMap((r) =>
    isResource(r.resource) ? [{ resource: r.resource, level: r.level }] : [],
  );
}
