/**
 * Query Analytics Origins Tool
 *
 * Runs an origins analytics query — which pages/URLs form submissions came
 * from, typically broken down per page. Use query-analytics-origins-overview
 * instead for a coarser, summarized view of origins.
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
  METRIC_VALUES,
  METRICS_SUMMARY,
  withMappedAnalyticsRows,
} from "../shared/analytics-query.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

// The origins query is one form's submissions over time, per page: the server
// requires a formId (it fails with a 500 without one) and accepts exactly one
// time dimension; each row also carries the page name.
const inputSchema = {
  ...analyticsCommonInputShape,
  formId: z
    .uuid()
    .describe("The form to report on, by its id. Required: origins are reported for one form at a time."),
  metrics: z
    .array(z.enum(METRIC_VALUES))
    .default(["entries"])
    .describe(`Metrics to include as columns. Available: ${METRICS_SUMMARY}.`),
  dimensions: z
    .array(z.enum(["date", "week", "month"]))
    .length(1)
    .default(["date"])
    .describe(
      "The time bucket for the series: exactly one of date (calendar day), week or month. Each row is one bucket for one page, with the page name included. Defaults to date.",
    ),
  sort: z
    .enum(COLUMN_VALUES)
    .optional()
    .describe("Column to sort rows by. Omit for the API's default ordering."),
};

const outputSchema = analyticsQueryResultSchema;

const QueryAnalyticsOriginsTool = {
  name: "query-analytics-origins",
  description:
    "Gets a time series of where one form's submissions originated from — for each day, week or " +
    "month, the pages the form was submitted from and how many entries each contributed. Requires " +
    "the form's id. Read-only: this only queries existing submission data, it does not create or " +
    "change anything. Use query-analytics-origins-overview instead for one total per page over the " +
    "whole date range.",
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

    return executeGetApiCall<ReturnType<ApiClient["postAnalyticsOrigins"]>, ApiClient>(
      withMappedAnalyticsRows((client) => client.postAnalyticsOrigins(payload, CAPTURE_RAW_HTTP_RESPONSE)),
    );
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(
  withFormsFeature(
    "analytics",
    QueryAnalyticsOriginsTool,
    "search-records and get-record-metadata report submissions on every version.",
  ),
);
