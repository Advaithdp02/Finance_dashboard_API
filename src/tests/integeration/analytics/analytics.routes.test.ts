import request from "supertest";
import express, { Express, Request, Response, NextFunction } from "express";
import analyticsRouter from "../../../modules/analytics/analytics.routes";

jest.mock("../../../modules/analytics/analytics.service");
jest.mock("../../../utils/cache", () => ({
  withCache: jest.fn((_key: string, _ttl: number, fetcher: () => Promise<unknown>) => fetcher()),
  invalidateCache: jest.fn(),
  CACHE_TTL: {
    CATEGORY_BREAKDOWN: 300,
    MONTHLY_TRENDS: 600,
    CASHFLOW: 300,
    TOP_EXPENSES: 300,
    USER_BREAKDOWN: 300,
  },
}));

jest.mock("../../../middleware/auth", () => ({
  auth: (req: Request, _res: Response, next: NextFunction) => {
    req.user = { id: "user-001", role: "ANALYST" } as any;
    next();
  },
}));

jest.mock("../../../middleware/authorize", () => ({
  authorize: (_roles: string[]) => (_req: Request, _res: Response, next: NextFunction) => next(),
}));

import * as analyticsService from "../../../modules/analytics/analytics.service";

const mockedService = analyticsService as jest.Mocked<typeof analyticsService>;

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/analytics", analyticsRouter);
  return app;
}

describe("Analytics Routes — Integration", () => {
  let app: Express;

  beforeEach(() => {
    app = buildApp();
    jest.clearAllMocks();
  });

  describe("GET /api/v1/analytics/category-breakdown", () => {
    it("returns 200 with category data", async () => {
      mockedService.getCategoryBreakdown.mockResolvedValue([
        { category: "Food", totalAmount: 500, recordCount: 3 },
      ]);

      const res = await request(app).get("/api/v1/analytics/category-breakdown");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].category).toBe("Food");
    });

    it("passes type filter to service", async () => {
      mockedService.getCategoryBreakdown.mockResolvedValue([]);

      await request(app).get("/api/v1/analytics/category-breakdown?type=EXPENSE");

      expect(mockedService.getCategoryBreakdown).toHaveBeenCalledWith(
        expect.objectContaining({ type: "EXPENSE" })
      );
    });

    it("returns 400 for invalid type", async () => {
      const res = await request(app).get(
        "/api/v1/analytics/category-breakdown?type=INVALID"
      );

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe("Validation failed");
    });

    it("passes date range to service", async () => {
      mockedService.getCategoryBreakdown.mockResolvedValue([]);

      await request(app).get(
        "/api/v1/analytics/category-breakdown?startDate=2024-01-01&endDate=2024-12-31"
      );

      expect(mockedService.getCategoryBreakdown).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: "2024-01-01",
          endDate: "2024-12-31",
        })
      );
    });

    it("returns 500 when service throws", async () => {
      mockedService.getCategoryBreakdown.mockRejectedValue(new Error("DB error"));

      const res = await request(app).get("/api/v1/analytics/category-breakdown");

      expect(res.status).toBe(500);
    });
  });

  describe("GET /api/v1/analytics/monthly", () => {
    it("returns 200 with monthly trend data", async () => {
      mockedService.getMonthlyTrends.mockResolvedValue([
        { month: "2024-01", totalIncome: 5000, totalExpense: 2000 },
      ]);

      const res = await request(app).get("/api/v1/analytics/monthly");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data[0].month).toBe("2024-01");
    });

    it("accepts optional date range query params", async () => {
      mockedService.getMonthlyTrends.mockResolvedValue([]);

      await request(app).get(
        "/api/v1/analytics/monthly?startDate=2024-01-01&endDate=2024-06-30"
      );

      expect(mockedService.getMonthlyTrends).toHaveBeenCalledWith(
        expect.objectContaining({ startDate: "2024-01-01" })
      );
    });
  });

  describe("GET /api/v1/analytics/cashflow", () => {
    it("returns 200 with cashflow summary", async () => {
      mockedService.getCashflow.mockResolvedValue({
        totalIncome: 10000,
        totalExpense: 4000,
        netBalance: 6000,
      });

      const res = await request(app).get("/api/v1/analytics/cashflow");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.netBalance).toBe(6000);
    });

    it("includes all three cashflow fields", async () => {
      mockedService.getCashflow.mockResolvedValue({
        totalIncome: 5000,
        totalExpense: 3000,
        netBalance: 2000,
      });

      const res = await request(app).get("/api/v1/analytics/cashflow");

      expect(res.body.data).toHaveProperty("totalIncome");
      expect(res.body.data).toHaveProperty("totalExpense");
      expect(res.body.data).toHaveProperty("netBalance");
    });
  });

  describe("GET /api/v1/analytics/top-expenses", () => {
    it("returns 200 with top expenses", async () => {
      mockedService.getTopExpenses.mockResolvedValue([
        { id: "r1", amount: 999, category: "Electronics", notes: null, date: new Date(), userId: "u1" },
      ]);

      const res = await request(app).get("/api/v1/analytics/top-expenses");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
    });

    it("passes limit to service", async () => {
      mockedService.getTopExpenses.mockResolvedValue([]);

      await request(app).get("/api/v1/analytics/top-expenses?limit=10");

      expect(mockedService.getTopExpenses).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 10 })
      );
    });

    it("returns 400 for limit over 100", async () => {
      const res = await request(app).get("/api/v1/analytics/top-expenses?limit=999");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/v1/analytics/user-breakdown", () => {
    it("returns 200 with user breakdown and pagination", async () => {
      mockedService.getUserBreakdown.mockResolvedValue({
        data: [{ userId: "u1", user: null, totalAmount: 1500, recordCount: 5 }],
        pagination: { total: 1, page: 1, pageSize: 20, totalPages: 1 },
      });

      const res = await request(app).get("/api/v1/analytics/user-breakdown");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination).toBeDefined();
    });

    it("passes page and pageSize to service", async () => {
      mockedService.getUserBreakdown.mockResolvedValue({
        data: [],
        pagination: { total: 0, page: 2, pageSize: 5, totalPages: 0 },
      });

      await request(app).get("/api/v1/analytics/user-breakdown?page=2&pageSize=5");

      expect(mockedService.getUserBreakdown).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, pageSize: 5 })
      );
    });

    it("returns 400 for invalid pageSize", async () => {
      const res = await request(app).get(
        "/api/v1/analytics/user-breakdown?pageSize=999"
      );

      expect(res.status).toBe(400);
    });
  });
});