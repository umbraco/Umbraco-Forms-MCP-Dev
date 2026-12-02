import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import queryAnalyticsOriginsTool from "../post/query-analytics-origins.js";
import { FormBuilder } from "../../form/__tests__/helpers/form-builder.js";
import { FormTestHelper } from "../../form/__tests__/helpers/form-test-helper.js";

// The API requires startDate/endDate even though the tool schema documents
// them as optional. A short fixed window keeps the test deterministic.
const TEST_START_DATE = "2026-08-20T00:00:00+00:00";
const TEST_END_DATE = "2026-08-26T00:00:00+00:00";
const TEST_FORM_NAME = "_Test Analytics Origins Form";

describe("query-analytics-origins", () => {
  setupTestEnvironment();

  let form: FormBuilder;

  beforeAll(async () => {
    form = await new FormBuilder().withName(TEST_FORM_NAME).create();
  });

  afterAll(async () => {
    await FormTestHelper.cleanup(TEST_FORM_NAME);
  });

  // The origins query is one form's submissions over time, per page: it needs
  // a formId, and its dimension must be date, week or month.
  it("should return a form's submission origins over time using default metrics and dimensions", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await queryAnalyticsOriginsTool.handler(
      {
        formId: form.getId(),
        filter: undefined,
        startDate: TEST_START_DATE,
        endDate: TEST_END_DATE,
        timeZone: undefined,
        sort: undefined,
        metrics: ["entries"],
        dimensions: ["date"],
        ascending: true,
        page: 1,
        pageSize: 50,
        includeSubpages: true,
      },
      context,
    );

    expect(result.isError).toBeFalsy();
    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should bucket by week or month", async () => {
    const context = createMockRequestHandlerExtra();

    for (const dimension of ["week", "month"] as const) {
      const result = await queryAnalyticsOriginsTool.handler(
        {
          formId: form.getId(),
          filter: undefined,
          startDate: TEST_START_DATE,
          endDate: TEST_END_DATE,
          timeZone: undefined,
          sort: undefined,
          metrics: ["entries"],
          dimensions: [dimension],
          ascending: true,
          page: 1,
          pageSize: 50,
          includeSubpages: true,
        },
        context,
      );

      expect(result.isError).toBeFalsy();
      expect((result.structuredContent as { columns: string[] }).columns[0]).toBe(dimension);
    }
  });
});
