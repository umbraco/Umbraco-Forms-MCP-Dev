import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  getStructuredContent,
  validateErrorResult,
  FormBuilder,
} from "./setup.js";
import updateFormTool from "../put/update-form.js";
import getFormByIdTool from "../get/get-form-by-id.js";
import type { FormDesign } from "../../../api/generated/umbracoFormsManagementApi.js";

const TEST_NAME = "_Test Update Form";
const TEST_NAME_RENAMED = "_Test Update Form Renamed";

// Designs read back with get-form-by-id are sent straight to update-form, so
// type them as that tool's input rather than as the generated FormDesign
// (whose nullable prevalue captions the tool's input schema does not accept).
type UpdateFormInput = Parameters<typeof updateFormTool.handler>[0];

describe("update-form", () => {
  setupTestEnvironment();

  let builder: FormBuilder;

  afterEach(async () => {
    if (builder) await builder.delete();
  });

  it("should replace the form design with a renamed version", async () => {
    const context = createMockRequestHandlerExtra();
    builder = await new FormBuilder().withName(TEST_NAME).create();

    const getResult = await getFormByIdTool.handler(
      { id: builder.getId(), applyDictionaryTranslations: undefined },
      context,
    );
    const design = getStructuredContent(getResult) as UpdateFormInput;

    const result = await updateFormTool.handler(
      { ...design, name: TEST_NAME_RENAMED },
      context,
    );

    expect(createSnapshotResult(result, builder.getId())).toMatchSnapshot();

    const verifyResult = await getFormByIdTool.handler(
      { id: builder.getId(), applyDictionaryTranslations: undefined },
      context,
    );
    const verified = getStructuredContent(verifyResult) as unknown as FormDesign;
    expect(verified.name).toBe(TEST_NAME_RENAMED);
  });

  it("should refuse a design read before someone else saved the form", async () => {
    // Forms 17.6 / 18.2 hand out a concurrencyToken with the design and reject a
    // save carrying one that is no longer current, rather than silently
    // overwriting the other change.
    const context = createMockRequestHandlerExtra();
    builder = await new FormBuilder().withName(TEST_NAME).create();
    const stale = getStructuredContent(
      await getFormByIdTool.handler({ id: builder.getId(), applyDictionaryTranslations: undefined }, context),
    ) as UpdateFormInput;
    expect(stale.concurrencyToken).toBeTruthy();

    await updateFormTool.handler({ ...stale, name: TEST_NAME_RENAMED }, context);
    const result = await updateFormTool.handler({ ...stale, name: `${TEST_NAME} Overwrite` }, context);

    expect(result.isError).toBe(true);
    expect(validateErrorResult(result)).toMatchObject({ status: 409 });
    const current = getStructuredContent(
      await getFormByIdTool.handler({ id: builder.getId(), applyDictionaryTranslations: undefined }, context),
    ) as unknown as FormDesign;
    expect(current.name).toBe(TEST_NAME_RENAMED);
  });

  it("should return an error for a non-existent form id", async () => {
    const context = createMockRequestHandlerExtra();
    builder = await new FormBuilder().withName(TEST_NAME).create();

    const getResult = await getFormByIdTool.handler(
      { id: builder.getId(), applyDictionaryTranslations: undefined },
      context,
    );
    const design = getStructuredContent(getResult) as UpdateFormInput;

    const result = await updateFormTool.handler(
      { ...design, id: "00000000-0000-0000-0000-000000000000" },
      context,
    );

    expect(result.isError).toBe(true);
  });
});
