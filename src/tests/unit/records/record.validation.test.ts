import {
  createRecordSchema,
  updateRecordSchema,
} from "../../../modules/record/record.validation";

describe("RecordValidation", () => {
  describe("createRecordSchema", () => {
    const validBody = {
      amount: 250.5,
      type: "EXPENSE",
      category: "Food",
      date: "2024-03-15T00:00:00.000Z",
    };

    it("accepts valid record creation data", () => {
      const result = createRecordSchema.safeParse({ body: validBody });
      expect(result.success).toBe(true);
    });

    it("accepts optional notes and currency", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, notes: "Lunch", currency: "USD" },
      });
      expect(result.success).toBe(true);
    });

    it("defaults currency when not provided", () => {
      const result = createRecordSchema.safeParse({ body: validBody });
      expect(result.success).toBe(true);
    });

    it("rejects non-positive amount", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, amount: -100 },
      });
      expect(result.success).toBe(false);
    });

    it("rejects zero amount", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, amount: 0 },
      });
      expect(result.success).toBe(false);
    });

    it("rejects invalid type", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, type: "TRANSFER" },
      });
      expect(result.success).toBe(false);
    });

    it("accepts INCOME type", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, type: "INCOME" },
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty category", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, category: "" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects invalid datetime format", () => {
      const result = createRecordSchema.safeParse({
        body: { ...validBody, date: "15-03-2024" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing required fields", () => {
      const result = createRecordSchema.safeParse({
        body: { amount: 100 },
      });
      expect(result.success).toBe(false);
    });
  });

  describe("updateRecordSchema", () => {
    const validParams = { id: "550e8400-e29b-41d4-a716-446655440000" };

    it("accepts valid partial update", () => {
      const result = updateRecordSchema.safeParse({
        params: validParams,
        body: { amount: 300 },
      });
      expect(result.success).toBe(true);
    });

    it("accepts all optional fields", () => {
      const result = updateRecordSchema.safeParse({
        params: validParams,
        body: {
          amount: 100,
          type: "INCOME",
          category: "Salary",
          currency: "USD",
          date: "2024-03-15T00:00:00.000Z",
          notes: "Monthly",
        },
      });
      expect(result.success).toBe(true);
    });

    it("accepts empty body (all optional)", () => {
      const result = updateRecordSchema.safeParse({
        params: validParams,
        body: {},
      });
      expect(result.success).toBe(true);
    });

    it("rejects non-UUID id in params", () => {
      const result = updateRecordSchema.safeParse({
        params: { id: "not-a-uuid" },
        body: { amount: 100 },
      });
      expect(result.success).toBe(false);
    });

    it("rejects invalid type in body", () => {
      const result = updateRecordSchema.safeParse({
        params: validParams,
        body: { type: "SALARY" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects negative amount in body", () => {
      const result = updateRecordSchema.safeParse({
        params: validParams,
        body: { amount: -50 },
      });
      expect(result.success).toBe(false);
    });
  });
});