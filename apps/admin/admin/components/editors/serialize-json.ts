import type { Prisma } from "@/prisma/client";

function isJsonContainer(
  val: Prisma.JsonValue | undefined,
): val is Prisma.JsonObject | Prisma.JsonArray {
  return val !== null && typeof val === "object";
}

function isJsonObject(val: Prisma.JsonValue | undefined): val is Prisma.JsonObject {
  return isJsonContainer(val) && !Array.isArray(val);
}

export function serialize(val: Prisma.JsonValue, depth = 0): string {
  if (!isJsonContainer(val)) {
    return JSON.stringify(val);
  }

  const pad = "  ".repeat(depth);
  const inner = "  ".repeat(depth + 1);

  if (Array.isArray(val)) {
    if (val.length === 0) {
      return "[]";
    }
    const simple = val.every(
      (el) => isJsonObject(el) && Object.values(el).every((v) => !isJsonContainer(v)),
    );
    if (simple) {
      return `[${val.map((el) => JSON.stringify(el)).join(", ")}]`;
    }
    return `[\n${val.map((el) => `${inner}${serialize(el, depth + 1)}`).join(",\n")}\n${pad}]`;
  }

  const entries = Object.entries(val);
  if (entries.length === 0) {
    return "{}";
  }
  return `{\n${entries.map(([k, v]) => `${inner}${JSON.stringify(k)}: ${serialize(v ?? null, depth + 1)}`).join(",\n")}\n${pad}}`;
}
