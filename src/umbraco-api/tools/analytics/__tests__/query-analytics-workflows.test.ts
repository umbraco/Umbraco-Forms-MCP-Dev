import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import queryAnalyticsWorkflowsTool from "../post/query-analytics-workflows.js";
import { FormBuilder } from "../../form/__tests__/helpers/form-builder.js";
import { FormTestHelper } from "../../form/__tests__/helpers/form-test-helper.js";

// The API requires startDate/endDate even though the tool schema documents
// them as optional. A short fixed window keeps the test deterministic.
const TEST_START_DATE = "2026-08-20T00:00:00+00:00";
const TEST_END_DATE = "2026-08-26T00:00:00+00:00";

describe("query-analytics-workflows", () => {
  setupTestEnvironment();

  // The server answers only for one form: it requires a formId.
  let form: FormBuilder;

  beforeAll(async () => {
    form = await new FormBuilder().withName("_Test Analytics Workflows Form").create();
  });

  afterAll(async () => {
    await FormTestHelper.cleanup("_Test Analytics Workflows Form");
  });

  it("should return workflow run analytics using default metrics and dimensions", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await queryAnalyticsWorkflowsTool.handler(
      {
        formId: form.getId(),
        filter: undefined,
        startDate: TEST_START_DATE,
        endDate: TEST_END_DATE,
        timeZone: undefined,
        sort: undefined,
        metrics: ["triggered", "success", "failures"],
        dimensions: ["workflowId", "workflowName"],
        ascending: true,
        page: 1,
        pageSize: 50,
        includeSubpages: true,
      },
      context,
    );

    expect(result.isError).toBeFalsy();
    // Each row names the form's workflow by id, and the form is new on every
    // run, so the id is normalised like the SDK normalises other ids.
    const snapshot = createSnapshotResult(result);
    for (const row of snapshot.structuredContent.rows as { workflowId?: string }[]) {
      if (row.workflowId) row.workflowId = "00000000-0000-0000-0000-000000000000";
    }
    expect(snapshot).toMatchSnapshot();
  });
});
