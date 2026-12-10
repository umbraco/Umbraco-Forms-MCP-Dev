/**
 * Orval input transformer: makes optional the response properties Umbraco
 * Forms added partway through a major line.
 *
 * The client is generated from the newest Forms release, whose spec marks these
 * properties required. Older releases on the same major don't send them, so a
 * tool whose output schema came from that spec fails validation there — e.g.
 * get-form-by-id on Forms 18.0 (no `memberPrefillMode` on its fields). Dropping
 * them from `required` keeps the tools working across the whole line; the
 * properties themselves, and their types, are untouched.
 *
 * First release with each property, read from the Umbraco Forms models of every
 * 17.x and 18.x release; the 19.x column from Forms 19.0.0-rc1's Management API
 * document, which has all of them. Only those arriving after 19.0.0 are relaxed
 * on this line, so there are none yet; the v17 and 18 lines relax their own
 * columns. Add a property here when a later 19.x release adds one:
 *
 * | Schema.property                                 | 17.x   | 18.x   | 19.x   |
 * |-------------------------------------------------|--------|--------|--------|
 * | *TreeItemResponseModel.icon                     | 17.1.0 | 18.0.0 | 19.0.0 |
 * | FieldTypeWithSettings.isConfigured/-Errors      | 17.1.0 | 18.0.0 | 19.0.0 |
 * | BasicForm.entries                               | 17.3.0 | 18.0.0 | 19.0.0 |
 * | DataTypeDetail.propertyEditorUiAlias            | 17.3.0 | 18.0.0 | 19.0.0 |
 * | Field.memberPrefillMode                         | 17.5.0 | 18.1.0 | 19.0.0 |
 * | WorkflowTypeWithSettings.isConfigured/-Errors   | 17.5.0 | 18.1.0 | 19.0.0 |
 * | EntrySearchResult.additionalData                | 17.6.0 | 18.2.0 | 19.0.0 |
 * | EntrySearchResultSchema.isDateField             | 17.6.0 | 18.2.0 | 19.0.0 |
 * | Folder.trashed, FormDesign.trashed              | 17.6.0 | 18.2.0 | 19.0.0 |
 * | BackOfficeConfig.defaultDaysToRetain*RecordsFor | 17.7.0 | 18.3.0 | 19.0.0 |
 * | FolderItemResponseModel.isTrashed               | 17.7.0 | 18.3.0 | 19.0.0 |
 */

export const MID_LINE_PROPERTIES: Record<string, string[]> = {};

type Spec = { components?: { schemas?: Record<string, { required?: string[] }> } };

export function relaxMidLineFields<T>(spec: T, midLineProperties = MID_LINE_PROPERTIES): T {
  const schemas = (spec as Spec).components?.schemas ?? {};
  for (const [name, properties] of Object.entries(midLineProperties)) {
    const schema = schemas[name];
    if (schema?.required) {
      schema.required = schema.required.filter((property) => !properties.includes(property));
    }
  }
  return spec;
}
