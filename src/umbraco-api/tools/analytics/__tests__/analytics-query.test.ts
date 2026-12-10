/**
 * Unit tests for the shared analytics request builder. No Umbraco needed.
 *
 * Forms 19 rejects a date range longer than 1095 days ("Date range must not
 * exceed 1095 days."), counting whole days, so the defaults for an omitted
 * start or end must stay inside that window.
 */
import {
  ANALYTICS_MAX_RANGE_DAYS,
  buildAnalyticsQueryPayload,
  COLUMN_VALUES,
  DIMENSION_VALUES,
  METRIC_VALUES,
  type AnalyticsCommonInput,
} from "../shared/analytics-query.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const base: AnalyticsCommonInput = {
  ascending: true,
  page: 1,
  pageSize: 50,
  includeSubpages: true,
  metrics: ["entries"],
  dimensions: ["formName"],
};

function rangeMs(payload: { startDate: string | null; endDate: string | null }) {
  return Date.parse(payload.endDate!) - Date.parse(payload.startDate!);
}

describe("buildAnalyticsQueryPayload", () => {
  it("should default to the last 1095 days when no dates are given", () => {
    const before = Date.now();
    const payload = buildAnalyticsQueryPayload(base);

    expect(ANALYTICS_MAX_RANGE_DAYS).toBe(1095);
    expect(rangeMs(payload)).toBe(1095 * DAY_MS);
    expect(Date.parse(payload.endDate!)).toBeGreaterThanOrEqual(before - 1000);
  });

  it("should count the default start back from a given end date", () => {
    const payload = buildAnalyticsQueryPayload({ ...base, endDate: "2026-08-26T00:00:00+00:00" });

    expect(payload.endDate).toBe("2026-08-26T00:00:00+00:00");
    expect(rangeMs(payload)).toBe(1095 * DAY_MS);
  });

  it("should pass explicit dates through unchanged", () => {
    const payload = buildAnalyticsQueryPayload({
      ...base,
      startDate: "2026-08-20T00:00:00+00:00",
      endDate: "2026-08-26T00:00:00+00:00",
    });

    expect(payload.startDate).toBe("2026-08-20T00:00:00+00:00");
    expect(payload.endDate).toBe("2026-08-26T00:00:00+00:00");
  });

  it("should fill nulls for the optional fields the API accepts as null", () => {
    const payload = buildAnalyticsQueryPayload(base);

    expect(payload).toMatchObject({ formId: null, filter: null, timeZone: null, sort: null });
  });
});

describe("analytics enum values", () => {
  it("should offer Forms 19's retention metrics instead of the removed retentionDays", () => {
    for (const values of [METRIC_VALUES, COLUMN_VALUES] as readonly (readonly string[])[]) {
      expect(values).not.toContain("retentionDays");
      expect(values).toEqual(
        expect.arrayContaining(["retentionDaysSubmitted", "retentionDaysApproved", "retentionDaysRejected"]),
      );
    }
  });

  it("should offer the week and month dimensions", () => {
    expect(DIMENSION_VALUES).toEqual(expect.arrayContaining(["week", "month"]));
    expect(COLUMN_VALUES).toEqual(expect.arrayContaining(["week", "month"]));
  });
});
