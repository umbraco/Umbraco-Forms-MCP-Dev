import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import queryAnalyticsSubmissionsHourlyTool from "../post/query-analytics-submissions-hourly.js";
import { FormBuilder } from "../../form/__tests__/helpers/form-builder.js";
import { FormTestHelper } from "../../form/__tests__/helpers/form-test-helper.js";

// The API requires startDate/endDate even though the tool schema documents
// them as optional. A short fixed window keeps the test deterministic.
const TEST_START_DATE = "2026-08-20T00:00:00+00:00";
const TEST_END_DATE = "2026-08-26T00:00:00+00:00";

describe("query-analytics-submissions-hourly", () => {
  setupTestEnvironment();

  // The server answers only for one form: it requires a formId.
  let form: FormBuilder;

  beforeAll(async () => {
    form = await new FormBuilder().withName("_Test Analytics Hourly Form").create();
  });

  afterAll(async () => {
    await FormTestHelper.cleanup("_Test Analytics Hourly Form");
  });

  it("should return a submissions-by-hour breakdown using default metrics and dimensions", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await queryAnalyticsSubmissionsHourlyTool.handler(
      {
        formId: form.getId(),
        filter: undefined,
        startDate: TEST_START_DATE,
        endDate: TEST_END_DATE,
        timeZone: undefined,
        sort: undefined,
        metrics: ["entries"],
        dimensions: ["hour"],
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
});
