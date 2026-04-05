import request from "supertest";
import express, { Express, Request, Response, NextFunction } from "express";
import authRouter from "../../../modules/auth/auth.route";

jest.mock("../../../modules/auth/auth.service");
jest.mock("../../../middlewares/validate.middleware", () => ({
  validate: (schema: any) => (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse({ body: req.body });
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

import { AuthService } from "../../../modules/auth/auth.service";

const mockedAuthService = AuthService as jest.Mocked<typeof AuthService>;

function buildApp(): Express {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/auth", authRouter);
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ success: false, error: err.message });
  });
  return app;
}

describe("Auth Routes — Integration", () => {
  let app: Express;

  beforeEach(() => {
    app = buildApp();
    jest.clearAllMocks();
  });

  describe("POST /api/v1/auth/login", () => {
    it("returns 200 with user and token on valid credentials", async () => {
      (mockedAuthService.login as jest.Mock).mockResolvedValue({
        user: { id: "user-001", email: "test@example.com", role: "ANALYST" },
        token: "mock.jwt.token",
      });

      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "test@example.com", password: "password123" });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBe("mock.jwt.token");
      expect(res.body.message).toBe("Login successful");
    });

    it("returns 400 for invalid email format", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "not-an-email", password: "password123" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 400 for password shorter than 6 characters", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "test@example.com", password: "abc" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("returns 400 for missing email", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ password: "password123" });

      expect(res.status).toBe(400);
    });

    it("returns 400 for missing password", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "test@example.com" });

      expect(res.status).toBe(400);
    });

    it("returns 500 when service throws invalid credentials", async () => {
      (mockedAuthService.login as jest.Mock).mockRejectedValue(
        new Error("Invalid credentials")
      );

      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "test@example.com", password: "wrongpassword" });

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("Invalid credentials");
    });

    it("returns 500 when account is inactive", async () => {
      (mockedAuthService.login as jest.Mock).mockRejectedValue(
        new Error("Account is inactive")
      );

      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "test@example.com", password: "password123" });

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("Account is inactive");
    });

    it("does not expose password in response", async () => {
      (mockedAuthService.login as jest.Mock).mockResolvedValue({
        user: { id: "u1", email: "test@example.com" },
        token: "jwt",
      });

      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: "test@example.com", password: "password123" });

      expect(JSON.stringify(res.body)).not.toContain("password123");
    });
  });
});