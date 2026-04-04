import request from "supertest";
import express, { Express, Request, Response, NextFunction } from "express";
import viewerRouter from "../../../modules/viewer/viewer.routes";

jest.mock("../../../modules/viewer/viewer.service");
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
    req.user = { id: "user-viewer", role: "VIEWER" } as any;
    next();
  },
}));

jest.mock("../../../middleware/authorize", () => ({
  authorize: (_roles: string[]) => (_req: Request, _res: Response, next: NextFunction) => next(),
}));

import * as viewerService from "../../../modules/viewer/viewer.service";

const mockedService = viewerService as jest.Mocked<typeof viewerService>;

const mockRecordData = {
  id: "record-001",
  type: "EXPENSE",
  amount: 250.5,
  category: "Food",
  notes: "Lunch",
  date: new Date("2024-03-15").toISOString(),
  currency: "USD",
  userId: "user-001",
  createdAt: new Date().toISOString(),
};

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/viewer", viewerRouter);
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ success: false, error: err.message });
  });
  return app;
}

describe("Viewer Routes — Integration", () => {
  let app: Express;

  beforeEach(() => {
    app = buildApp();
    jest.clearAllMocks();
  });

  describe("GET /api/v1/viewer/records", () => {
    it("returns 200 with records and pagination", async () => {
      mockedService.getRecords.mockResolvedValue({
        records: [mockRecordData] as any,
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      });

      const res = await request(app).get("/api/v1/viewer/records");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.records).toHaveLength(1);
      expect(res.body.pagination).toBeDefined();
    });

    it("passes validated and coerced query to service", async () => {
      mockedService.getRecords.mockResolvedValue({
        records: [],
        pagination: { total: 0, page: 2, limit: 5, totalPages: 0 },
      });

      await request(app).get("/api/v1/viewer/records?page=2&limit=5&type=EXPENSE&sortBy=amount&order=asc");

      expect(mockedService.getRecords).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 2,
          limit: 5,
          type: "EXPENSE",
          sortBy: "amount",
          order: "asc",
        })
      );
    });

    it("returns 400 for invalid type", async () => {
      const res = await request(app).get("/api/v1/viewer/records?type=TRANSFER");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe("Validation failed");
    });

    it("returns 400 for invalid sortBy", async () => {
      const res = await request(app).get("/api/v1/viewer/records?sortBy=notes");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 400 for invalid order", async () => {
      const res = await request(app).get("/api/v1/viewer/records?order=up");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("caps limit at 50 via schema coercion", async () => {
      mockedService.getRecords.mockResolvedValue({
        records: [],
        pagination: { total: 0, page: 1, limit: 50, totalPages: 0 },
      });

      await request(app).get("/api/v1/viewer/records?limit=200");

      expect(mockedService.getRecords).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 50 })
      );
    });

    it("passes category filter to service", async () => {
      mockedService.getRecords.mockResolvedValue({
        records: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
      });

      await request(app).get("/api/v1/viewer/records?category=Transport");

      expect(mockedService.getRecords).toHaveBeenCalledWith(
        expect.objectContaining({ category: "Transport" })
      );
    });

    it("returns 500 when service throws", async () => {
      mockedService.getRecords.mockRejectedValue(new Error("Database error"));

      const res = await request(app).get("/api/v1/viewer/records");

      expect(res.status).toBe(500);
    });
  });

  describe("GET /api/v1/viewer/records/:id", () => {
    it("returns 200 with record when found", async () => {
      mockedService.getRecordById.mockResolvedValue(mockRecordData as any);

      const res = await request(app).get("/api/v1/viewer/records/record-001");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe("record-001");
    });

    it("returns 404 when record not found", async () => {
      mockedService.getRecordById.mockResolvedValue(null);

      const res = await request(app).get("/api/v1/viewer/records/nonexistent");

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe("Record not found");
    });

    it("passes id from params to service", async () => {
      mockedService.getRecordById.mockResolvedValue(mockRecordData as any);

      await request(app).get("/api/v1/viewer/records/record-abc");

      expect(mockedService.getRecordById).toHaveBeenCalledWith("record-abc");
    });
  });

  describe("GET /api/v1/viewer/dashboard/summary", () => {
    it("returns 200 with summary data", async () => {
      mockedService.getDashboardSummary.mockResolvedValue({
        totalIncome: 10000,
        totalExpense: 4000,
        netBalance: 6000,
      });

      const res = await request(app).get("/api/v1/viewer/dashboard/summary");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.netBalance).toBe(6000);
    });

    it("includes all required fields", async () => {
      mockedService.getDashboardSummary.mockResolvedValue({
        totalIncome: 0,
        totalExpense: 0,
        netBalance: 0,
      });

      const res = await request(app).get("/api/v1/viewer/dashboard/summary");

      expect(res.body.data).toHaveProperty("totalIncome");
      expect(res.body.data).toHaveProperty("totalExpense");
      expect(res.body.data).toHaveProperty("netBalance");
    });
  });

  describe("GET /api/v1/viewer/dashboard/recent-activity", () => {
    it("returns 200 with recent records", async () => {
      mockedService.getRecentActivity.mockResolvedValue([mockRecordData] as any);

      const res = await request(app).get("/api/v1/viewer/dashboard/recent-activity");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
    });

    it("passes limit to service", async () => {
      mockedService.getRecentActivity.mockResolvedValue([]);

      await request(app).get("/api/v1/viewer/dashboard/recent-activity?limit=8");

      expect(mockedService.getRecentActivity).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 8 })
      );
    });

    it("returns 400 when limit exceeds 10", async () => {
      const res = await request(app).get(
        "/api/v1/viewer/dashboard/recent-activity?limit=20"
      );

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/v1/viewer/dashboard/trends", () => {
    it("returns 200 with trend data", async () => {
      mockedService.getTrends.mockResolvedValue([
        { month: "2024-01", totalIncome: 5000, totalExpense: 2000 },
      ]);

      const res = await request(app).get("/api/v1/viewer/dashboard/trends");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data[0].month).toBe("2024-01");
    });

    it("passes date range to service", async () => {
      mockedService.getTrends.mockResolvedValue([]);

      await request(app).get(
        "/api/v1/viewer/dashboard/trends?startDate=2024-01-01&endDate=2024-06-30"
      );

      expect(mockedService.getTrends).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: "2024-01-01",
          endDate: "2024-06-30",
        })
      );
    });
  });

  describe("RBAC — Viewer cannot mutate", () => {
    it("returns 404 for POST /viewer/records (no such route)", async () => {
      const res = await request(app)
        .post("/api/v1/viewer/records")
        .send({ amount: 100 });

      expect(res.status).toBe(404);
    });

    it("returns 404 for DELETE /viewer/records/:id", async () => {
      const res = await request(app).delete("/api/v1/viewer/records/record-001");

      expect(res.status).toBe(404);
    });

    it("returns 404 for PATCH /viewer/records/:id", async () => {
      const res = await request(app)
        .patch("/api/v1/viewer/records/record-001")
        .send({ amount: 999 });

      expect(res.status).toBe(404);
    });
  });
});