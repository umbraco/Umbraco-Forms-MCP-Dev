/**
 * The mid-line response properties must come out optional in the generated
 * schemas, or tools fail output validation on the Forms releases that predate
 * them. These pin the transformer and check the generated zod still reflects it.
 *
 * On the Umbraco 19 line no property has arrived after 19.0.0 yet, so nothing
 * is relaxed and the generated schemas require everything Forms 19.0 sends.
 * The transformer itself is still covered with an explicit property list.
 */

import { MID_LINE_PROPERTIES, relaxMidLineFields } from "../relax-mid-line-fields.js";
import {
  getFolderByIdResponse,
  getFormByFormIdRecordResponse,
  getFormByIdResponse,
  getWorkflowTypeResponseItem,
} from "../generated/umbracoFormsManagementApi.zod.js";

describe("relaxMidLineFields", () => {
  it("should drop only the listed properties from required", () => {
    const spec = {
      components: {
        schemas: {
          Field: { required: ["id", "caption", "memberPrefillMode"] },
          Unrelated: { required: ["memberPrefillMode"] },
        },
      },
    };

    relaxMidLineFields(spec, { Field: ["memberPrefillMode"] });

    expect(spec.components.schemas.Field.required).toEqual(["id", "caption"]);
    expect(spec.components.schemas.Unrelated.required).toEqual(["memberPrefillMode"]);
  });

  it("should leave a spec without those schemas alone", () => {
    const spec = { components: { schemas: { Other: { required: ["a"] } } } };
    expect(relaxMidLineFields(spec, { Field: ["memberPrefillMode"] })).toEqual({
      components: { schemas: { Other: { required: ["a"] } } },
    });
  });

  it("should relax nothing on the 19 line: Forms 19.0 sends every property", () => {
    expect(MID_LINE_PROPERTIES).toEqual({});
    const spec = { components: { schemas: { Folder: { required: ["id", "trashed"] } } } };
    expect(relaxMidLineFields(spec).components.schemas.Folder.required).toEqual(["id", "trashed"]);
  });

  it("should list every property it relaxes against a schema name", () => {
    for (const properties of Object.values(MID_LINE_PROPERTIES)) {
      expect(properties.length).toBeGreaterThan(0);
    }
  });
});

describe("generated schemas - the 19 line requires what Forms 19.0 sends", () => {
  it("should require isConfigured on a workflow type", () => {
    const item = getWorkflowTypeResponseItem.shape;
    expect(item.isConfigured.safeParse(undefined).success).toBe(false);
    expect(item.configurationErrors.safeParse(undefined).success).toBe(false);
  });

  it("should require memberPrefillMode on a form field", () => {
    const field = getFormByIdResponse.shape.pages.element.shape.fieldSets.element.shape.containers
      .element.shape.fields.element;
    expect(field.shape.memberPrefillMode.safeParse(undefined).success).toBe(false);
  });

  it("should require trashed on a folder and a form", () => {
    expect(getFolderByIdResponse.shape.trashed.safeParse(undefined).success).toBe(false);
    expect(getFormByIdResponse.shape.trashed.safeParse(undefined).success).toBe(false);
  });

  it("should require additionalData and isDateField on a record search", () => {
    const shape = getFormByFormIdRecordResponse.shape;
    expect(shape.results.element.shape.additionalData.safeParse(undefined).success).toBe(false);
    expect(shape.schema.element.shape.isDateField.safeParse(undefined).success).toBe(false);
  });
});
