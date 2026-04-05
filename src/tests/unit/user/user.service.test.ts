import "../../helpers/prismaMock";
import { prismaMock } from "../../helpers/prismaMock";
import { mockFullUser, mockFullAdminUser } from "../../helpers/fixtures";
import { UserService } from "../../../modules/user/user.service";

jest.mock("bcrypt", () => ({
  hash: jest.fn(() => "$2b$10$hashedpassword"),
  compare: jest.fn(),
}));

import bcrypt from "bcrypt";
const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe("UserService", () => {
  describe("createUser", () => {
    it("creates a user with hashed password", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue(mockFullUser as any);

      const result = await UserService.createUser({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });

      expect(mockedBcrypt.hash).toHaveBeenCalledWith("password123", 10);
      expect(prismaMock.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: "test@example.com",
            role: "VIEWER",
          }),
        })
      );
      expect(result.id).toBe(mockFullUser.id);
    });

    it("defaults role to VIEWER when not provided", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue(mockFullUser as any);

      await UserService.createUser({
        name: "Test",
        email: "test@example.com",
        password: "password123",
      });

      expect(prismaMock.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ role: "VIEWER" }),
        })
      );
    });

    it("assigns provided role when given", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        ...mockFullUser,
        role: "ADMIN",
      } as any);

      await UserService.createUser({
        name: "Admin",
        email: "admin@example.com",
        password: "password123",
        role: "ADMIN" as any,
      });

      expect(prismaMock.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ role: "ADMIN" }),
        })
      );
    });

    it("throws if user already exists", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockFullUser as any);

      await expect(
        UserService.createUser({
          name: "Test",
          email: "test@example.com",
          password: "password123",
        })
      ).rejects.toThrow("User already exists");
    });
  });

  describe("getUserById", () => {
    it("returns user when found", async () => {
      prismaMock.user.findFirst.mockResolvedValue(mockFullUser as any);

      const result = await UserService.getUserById("user-001");

      expect(prismaMock.user.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "user-001", deletedAt: null },
        })
      );
      expect(result.id).toBe("user-001");
    });

    it("throws when user not found", async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);

      await expect(UserService.getUserById("ghost-id")).rejects.toThrow(
        "User not found"
      );
    });
  });

  describe("getAllUsers", () => {
    it("returns paginated users with meta", async () => {
      prismaMock.user.findMany.mockResolvedValue([mockFullUser] as any);
      prismaMock.user.count.mockResolvedValue(1);

      const result = await UserService.getAllUsers(1, 10);

      expect(result.data).toHaveLength(1);
      expect(result.meta).toEqual({ total: 1, page: 1, limit: 10 });
    });

    it("calculates correct skip for page 2", async () => {
      prismaMock.user.findMany.mockResolvedValue([]);
      prismaMock.user.count.mockResolvedValue(25);

      await UserService.getAllUsers(2, 10);

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 10 })
      );
    });

    it("filters out soft deleted users", async () => {
      prismaMock.user.findMany.mockResolvedValue([]);
      prismaMock.user.count.mockResolvedValue(0);

      await UserService.getAllUsers(1, 10);

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null },
        })
      );
    });

    it("orders by createdAt descending", async () => {
      prismaMock.user.findMany.mockResolvedValue([]);
      prismaMock.user.count.mockResolvedValue(0);

      await UserService.getAllUsers(1, 10);

      expect(prismaMock.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: "desc" },
        })
      );
    });
  });

  describe("updateUserRole", () => {
    it("updates and returns user with new role", async () => {
      const updated = { ...mockFullUser, role: "ADMIN" };
      prismaMock.user.update.mockResolvedValue(updated as any);

      const result = await UserService.updateUserRole("user-001", "ADMIN" as any);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "user-001" },
        data: { role: "ADMIN" },
      });
      expect(result.role).toBe("ADMIN");
    });
  });

  describe("updateUserStatus", () => {
    it("updates and returns user with new status", async () => {
      const updated = { ...mockFullUser, status: "INACTIVE" };
      prismaMock.user.update.mockResolvedValue(updated as any);

      const result = await UserService.updateUserStatus("user-001", "INACTIVE" as any);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "user-001" },
        data: { status: "INACTIVE" },
      });
      expect(result.status).toBe("INACTIVE");
    });
  });

  describe("deleteUser", () => {
    it("sets deletedAt to soft delete the user", async () => {
      prismaMock.user.update.mockResolvedValue({
        ...mockFullUser,
        deletedAt: new Date(),
      } as any);

      await UserService.deleteUser("user-001");

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: "user-001" },
        data: { deletedAt: expect.any(Date) },
      });
    });
  });

  describe("updateUser (self)", () => {
    it("updates name without touching password", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockFullUser as any);
      prismaMock.user.update.mockResolvedValue({
        ...mockFullUser,
        name: "New Name",
      } as any);

      const result = await UserService.updateUser("user-001", { name: "New Name" });

      expect(mockedBcrypt.hash).not.toHaveBeenCalled();
      expect(result.name).toBe("New Name");
    });

    it("hashes password when password is in update data", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockFullUser as any);
      prismaMock.user.update.mockResolvedValue(mockFullUser as any);

      await UserService.updateUser("user-001", { password: "newpassword" });

      expect(mockedBcrypt.hash).toHaveBeenCalledWith("newpassword", 10);
    });

    it("throws when user not found on update", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        UserService.updateUser("ghost-id", { name: "Ghost" })
      ).rejects.toThrow("User not found");
    });

    it("throws when user is soft deleted", async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...mockFullUser,
        deletedAt: new Date(),
      } as any);

      await expect(
        UserService.updateUser("user-001", { name: "Ghost" })
      ).rejects.toThrow("User not found");
    });
  });

  describe("validateUser", () => {
    it("returns user on valid credentials", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockFullUser as any);
      (mockedBcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await UserService.validateUser(
        "test@example.com",
        "password123"
      );

      expect(result.id).toBe(mockFullUser.id);
    });

    it("throws on invalid email", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        UserService.validateUser("unknown@example.com", "password")
      ).rejects.toThrow("Invalid credentials");
    });

    it("throws on wrong password", async () => {
      prismaMock.user.findUnique.mockResolvedValue(mockFullUser as any);
      (mockedBcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        UserService.validateUser("test@example.com", "wrongpassword")
      ).rejects.toThrow("Invalid credentials");
    });
  });
});