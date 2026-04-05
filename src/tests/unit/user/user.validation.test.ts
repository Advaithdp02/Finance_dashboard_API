import {
  createUserSchema,
  updateUserSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamSchema,
  userQuerySchema,
} from "../../../modules/user/user.validation";

describe("UserValidation", () => {
  describe("createUserSchema", () => {
    it("accepts valid user creation data", () => {
      const result = createUserSchema.safeParse({
        body: { name: "John Doe", email: "john@example.com", password: "secret123" },
      });
      expect(result.success).toBe(true);
    });

    it("accepts optional role", () => {
      const result = createUserSchema.safeParse({
        body: {
          name: "John",
          email: "john@example.com",
          password: "secret123",
          role: "ADMIN",
        },
      });
      expect(result.success).toBe(true);
    });

    it("rejects name shorter than 2 characters", () => {
      const result = createUserSchema.safeParse({
        body: { name: "J", email: "john@example.com", password: "secret123" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects invalid email", () => {
      const result = createUserSchema.safeParse({
        body: { name: "John", email: "not-email", password: "secret123" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects password shorter than 6 characters", () => {
      const result = createUserSchema.safeParse({
        body: { name: "John", email: "john@example.com", password: "abc" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects extra fields due to strict mode", () => {
      const result = createUserSchema.safeParse({
        body: {
          name: "John",
          email: "john@example.com",
          password: "secret123",
          hack: "field",
        },
      });
      expect(result.success).toBe(false);
    });
  });

  describe("updateUserSchema", () => {
    it("accepts partial update with only name", () => {
      const result = updateUserSchema.safeParse({
        body: { name: "New Name" },
      });
      expect(result.success).toBe(true);
    });

    it("accepts partial update with only email", () => {
      const result = updateUserSchema.safeParse({
        body: { email: "new@example.com" },
      });
      expect(result.success).toBe(true);
    });

    it("accepts partial update with only password", () => {
      const result = updateUserSchema.safeParse({
        body: { password: "newpassword" },
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty body (no fields provided)", () => {
      const result = updateUserSchema.safeParse({ body: {} });
      expect(result.success).toBe(false);
    });

    it("rejects extra fields due to strict mode", () => {
      const result = updateUserSchema.safeParse({
        body: { name: "John", role: "ADMIN" },
      });
      expect(result.success).toBe(false);
    });
  });

  describe("updateUserRoleSchema", () => {
    it("accepts valid role ADMIN", () => {
      const result = updateUserRoleSchema.safeParse({
        body: { role: "ADMIN" },
      });
      expect(result.success).toBe(true);
    });

    it("accepts valid role VIEWER", () => {
      const result = updateUserRoleSchema.safeParse({
        body: { role: "VIEWER" },
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid role value", () => {
      const result = updateUserRoleSchema.safeParse({
        body: { role: "SUPERUSER" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing role", () => {
      const result = updateUserRoleSchema.safeParse({ body: {} });
      expect(result.success).toBe(false);
    });
  });

  describe("updateUserStatusSchema", () => {
    it("accepts ACTIVE status", () => {
      const result = updateUserStatusSchema.safeParse({
        body: { status: "ACTIVE" },
      });
      expect(result.success).toBe(true);
    });

    it("accepts INACTIVE status", () => {
      const result = updateUserStatusSchema.safeParse({
        body: { status: "INACTIVE" },
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid status", () => {
      const result = updateUserStatusSchema.safeParse({
        body: { status: "BANNED" },
      });
      expect(result.success).toBe(false);
    });
  });

  describe("userIdParamSchema", () => {
    it("accepts valid UUID", () => {
      const result = userIdParamSchema.safeParse({
        params: { id: "550e8400-e29b-41d4-a716-446655440000" },
      });
      expect(result.success).toBe(true);
    });

    it("rejects non-UUID string", () => {
      const result = userIdParamSchema.safeParse({
        params: { id: "not-a-uuid" },
      });
      expect(result.success).toBe(false);
    });

    it("rejects missing id", () => {
      const result = userIdParamSchema.safeParse({ params: {} });
      expect(result.success).toBe(false);
    });
  });

  describe("userQuerySchema", () => {
    it("accepts empty query", () => {
      const result = userQuerySchema.safeParse({ query: {} });
      expect(result.success).toBe(true);
    });

    it("accepts optional page and limit as strings", () => {
      const result = userQuerySchema.safeParse({
        query: { page: "2", limit: "20" },
      });
      expect(result.success).toBe(true);
    });

    it("accepts only page", () => {
      const result = userQuerySchema.safeParse({ query: { page: "1" } });
      expect(result.success).toBe(true);
    });
  });
});