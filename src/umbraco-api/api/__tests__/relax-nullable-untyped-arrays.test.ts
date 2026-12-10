/**
 * Forms 19's analytics result has `totals: { type: ["null", "array"] }` with no
 * `items`. The SDK's relaxUntypedArrays only matches `type: "array"`, so without
 * this transformer orval emits `zod.array()` with no argument, which doesn't
 * compile. These pin the transformer and check the generated zod reflects it.
 */

import { relaxNullableUntypedArrays } from "../relax-nullable-untyped-arrays.js";
import { postAnalyticsSubmissionsResponse } from "../generated/umbracoFormsManagementApi.zod.js";

describe("relaxNullableUntypedArrays", () => {
  it("should give a nullable array without items an open item schema", () => {
    const spec = {
      components: { schemas: { Result: { properties: { totals: { type: ["null", "array"] } } } } },
    };

    relaxNullableUntypedArrays(spec);

    expect(spec.components.schemas.Result.properties.totals).toEqual({ type: ["null", "array"], items: {} });
  });

  it("should reach nested schemas", () => {
    const spec = {
      components: {
        schemas: { Outer: { properties: { inner: { properties: { rows: { type: ["array", "null"] } } } } } },
      },
    };

    relaxNullableUntypedArrays(spec);

    expect(spec.components.schemas.Outer.properties.inner.properties.rows).toEqual({ type: ["array", "null"], items: {} });
  });

  it("should leave typed arrays, plain arrays and non-arrays alone", () => {
    const typed = { type: ["null", "array"], items: { type: "string" } };
    const plain = { type: "array" };
    const other = { type: ["null", "string"] };
    const spec = { components: { schemas: { S: { properties: { typed, plain, other } } } } };

    relaxNullableUntypedArrays(spec);

    expect(typed).toEqual({ type: ["null", "array"], items: { type: "string" } });
    expect(plain).toEqual({ type: "array" });
    expect(other).toEqual({ type: ["null", "string"] });
  });

  it("should leave a spec without components alone", () => {
    expect(relaxNullableUntypedArrays({ openapi: "3.1.0" })).toEqual({ openapi: "3.1.0" });
  });

  it("should generate an analytics result that accepts totals rows of any shape", () => {
    const base = {
      columns: ["formName", "entries"],
      currentPage: 1,
      rows: [],
      rowsPerPage: 10,
      totalRows: 0,
      totalPages: 0,
      fromRow: 0,
      toRow: 0,
      uniqueMembers: 0,
    };
    for (const totals of [[{ entries: 3 }], [], null, undefined]) {
      expect(postAnalyticsSubmissionsResponse.safeParse({ ...base, totals }).success).toBe(true);
    }
  });
});
