import {
  categoryBreakdownSchema,
  monthlyTrendsSchema,
  cashflowSchema,
  topExpensesSchema,
  userBreakdownSchema,
} from "../../../modules/analytics/analytics.validation";

describe("AnalyticsValidation", () => {
  describe("categoryBreakdownSchema", () => {
    it("parses empty query with no errors", () => {
      const result = categoryBreakdownSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it("accepts valid INCOME type", () => {
      const result = categoryBreakdownSchema.safeParse({ type: "INCOME" });
      expect(result.success).toBe(true);
      expect((result as any).data.type).toBe("INCOME");
    });

    it("accepts valid EXPENSE type", () => {
      const result = categoryBreakdownSchema.safeParse({ type: "EXPENSE" });
      expect(result.success).toBe(true);
    });

    it("rejects invalid type", () => {
      const result = categoryBreakdownSchema.safeParse({ type: "SALARY" });
      expect(result.success).toBe(false);
    });

    it("accepts valid date strings", () => {
      const result = categoryBreakdownSchema.safeParse({
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("topExpensesSchema", () => {
    it("defaults limit to 5 when not provided", () => {
      const result = topExpensesSchema.safeParse({});
      expect(result.success).toBe(true);
      expect((result as any).data.limit).toBe(5);
    });

    it("coerces string limit to number", () => {
      const result = topExpensesSchema.safeParse({ limit: "10" });
      expect(result.success).toBe(true);
      expect((result as any).data.limit).toBe(10);
    });

    it("rejects limit over 100", () => {
      const result = topExpensesSchema.safeParse({ limit: "999" });
      expect(result.success).toBe(false);
    });

    it("rejects limit of 0", () => {
      const result = topExpensesSchema.safeParse({ limit: "0" });
      expect(result.success).toBe(false);
    });
  });

  describe("userBreakdownSchema", () => {
    it("defaults page to 1 and pageSize to 20", () => {
      const result = userBreakdownSchema.safeParse({});
      expect(result.success).toBe(true);
      expect((result as any).data.page).toBe(1);
      expect((result as any).data.pageSize).toBe(20);
    });

    it("coerces string page and pageSize to numbers", () => {
      const result = userBreakdownSchema.safeParse({ page: "2", pageSize: "10" });
      expect(result.success).toBe(true);
      expect((result as any).data.page).toBe(2);
      expect((result as any).data.pageSize).toBe(10);
    });

    it("rejects page less than 1", () => {
      const result = userBreakdownSchema.safeParse({ page: "0" });
      expect(result.success).toBe(false);
    });

    it("rejects pageSize over 100", () => {
      const result = userBreakdownSchema.safeParse({ pageSize: "200" });
      expect(result.success).toBe(false);
    });
  });

  describe("cashflowSchema", () => {
    it("parses empty object successfully", () => {
      const result = cashflowSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it("accepts optional date range", () => {
      const result = cashflowSchema.safeParse({
        startDate: "2024-01-01",
        endDate: "2024-06-30",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("monthlyTrendsSchema", () => {
    it("parses empty object successfully", () => {
      const result = monthlyTrendsSchema.safeParse({});
      expect(result.success).toBe(true);
    });
  });
});