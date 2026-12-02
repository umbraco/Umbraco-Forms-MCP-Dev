import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import queryAnalyticsOriginsOverviewTool from "../post/query-analytics-origins-overview.js";
import { FormBuilder } from "../../form/__tests__/helpers/form-builder.js";
import { FormTestHelper } from "../../form/__tests__/helpers/form-test-helper.js";

// The API requires startDate/endDate even though the tool schema documents
// them as optional. A short fixed window keeps the test deterministic.
const TEST_START_DATE = "2026-08-20T00:00:00+00:00";
const TEST_END_DATE = "2026-08-26T00:00:00+00:00";
const TEST_FORM_NAME = "_Test Analytics Origins Overview Form";

describe("query-analytics-origins-overview", () => {
  setupTestEnvironment();

  let form: FormBuilder;

  beforeAll(async () => {
    form = await new FormBuilder().withName(TEST_FORM_NAME).create();
  });

  afterAll(async () => {
    await FormTestHelper.cleanup(TEST_FORM_NAME);
  });

  // The origins overview is one form's totals per page: it needs a formId,
  // and groups by pageId/pageName/pageUrl.
  it("should return a form's per-page origins summary using default metrics and dimensions", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await queryAnalyticsOriginsOverviewTool.handler(
      {
        formId: form.getId(),
        filter: undefined,
        startDate: TEST_START_DATE,
        endDate: TEST_END_DATE,
        timeZone: undefined,
        sort: undefined,
        metrics: ["entries"],
        dimensions: ["pageId", "pageName", "pageUrl"],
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
