import { loginSchema } from "../../../modules/auth/auth.validation";

describe("AuthValidation", () => {
  describe("loginSchema", () => {
    it("accepts valid email and password", () => {
      const result = loginSchema.safeParse({
        body: { email: "user@example.com", password: "secret123" },
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid email format", () => {
      const result = loginSchema.safeParse({
        body: { email: "not-an-email", password: "secret123" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects password shorter than 6 characters", () => {
      const result = loginSchema.safeParse({
        body: { email: "user@example.com", password: "123" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing email", () => {
      const result = loginSchema.safeParse({
        body: { password: "secret123" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing password", () => {
      const result = loginSchema.safeParse({
        body: { email: "user@example.com" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects extra fields due to strict mode", () => {
      const result = loginSchema.safeParse({
        body: { email: "user@example.com", password: "secret123", extra: "field" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects empty body", () => {
      const result = loginSchema.safeParse({ body: {} });
      expect(result.success).toBe(false);
    });
  });
});