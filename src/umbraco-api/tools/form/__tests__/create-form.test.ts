import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  getStructuredContent,
  FormTestHelper,
} from "./setup.js";
import createFormTool from "../post/create-form.js";
import getFormScaffoldTool from "../get/get-form-scaffold.js";

const TEST_NAME = "_Test Create Form";

// The scaffold is fed straight back into create-form, so type it as that
// tool's input rather than as the generated FormDesign (whose nullable
// prevalue captions the tool's input schema does not accept).
type CreateFormInput = Parameters<typeof createFormTool.handler>[0];

describe("create-form", () => {
  setupTestEnvironment();

  afterEach(async () => {
    await FormTestHelper.cleanup(TEST_NAME);
  });

  it("should create a form from a scaffolded design", async () => {
    const context = createMockRequestHandlerExtra();

    // create-form generates any GUIDs that are left out, but a scaffold is
    // still a valid starting point — this covers the full-design path.
    const scaffoldResult = await getFormScaffoldTool.handler(context);
    const scaffold = getStructuredContent(scaffoldResult) as CreateFormInput;

    const design = { ...scaffold, name: TEST_NAME };

    const result = await createFormTool.handler(design, context);

    const data = getStructuredContent(result) as { success: boolean; id: string };
    expect(data.success).toBe(true);
    expect(data.id).toBe(design.id);

    expect(createSnapshotResult(result, design.id)).toMatchSnapshot();

    const found = await FormTestHelper.findByName(TEST_NAME);
    expect(found).toBeDefined();
    expect(found?.id).toBe(design.id);
  });

  it("should return an error when creating a form with a duplicate id", async () => {
    const context = createMockRequestHandlerExtra();

    const scaffoldResult = await getFormScaffoldTool.handler(context);
    const scaffold = getStructuredContent(scaffoldResult) as CreateFormInput;
    const design = { ...scaffold, name: TEST_NAME };

    await createFormTool.handler(design, context);
    const result = await createFormTool.handler(design, context);

    expect(result.isError).toBe(true);
  });
});
