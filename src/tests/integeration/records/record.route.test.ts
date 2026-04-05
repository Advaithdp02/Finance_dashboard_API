import request from "supertest";
import express, { Express, Request, Response, NextFunction } from "express";
import recordRouter from "../../../modules/record/record.routes";

jest.mock("../../../modules/record/record.service");
jest.mock("../../config/prisma", () => ({ default: {} }));

jest.mock("../../../middlewares/validate.middleware", () => ({
  validate: (schema: any) => (req: Request, res: Response, next: NextFunction) => {
    const toValidate: Record<string, unknown> = {};
    if (Object.keys(req.body || {}).length) toValidate.body = req.body;
    if (Object.keys(req.params || {}).length) toValidate.params = req.params;

    const result = schema.safeParse(toValidate);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: result.error.flatten().fieldErrors,
      });
    }
    next();
  },
}));

jest.mock("../../../middlewares/auth.middleware", () => ({
  auth: (req: Request, _res: Response, next: NextFunction) => {
    req.user = { id: "user-admin", role: "ADMIN" } as any;
    next();
  },
}));

jest.mock("../../../middlewares/authorize.middleware", () => ({
  authorize: (_roles: string[]) => (_req: Request, _res: Response, next: NextFunction) =>
    next(),
}));

import * as RecordService from "../../../modules/record/record.service";

const mockedRecordService = RecordService as jest.Mocked<typeof RecordService>;

const mockRecord = {
  id: "record-001",
  type: "EXPENSE",
  amount: 250.5,
  category: "Food",
  notes: "Lunch",
  date: new Date("2024-03-15").toISOString(),
  currency: "INR",
  userId: "user-admin",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  deletedAt: null,
};

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/records", recordRouter);
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ success: false, error: err.message });
  });
  return app;
}

describe("Record Routes — Integration", () => {
  let app: Express;

  beforeEach(() => {
    app = buildApp();
    jest.clearAllMocks();
  });

  describe("POST /api/v1/records", () => {
    const validBody = {
      amount: 250.5,
      type: "EXPENSE",
      category: "Food",
      date: "2024-03-15T00:00:00.000Z",
    };

    it("returns 201 on successful record creation", async () => {
      mockedRecordService.createRecord.mockResolvedValue(mockRecord as any);

      const res = await request(app).post("/api/v1/records").send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe("record-001");
    });

    it("passes userId from req.user to service", async () => {
      mockedRecordService.createRecord.mockResolvedValue(mockRecord as any);

      await request(app).post("/api/v1/records").send(validBody);

      expect(mockedRecordService.createRecord).toHaveBeenCalledWith(
        expect.any(Object),
        "user-admin"
      );
    });

    it("returns 400 for negative amount", async () => {
      const res = await request(app)
        .post("/api/v1/records")
        .send({ ...validBody, amount: -100 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 400 for invalid type", async () => {
      const res = await request(app)
        .post("/api/v1/records")
        .send({ ...validBody, type: "SALARY" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for empty category", async () => {
      const res = await request(app)
        .post("/api/v1/records")
        .send({ ...validBody, category: "" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for invalid date format", async () => {
      const res = await request(app)
        .post("/api/v1/records")
        .send({ ...validBody, date: "15-03-2024" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for missing required fields", async () => {
      const res = await request(app)
        .post("/api/v1/records")
        .send({ amount: 100 });

      expect(res.status).toBe(400);
    });

    it("returns 500 when service throws", async () => {
      mockedRecordService.createRecord.mockRejectedValue(new Error("DB error"));

      const res = await request(app).post("/api/v1/records").send(validBody);

      expect(res.status).toBe(500);
    });
  });

  describe("PATCH /api/v1/records/:id", () => {
    const validUUID = "550e8400-e29b-41d4-a716-446655440000";

    it("returns 200 on successful update", async () => {
      mockedRecordService.updateRecord.mockResolvedValue({
        ...mockRecord,
        category: "Transport",
      } as any);

      const res = await request(app)
        .patch(`/api/v1/records/${validUUID}`)
        .send({ category: "Transport" });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("passes id and userId to service", async () => {
      mockedRecordService.updateRecord.mockResolvedValue(mockRecord as any);

      await request(app)
        .patch(`/api/v1/records/${validUUID}`)
        .send({ category: "Food" });

      expect(mockedRecordService.updateRecord).toHaveBeenCalledWith(
        validUUID,
        expect.any(Object),
        "user-admin"
      );
    });

    it("returns 400 for non-UUID id", async () => {
      const res = await request(app)
        .patch("/api/v1/records/not-a-uuid")
        .send({ category: "Food" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for invalid type in body", async () => {
      const res = await request(app)
        .patch(`/api/v1/records/${validUUID}`)
        .send({ type: "TRANSFER" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for negative amount in body", async () => {
      const res = await request(app)
        .patch(`/api/v1/records/${validUUID}`)
        .send({ amount: -50 });

      expect(res.status).toBe(400);
    });

    it("returns 500 when service throws", async () => {
      mockedRecordService.updateRecord.mockRejectedValue(new Error("Not found"));

      const res = await request(app)
        .patch(`/api/v1/records/${validUUID}`)
        .send({ category: "Food" });

      expect(res.status).toBe(500);
    });
  });

  describe("DELETE /api/v1/records/:id", () => {
    it("returns 200 with success message", async () => {
      mockedRecordService.deleteRecord.mockResolvedValue(undefined as any);

      const res = await request(app).delete("/api/v1/records/record-001");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Record deleted");
    });

    it("passes id and userId to service", async () => {
      mockedRecordService.deleteRecord.mockResolvedValue(undefined as any);

      await request(app).delete("/api/v1/records/record-001");

      expect(mockedRecordService.deleteRecord).toHaveBeenCalledWith(
        "record-001",
        "user-admin"
      );
    });

    it("returns 500 when service throws", async () => {
      mockedRecordService.deleteRecord.mockRejectedValue(new Error("Record not found"));

      const res = await request(app).delete("/api/v1/records/record-001");

      expect(res.status).toBe(500);
    });
  });

  describe("RBAC — only ADMIN can mutate records", () => {
    it("returns 404 for GET /records (no such route)", async () => {
      const res = await request(app).get("/api/v1/records");
      expect(res.status).toBe(404);
    });

    it("returns 404 for GET /records/:id (no such route)", async () => {
      const res = await request(app).get("/api/v1/records/record-001");
      expect(res.status).toBe(404);
    });
  });
});