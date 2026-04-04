import {
  getRecordsSchema,
  recentActivitySchema,
  trendsSchema,
} from "../../../modules/viewer/viewer.validation";

describe("ViewerValidation", () => {
  describe("getRecordsSchema", () => {
    it("applies defaults when no params provided", () => {
      const result = getRecordsSchema.safeParse({});
      expect(result.success).toBe(true);
      const data = (result as any).data;
      expect(data.page).toBe(1);
      expect(data.limit).toBe(10);
      expect(data.sortBy).toBe("date");
      expect(data.order).toBe("desc");
    });

    it("coerces string page to number", () => {
      const result = getRecordsSchema.safeParse({ page: "3" });
      expect(result.success).toBe(true);
      expect((result as any).data.page).toBe(3);
    });

    it("caps limit at 50", () => {
      const result = getRecordsSchema.safeParse({ limit: "100" });
      expect(result.success).toBe(true);
      expect((result as any).data.limit).toBe(50);
    });

    it("accepts valid type INCOME", () => {
      const result = getRecordsSchema.safeParse({ type: "INCOME" });
      expect(result.success).toBe(true);
    });

    it("accepts valid type EXPENSE", () => {
      const result = getRecordsSchema.safeParse({ type: "EXPENSE" });
      expect(result.success).toBe(true);
    });

    it("rejects invalid type", () => {
      const result = getRecordsSchema.safeParse({ type: "TRANSFER" });
      expect(result.success).toBe(false);
    });

    it("accepts sortBy amount", () => {
      const result = getRecordsSchema.safeParse({ sortBy: "amount" });
      expect(result.success).toBe(true);
    });

    it("rejects invalid sortBy", () => {
      const result = getRecordsSchema.safeParse({ sortBy: "userId" });
      expect(result.success).toBe(false);
    });

    it("accepts order asc", () => {
      const result = getRecordsSchema.safeParse({ order: "asc" });
      expect(result.success).toBe(true);
    });

    it("rejects invalid order", () => {
      const result = getRecordsSchema.safeParse({ order: "random" });
      expect(result.success).toBe(false);
    });

    it("rejects page less than 1", () => {
      const result = getRecordsSchema.safeParse({ page: "0" });
      expect(result.success).toBe(false);
    });

    it("accepts optional category string", () => {
      const result = getRecordsSchema.safeParse({ category: "Food" });
      expect(result.success).toBe(true);
      expect((result as any).data.category).toBe("Food");
    });
  });

  describe("recentActivitySchema", () => {
    it("defaults limit to 5", () => {
      const result = recentActivitySchema.safeParse({});
      expect(result.success).toBe(true);
      expect((result as any).data.limit).toBe(5);
    });

    it("caps limit at 10", () => {
      const result = recentActivitySchema.safeParse({ limit: "50" });
      expect(result.success).toBe(true);
      expect((result as any).data.limit).toBe(10);
    });

    it("rejects limit of 0", () => {
      const result = recentActivitySchema.safeParse({ limit: "0" });
      expect(result.success).toBe(false);
    });
  });

  describe("trendsSchema", () => {
    it("parses empty object successfully", () => {
      const result = trendsSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it("accepts optional date range", () => {
      const result = trendsSchema.safeParse({
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      });
      expect(result.success).toBe(true);
    });
  });
});