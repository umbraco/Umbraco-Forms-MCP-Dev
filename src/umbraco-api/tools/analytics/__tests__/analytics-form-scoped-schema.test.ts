/**
 * Input-schema checks for the analytics tools that report on one form. No
 * Umbraco needed.
 *
 * Both /analytics/origins and /analytics/origins-overview need a formId (the
 * first throws a 500 without one, the second answers "A form identifier is
 * required"). The origins query is a time series per page, so its dimension
 * must be date, week or month; the overview is per-page totals, grouped by
 * pageId/pageName/pageUrl with entries/uniqueMembers. Checked against
 * Umbraco Forms 19.0.0-rc1.
 */
import { z } from "zod";
import queryAnalyticsOriginsTool from "../post/query-analytics-origins.js";
import queryAnalyticsOriginsOverviewTool from "../post/query-analytics-origins-overview.js";
import queryAnalyticsWorkflowsTool from "../post/query-analytics-workflows.js";
import queryAnalyticsSubmissionsHourlyTool from "../post/query-analytics-submissions-hourly.js";

const FORM_ID = "3f2b8c1e-9a4d-4e7b-8c6a-1d2e3f4a5b6c";
const origins = z.object(queryAnalyticsOriginsTool.inputSchema);
const overview = z.object(queryAnalyticsOriginsOverviewTool.inputSchema);

describe("query-analytics-origins input", () => {
  it("should require a formId", () => {
    expect(origins.safeParse({}).success).toBe(false);
  });

  it("should default to a daily series of entries", () => {
    const parsed = origins.parse({ formId: FORM_ID });
    expect(parsed.dimensions).toEqual(["date"]);
    expect(parsed.metrics).toEqual(["entries"]);
  });

  it("should accept only one of date, week or month as the dimension", () => {
    for (const dimension of ["date", "week", "month"]) {
      expect(origins.safeParse({ formId: FORM_ID, dimensions: [dimension] }).success).toBe(true);
    }
    expect(origins.safeParse({ formId: FORM_ID, dimensions: ["pageUrl"] }).success).toBe(false);
    expect(origins.safeParse({ formId: FORM_ID, dimensions: ["date", "week"] }).success).toBe(false);
  });
});

describe("query-analytics-origins-overview input", () => {
  it("should require a formId", () => {
    expect(overview.safeParse({}).success).toBe(false);
  });

  it("should default to entries per page", () => {
    const parsed = overview.parse({ formId: FORM_ID });
    expect(parsed.dimensions).toEqual(["pageId", "pageName", "pageUrl"]);
    expect(parsed.metrics).toEqual(["entries"]);
  });

  it("should accept only the page dimensions and the metrics the overview supports", () => {
    expect(overview.safeParse({ formId: FORM_ID, dimensions: ["formName"] }).success).toBe(false);
    expect(overview.safeParse({ formId: FORM_ID, metrics: ["sources"] }).success).toBe(false);
    expect(overview.safeParse({ formId: FORM_ID, metrics: ["entries", "uniqueMembers"] }).success).toBe(true);
  });
});

// The workflows and hourly queries are also per form: without a formId the
// server answers "A form identifier is required for the workflows overview."
// and a 500 ("FormId is required for query") respectively.
describe("query-analytics-workflows and query-analytics-submissions-hourly input", () => {
  for (const tool of [queryAnalyticsWorkflowsTool, queryAnalyticsSubmissionsHourlyTool]) {
    const schema = z.object(tool.inputSchema);

    it(`${tool.name} should require a formId`, () => {
      expect(schema.safeParse({}).success).toBe(false);
      expect(schema.safeParse({ formId: FORM_ID }).success).toBe(true);
    });
  }
});
