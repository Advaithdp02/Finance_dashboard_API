import request from "supertest";
import express, { Express, Request, Response, NextFunction } from "express";
import userRouter from "../../../modules/user/user.route";

jest.mock("../../../modules/user/user.service");
jest.mock("../../../middlewares/validate.middleware", () => ({
  validate: (schema: any) => (req: Request, res: Response, next: NextFunction) => {
    const toValidate: Record<string, unknown> = {};
    if (Object.keys(req.body || {}).length) toValidate.body = req.body;
    if (Object.keys(req.params || {}).length) toValidate.params = req.params;
    if (Object.keys(req.query || {}).length) toValidate.query = req.query;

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

import { UserService } from "../../../modules/user/user.service";

const mockedUserService = UserService as jest.Mocked<typeof UserService>;

const mockUser = {
  id: "user-001",
  name: "Test User",
  email: "test@example.com",
  role: "ANALYST",
  status: "ACTIVE",
  createdAt: new Date().toISOString(),
  deletedAt: null,
};

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/users", userRouter);
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ success: false, error: err.message });
  });
  return app;
}

describe("User Routes — Integration", () => {
  let app: Express;

  beforeEach(() => {
    app = buildApp();
    jest.clearAllMocks();
  });

  describe("POST /api/v1/users", () => {
    it("returns 201 on successful user creation", async () => {
      (mockedUserService.createUser as jest.Mock).mockResolvedValue(mockUser);

      const res = await request(app)
        .post("/api/v1/users")
        .send({ name: "Test User", email: "test@example.com", password: "secret123" });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("User created successfully");
      expect(res.body.data.email).toBe("test@example.com");
    });

    it("returns 400 for invalid email", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .send({ name: "Test", email: "bad-email", password: "secret123" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 400 for short password", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .send({ name: "Test", email: "test@example.com", password: "abc" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for short name", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .send({ name: "J", email: "test@example.com", password: "secret123" });

      expect(res.status).toBe(400);
    });

    it("returns 500 when user already exists", async () => {
      (mockedUserService.createUser as jest.Mock).mockRejectedValue(
        new Error("User already exists")
      );

      const res = await request(app)
        .post("/api/v1/users")
        .send({ name: "Test", email: "test@example.com", password: "secret123" });

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("User already exists");
    });
  });

  describe("GET /api/v1/users", () => {
    it("returns 200 with paginated users", async () => {
      (mockedUserService.getAllUsers as jest.Mock).mockResolvedValue({
        data: [mockUser],
        meta: { total: 1, page: 1, limit: 10 },
      });

      const res = await request(app).get("/api/v1/users");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.data).toHaveLength(1);
      expect(res.body.data.meta.total).toBe(1);
    });

    it("passes page and limit to service", async () => {
      (mockedUserService.getAllUsers as jest.Mock).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 2, limit: 5 },
      });

      await request(app).get("/api/v1/users?page=2&limit=5");

      expect(mockedUserService.getAllUsers).toHaveBeenCalledWith(2, 5);
    });

    it("uses defaults when page and limit are omitted", async () => {
      (mockedUserService.getAllUsers as jest.Mock).mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10 },
      });

      await request(app).get("/api/v1/users");

      expect(mockedUserService.getAllUsers).toHaveBeenCalledWith(1, 10);
    });
  });

  describe("GET /api/v1/users/:id", () => {
    it("returns 200 with user when found", async () => {
      (mockedUserService.getUserById as jest.Mock).mockResolvedValue(mockUser);

      const res = await request(app).get(
        "/api/v1/users/550e8400-e29b-41d4-a716-446655440000"
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(mockUser.id);
    });

    it("returns 400 for non-UUID id param", async () => {
      const res = await request(app).get("/api/v1/users/not-a-uuid");

      expect(res.status).toBe(400);
    });

    it("returns 500 when user not found", async () => {
      (mockedUserService.getUserById as jest.Mock).mockRejectedValue(
        new Error("User not found")
      );

      const res = await request(app).get(
        "/api/v1/users/550e8400-e29b-41d4-a716-446655440000"
      );

      expect(res.status).toBe(500);
    });
  });

  describe("PATCH /api/v1/users/self", () => {
    it("returns 200 on successful profile update", async () => {
      (mockedUserService.updateUser as jest.Mock).mockResolvedValue({
        ...mockUser,
        name: "Updated Name",
      });

      const res = await request(app)
        .patch("/api/v1/users/self")
        .send({ name: "Updated Name" });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("Profile updated");
    });

    it("returns 400 when body is empty", async () => {
      const res = await request(app).patch("/api/v1/users/self").send({});

      expect(res.status).toBe(400);
    });

    it("returns 400 for extra fields (strict mode)", async () => {
      const res = await request(app)
        .patch("/api/v1/users/self")
        .send({ name: "Test", role: "ADMIN" });

      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/v1/users/:id/role", () => {
    it("returns 200 on successful role update", async () => {
      (mockedUserService.updateUserRole as jest.Mock).mockResolvedValue({
        ...mockUser,
        role: "ADMIN",
      });

      const res = await request(app)
        .patch("/api/v1/users/550e8400-e29b-41d4-a716-446655440000/role")
        .send({ role: "ADMIN" });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("Role updated");
    });

    it("returns 400 for invalid role", async () => {
      const res = await request(app)
        .patch("/api/v1/users/550e8400-e29b-41d4-a716-446655440000/role")
        .send({ role: "SUPERUSER" });

      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/v1/users/:id/status", () => {
    it("returns 200 on successful status update", async () => {
      (mockedUserService.updateUserStatus as jest.Mock).mockResolvedValue({
        ...mockUser,
        status: "INACTIVE",
      });

      const res = await request(app)
        .patch("/api/v1/users/550e8400-e29b-41d4-a716-446655440000/status")
        .send({ status: "INACTIVE" });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("Status updated");
    });

    it("returns 400 for invalid status", async () => {
      const res = await request(app)
        .patch("/api/v1/users/550e8400-e29b-41d4-a716-446655440000/status")
        .send({ status: "BANNED" });

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/v1/users/:id", () => {
    it("returns 200 with soft delete message", async () => {
      (mockedUserService.deleteUser as jest.Mock).mockResolvedValue(undefined);

      const res = await request(app).delete(
        "/api/v1/users/550e8400-e29b-41d4-a716-446655440000"
      );

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("User deleted (soft)");
    });

    it("returns 400 for non-UUID id", async () => {
      const res = await request(app).delete("/api/v1/users/not-a-uuid");

      expect(res.status).toBe(400);
    });
  });
});