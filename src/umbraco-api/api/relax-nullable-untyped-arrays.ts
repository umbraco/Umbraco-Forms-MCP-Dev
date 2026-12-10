/**
 * Gives nullable arrays without `items` an open item schema.
 *
 * OpenAPI 3.1 writes a nullable array as `type: ["null", "array"]`. Forms 19's
 * `AnalyticsQueryResult.totals` is one with no `items`, and the SDK's
 * `relaxUntypedArrays` only matches `type: "array"`, so orval emits
 * `zod.array()` with no argument, which doesn't compile. Same fix as the SDK's
 * for the plain case: `items: {}`, an array of anything.
 *
 * Runs before `relaxUntypedArrays` in orval.config.ts. Drop it once the SDK
 * handles type arrays itself.
 */

type Node = { type?: unknown; items?: unknown; [key: string]: unknown };

function fix(node: unknown): void {
  if (!node || typeof node !== "object") return;
  const schema = node as Node;
  if (Array.isArray(schema.type) && schema.type.includes("array") && schema.items === undefined) {
    schema.items = {};
  }
  for (const value of Object.values(schema)) {
    if (value && typeof value === "object") fix(value);
  }
}

export function relaxNullableUntypedArrays<T>(spec: T): T {
  fix((spec as { components?: { schemas?: unknown } }).components?.schemas);
  return spec;
}
