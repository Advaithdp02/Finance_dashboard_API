import "../../helpers/cacheMock";
import "../../helpers/prismaMock";
import { prismaMock } from "../../helpers/prismaMock";
import {
  mockRecord,
  mockAggregateIncome,
  mockAggregateExpense,
} from "../../helpers/fixtures";

import {
  getRecords,
  getRecordById,
  getDashboardSummary,
  getRecentActivity,
  getTrends,
} from "../../../modules/viewer/viewer.service";

describe("ViewerService", () => {
  describe("getRecords", () => {
    it("returns paginated records with defaults", async () => {
      prismaMock.record.findMany.mockResolvedValue([mockRecord] as any);
      prismaMock.record.count.mockResolvedValue(1);

      const result = await getRecords({
        page: 1,
        limit: 10,
        sortBy: "date",
        order: "desc",
      });

      expect(result.records).toHaveLength(1);
      expect(result.pagination).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it("always filters deletedAt null", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);
      prismaMock.record.count.mockResolvedValue(0);

      await getRecords({ page: 1, limit: 10, sortBy: "date", order: "desc" });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null }),
        })
      );
    });

    it("applies type filter correctly", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);
      prismaMock.record.count.mockResolvedValue(0);

      await getRecords({ page: 1, limit: 10, type: "EXPENSE", sortBy: "date", order: "desc" });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: "EXPENSE" }),
        })
      );
    });

    it("applies category filter correctly", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);
      prismaMock.record.count.mockResolvedValue(0);

      await getRecords({
        page: 1,
        limit: 10,
        category: "Food",
        sortBy: "date",
        order: "desc",
      });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ category: "Food" }),
        })
      );
    });

    it("calculates correct skip for pagination", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);
      prismaMock.record.count.mockResolvedValue(50);

      await getRecords({ page: 3, limit: 10, sortBy: "date", order: "desc" });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 })
      );
    });

    it("calculates totalPages correctly", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);
      prismaMock.record.count.mockResolvedValue(45);

      const result = await getRecords({ page: 1, limit: 10, sortBy: "date", order: "desc" });

      expect(result.pagination.totalPages).toBe(5);
    });

    it("sorts by amount when specified", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);
      prismaMock.record.count.mockResolvedValue(0);

      await getRecords({ page: 1, limit: 10, sortBy: "amount", order: "asc" });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { amount: "asc" } })
      );
    });

    it("converts amount to number", async () => {
      prismaMock.record.findMany.mockResolvedValue([
        { ...mockRecord, amount: "500.75" },
      ] as any);
      prismaMock.record.count.mockResolvedValue(1);

      const result = await getRecords({ page: 1, limit: 10, sortBy: "date", order: "desc" });

      expect(typeof result.records[0].amount).toBe("number");
      expect(result.records[0].amount).toBe(500.75);
    });
  });

  describe("getRecordById", () => {
    it("returns a record when found", async () => {
      prismaMock.record.findFirst.mockResolvedValue(mockRecord as any);

      const result = await getRecordById("record-001");

      expect(prismaMock.record.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "record-001", deletedAt: null },
        })
      );
      expect(result).not.toBeNull();
      expect(result?.id).toBe("record-001");
    });

    it("returns null when record not found", async () => {
      prismaMock.record.findFirst.mockResolvedValue(null);

      const result = await getRecordById("nonexistent-id");

      expect(result).toBeNull();
    });

    it("filters soft deleted records", async () => {
      prismaMock.record.findFirst.mockResolvedValue(null);

      await getRecordById("record-deleted");

      expect(prismaMock.record.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null }),
        })
      );
    });

    it("converts amount to number", async () => {
      prismaMock.record.findFirst.mockResolvedValue({
        ...mockRecord,
        amount: "750.00",
      } as any);

      const result = await getRecordById("record-001");

      expect(typeof result?.amount).toBe("number");
    });
  });

  describe("getDashboardSummary", () => {
    it("returns correct income, expense and netBalance", async () => {
      prismaMock.record.aggregate
        .mockResolvedValueOnce(mockAggregateIncome as any)
        .mockResolvedValueOnce(mockAggregateExpense as any);

      const result = await getDashboardSummary();

      expect(result).toEqual({
        totalIncome: 5000,
        totalExpense: 2000,
        netBalance: 3000,
      });
    });

    it("handles null aggregate values", async () => {
      prismaMock.record.aggregate
        .mockResolvedValueOnce({ _sum: { amount: null } } as any)
        .mockResolvedValueOnce({ _sum: { amount: null } } as any);

      const result = await getDashboardSummary();

      expect(result).toEqual({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
    });

    it("runs income and expense queries in parallel", async () => {
      prismaMock.record.aggregate.mockResolvedValue({ _sum: { amount: 0 } } as any);

      await getDashboardSummary();

      expect(prismaMock.record.aggregate).toHaveBeenCalledTimes(2);
    });
  });

  describe("getRecentActivity", () => {
    it("returns latest records with default limit of 5", async () => {
      const records = Array.from({ length: 5 }, (_, i) => ({
        ...mockRecord,
        id: `record-${i}`,
      }));
      prismaMock.record.findMany.mockResolvedValue(records as any);

      const result = await getRecentActivity({ limit: 5 });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { date: "desc" },
          take: 5,
        })
      );
      expect(result).toHaveLength(5);
    });

    it("respects custom limit up to 10", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      await getRecentActivity({ limit: 10 });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 10 })
      );
    });

    it("always orders by date descending", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      await getRecentActivity({ limit: 5 });

      expect(prismaMock.record.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { date: "desc" } })
      );
    });
  });

  describe("getTrends", () => {
    it("groups records by month correctly", async () => {
      prismaMock.record.findMany
        .mockResolvedValueOnce([
          { amount: 4000, date: new Date("2024-01-10") },
        ] as any)
        .mockResolvedValueOnce([
          { amount: 1200, date: new Date("2024-01-25") },
        ] as any);

      const result = await getTrends({});

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        month: "2024-01",
        totalIncome: 4000,
        totalExpense: 1200,
      });
    });

    it("returns trends sorted ascending by month", async () => {
      prismaMock.record.findMany
        .mockResolvedValueOnce([
          { amount: 1000, date: new Date("2024-03-01") },
          { amount: 2000, date: new Date("2024-01-01") },
        ] as any)
        .mockResolvedValueOnce([] as any);

      const result = await getTrends({});

      expect(result[0].month).toBe("2024-01");
      expect(result[1].month).toBe("2024-03");
    });

    it("returns empty array when no records", async () => {
      prismaMock.record.findMany.mockResolvedValue([]);

      const result = await getTrends({});

      expect(result).toEqual([]);
    });
  });
});