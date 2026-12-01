/**
 * Query Analytics Origins Overview Tool
 *
 * Runs a summarized origins analytics query — a condensed view of which
 * pages/sources form submissions came from. Use query-analytics-origins
 * instead when you need the full per-page/per-URL breakdown.
 */
import {
  withStandardDecorators,
  executeGetApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import { z } from "zod";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  analyticsCommonInputShape,
  analyticsQueryResultSchema,
  buildAnalyticsQueryPayload,
  COLUMN_VALUES,
  withMappedAnalyticsRows,
} from "../shared/analytics-query.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

// The origins overview is one form's totals per page: the server requires a
// formId ("A form identifier is required for the origins overview."), groups
// only by the page dimensions and supports only these metrics.
const OVERVIEW_METRICS = ["entries", "uniqueMembers", "pageId", "pageName"] as const;
const OVERVIEW_DIMENSIONS = ["pageId", "pageName", "pageUrl"] as const;

const inputSchema = {
  ...analyticsCommonInputShape,
  formId: z
    .uuid()
    .describe("The form to report on, by its id. Required: origins are reported for one form at a time."),
  metrics: z
    .array(z.enum(OVERVIEW_METRICS))
    .default(["entries"])
    .describe(
      "Metrics to include as columns: entries (submission count), uniqueMembers, pageId, pageName. Defaults to entries.",
    ),
  dimensions: z
    .array(z.enum(OVERVIEW_DIMENSIONS))
    .default(["pageId", "pageName", "pageUrl"])
    .describe(
      "Dimensions to group rows by (one row per unique combination): pageId, pageName, pageUrl. Defaults to one row per page the form was submitted from.",
    ),
  sort: z
    .enum(COLUMN_VALUES)
    .optional()
    .describe("Column to sort rows by. Omit for the API's default ordering."),
};

const outputSchema = analyticsQueryResultSchema;

const QueryAnalyticsOriginsOverviewTool = {
  name: "query-analytics-origins-overview",
  description:
    "Gets a summary of where one form's submissions originated from — one row per page/URL the " +
    "form was submitted from, with its total entries over the date range. Requires the form's id. " +
    "Read-only: this only queries existing submission data, it does not create or change anything. " +
    "Use query-analytics-origins instead for the same origins as a series over days, weeks or " +
    "months.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({
    formId,
    filter,
    startDate,
    endDate,
    timeZone,
    metrics,
    dimensions,
    sort,
    ascending,
    page,
    pageSize,
    includeSubpages,
  }) => {
    const payload = buildAnalyticsQueryPayload({
      formId,
      filter,
      startDate,
      endDate,
      timeZone,
      metrics,
      dimensions,
      sort,
      ascending,
      page,
      pageSize,
      includeSubpages,
    });

    return executeGetApiCall<
      ReturnType<ApiClient["postAnalyticsOriginsOverview"]>,
      ApiClient
    >(withMappedAnalyticsRows((client) => client.postAnalyticsOriginsOverview(payload, CAPTURE_RAW_HTTP_RESPONSE)));
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(
  withFormsFeature(
    "analytics",
    QueryAnalyticsOriginsOverviewTool,
    "search-records and get-record-metadata report submissions on every version.",
  ),
);
