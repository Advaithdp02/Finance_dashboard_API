import "../../helpers/cacheMock";
import "../../helpers/prismaMock";
import { prismaMock } from "../../helpers/prismaMock";
import {
  mockGroupByResult,
  mockAggregateIncome,
  mockAggregateExpense,
  mockRecord,
  mockUserGroupBy,
} from "../../helpers/fixtures";

import {
  getCategoryBreakdown,
  getMonthlyTrends,
  getCashflow,
  getTopExpenses,
  getUserBreakdown,
} from "../../../modules/analytics/analytics.service";

describe("AnalyticsService", () => {
  describe("getCategoryBreakdown", () => {
    it("returns mapped category totals with no filters", async () => {
      prismaMock.record.groupBy.mockResolvedValue(mockGroupByResult as any);

      const result = await getCategoryBreakdown({});

      expect(prismaMock.record.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          by: ["category"],
          where: expect.objectContaining({ deletedAt: null }),
          _sum: { amount: true },
          _count: { id: true },
        })
      );
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        category: "Food",
        totalAmount: 500,
        recordCount: 3,
      });
    });

    it("applies type filter when provided", async () => {
      prismaMock.record.groupBy.mockResolvedValue([]);

      await getCategoryBreakdown({ type: "EXPENSE" });

      expect(prismaMock.record.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: "EXPENSE", deletedAt: null }),
        })
      );
    });

    it("applies date range filter when provided", async () => {
      prismaMock.record.groupBy.mockResolvedValue([]);

      await getCategoryBreakdown({
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      });

      expect(prismaMock.record.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            deletedAt: null,
            date: expect.objectContaining({
              gte: new Date("2024-01-01"),
              lte: new Date("2024-12-31"),
            }),
          }),
        })
      );
    });

    it("returns empty array when no records match", async () => {
      prismaMock.record.groupBy.mockResolvedValue([]);

      const result = await getCategoryBreakdown({ type: "INCOME" });

      expect(result).toEqual([]);
    });

    it("handles null _sum.amount gracefully", async () => {
      prismaMock.record.groupBy.mockResolvedValue([
        { category: "Food", _sum: { amount: null }, _count: { id: 1 } },
      ] as any);

      const result = await getCategoryBreakdown({});

      expect(result[0].totalAmount).toBe(0);
    });
  });

  describe("getMonthlyTrends", () => {
    it("groups records by month and returns sorted trends", async () => {
      prismaMock.record.findMany
        .mockResolvedValueOnce([
          { amount: 3000, date: new Date("2024-01-15") },
          { amount: 2000, date: new Date("2024-02-10") },
        ] as any)
        .mockResolvedValueOnce([
          { amount: 1000, date: new Date("2024-01-20") },
          { amount: 500, date: new Date("2024-02-25") },
        ] as any);

      const result = await getMonthlyTrends({});

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        month: "2024-01",
        totalIncome: 3000,
        totalExpense: 1000,
      });
      expect(result[1]).toEqual({
        month: "2024-02",
        totalIncome: 2000,
        totalExpense: 500,
      });
    });

    it("merges income and expense into same month bucket", async () => {
      prismaMock.record.findMany
        .mockResolvedValueOnce([
          { amount: 5000, date: new Date("2024-03-01") },
        ] as any)
        .mockResolvedValueOnce([
          { amount: 1500, date: new Date("2024-03-15") },
          { amount: 500, date: new Date("2024-03-20") },
        ] as any);

      const result = await getMonthlyTrends({});

      expect(result).toHaveLength(1);
      expect(result[0].totalIncome).toBe(5000);
      expect(result[0].totalExpense).toBe(2000);
    });

    it("returns empty array when no records exist", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      const result = await getMonthlyTrends({});

      expect(result).toEqual([]);
    });

    it("applies date range filter", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      await getMonthlyTrends({ startDate: "2024-01-01", endDate: "2024-06-30" });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            date: expect.objectContaining({
              gte: new Date("2024-01-01"),
            }),
          }),
        })
      );
    });
  });

  describe("getCashflow", () => {
    it("returns correct income, expense and netBalance", async () => {
      prismaMock.record.aggregate
        .mockResolvedValueOnce(mockAggregateIncome as any)
        .mockResolvedValueOnce(mockAggregateExpense as any);

      const result = await getCashflow({});

      expect(result).toEqual({
        totalIncome: 5000,
        totalExpense: 2000,
        netBalance: 3000,
      });
    });

    it("returns zero netBalance when income equals expense", async () => {
      prismaMock.record.aggregate
        .mockResolvedValueOnce({ _sum: { amount: 1000 } } as any)
        .mockResolvedValueOnce({ _sum: { amount: 1000 } } as any);

      const result = await getCashflow({});

      expect(result.netBalance).toBe(0);
    });

    it("handles negative netBalance", async () => {
      prismaMock.record.aggregate
        .mockResolvedValueOnce({ _sum: { amount: 500 } } as any)
        .mockResolvedValueOnce({ _sum: { amount: 1500 } } as any);

      const result = await getCashflow({});

      expect(result.netBalance).toBe(-1000);
    });

    it("handles null aggregate amounts", async () => {
      prismaMock.record.aggregate
        .mockResolvedValueOnce({ _sum: { amount: null } } as any)
        .mockResolvedValueOnce({ _sum: { amount: null } } as any);

      const result = await getCashflow({});

      expect(result).toEqual({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
    });
  });

  describe("getTopExpenses", () => {
    it("returns top 5 expenses by default", async () => {
      const expenses = Array.from({ length: 5 }, (_, i) => ({
        ...mockRecord,
        id: `record-${i}`,
        amount: 1000 - i * 100,
      }));
      prismaMock.record.findMany.mockResolvedValue(expenses as any);

      const result = await getTopExpenses({ limit: 5 });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null, type: "EXPENSE" }),
          orderBy: { amount: "desc" },
          take: 5,
        })
      );
      expect(result).toHaveLength(5);
    });

    it("respects custom limit", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      await getTopExpenses({ limit: 10 });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 10 })
      );
    });

    it("converts amount to number", async () => {
      prismaMock.record.findMany.mockResolvedValue([
        { ...mockRecord, amount: "250.50" },
      ] as any);

      const result = await getTopExpenses({ limit: 5 });

      expect(typeof result[0].amount).toBe("number");
      expect(result[0].amount).toBe(250.5);
    });

    it("never returns INCOME records", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      await getTopExpenses({ limit: 5 });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: "EXPENSE" }),
        })
      );
    });
  });

  describe("getUserBreakdown", () => {
    it("returns paginated user totals with user details", async () => {
      prismaMock.record.groupBy.mockResolvedValue(mockUserGroupBy as any);
      prismaMock.user.findMany.mockResolvedValue([
        { id: "user-001", email: "a@test.com", name: "User A" },
        { id: "user-002", email: "b@test.com", name: "User B" },
      ] as any);

      const result = await getUserBreakdown({ page: 1, pageSize: 20 });

      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toMatchObject({
        userId: "user-001",
        totalAmount: 1500,
        recordCount: 5,
      });
      expect(result.pagination).toEqual({
        total: 2,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      });
    });

    it("paginates correctly", async () => {
      const largeGroup = Array.from({ length: 25 }, (_, i) => ({
        userId: `user-${i}`,
        _sum: { amount: 100 },
        _count: { id: 1 },
      }));
      prismaMock.record.groupBy.mockResolvedValue(largeGroup as any);
      prismaMock.user.findMany.mockResolvedValue([]);

      const result = await getUserBreakdown({ page: 2, pageSize: 10 });

      expect(result.pagination.total).toBe(25);
      expect(result.pagination.totalPages).toBe(3);
      expect(result.data).toHaveLength(10);
    });

    it("returns null for user when user not found", async () => {
      prismaMock.record.groupBy.mockResolvedValue([
        { userId: "ghost-user", _sum: { amount: 100 }, _count: { id: 1 } },
      ] as any);
      prismaMock.user.findMany.mockResolvedValue([]);

      const result = await getUserBreakdown({ page: 1, pageSize: 20 });

      expect(result.data[0].user).toBeNull();
    });

    it("always filters out soft deleted records", async () => {
      prismaMock.record.groupBy.mockResolvedValue([]);
      prismaMock.user.findMany.mockResolvedValue([]);

      await getUserBreakdown({ page: 1, pageSize: 20 });

      expect(prismaMock.record.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null }),
        })
      );
    });
  });
});