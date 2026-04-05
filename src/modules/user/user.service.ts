import { PrismaClient, Role, Status } from "@prisma/client";
import bcrypt from "bcrypt";
import logger from "../../utils/logger";

const prisma = new PrismaClient();

export class UserService {
  // User Creation
  static async createUser(data: {
    name: string;
    email: string;
    password: string;
    role?: Role;
  }) {
    try {
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new Error("User already exists");
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);

      const user = await prisma.user.create({
        data: {
          name: data.name,
          email: data.email,
          password: hashedPassword,
          role: data.role ?? "VIEWER",
        },
      });

      return user;
    } catch (error) {
      logger.error("Error creating user", error);
      throw error;
    }
  }

  // Fetch User by ID
  static async getUserById(id: string) {
    try {
      const user = await prisma.user.findFirst({
        where: {
          id,
          deletedAt: null,
        },
      });

      if (!user) {
        throw new Error("User not found");
      }

      return user;
    } catch (error) {
      logger.error("Error fetching user", error);
      throw error;
    }
  }

  // fetch users by pagination
  static async getAllUsers(page = 1, limit = 10) {
    try {
      const skip = (page - 1) * limit;

      const users = await prisma.user.findMany({
        where: {
          deletedAt: null,
        },
        skip,
        take: limit,
        orderBy: {
          createdAt: "desc",
        },
      });

      const total = await prisma.user.count({
        where: { deletedAt: null },
      });

      return {
        data: users,
        meta: {
          total,
          page,
          limit,
        },
      };
    } catch (error) {
      logger.error("Error fetching users", error);
      throw error;
    }
  }

  //Updating User Role
  static async updateUserRole(id: string, role: Role) {
    try {
      const user = await prisma.user.update({
        where: { id },
        data: { role },
      });

      return user;
    } catch (error) {
      logger.error("Error updating role", error);
      throw error;
    }
  }

  //  Update User Status
  static async updateUserStatus(id: string, status: Status) {
    try {
      const user = await prisma.user.update({
        where: { id },
        data: { status },
      });

      return user;
    } catch (error) {
      logger.error("Error updating status", error);
      throw error;
    }
  }

  // Soft Delete User
  static async deleteUser(id: string) {
    try {
      const user = await prisma.user.update({
        where: { id },
        data: {
          deletedAt: new Date(),
        },
      });

      return user;
    } catch (error) {
      logger.error("Error deleting user", error);
      throw error;
    }
  }

  // Validate User
  static async validateUser(email: string, password: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new Error("Invalid credentials");
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        throw new Error("Invalid credentials");
      }

      return user;
    } catch (error) {
      logger.error("Error validating user", error);
      throw error;
    }
  }

  static async updateUser(
    id: string,
    data: {
      name?: string;
      email?: string;
      password?: string;
      role?: any; //wont't be updated
      status?: any; //wont be updated
    },
  ) {
    try {
      const existingUser = await prisma.user.findUnique({
        where: { id },
      });

      if (!existingUser || existingUser.deletedAt) {
        throw new Error("User not found");
      }

      let updatedData: any = { ...data };

      if (data.password) {
        const hashedPassword = await bcrypt.hash(data.password, 10);
        updatedData.password = hashedPassword;
      }

      const user = await prisma.user.update({
        where: { id },
        data: updatedData,
      });

      return user;
    } catch (error) {
      logger.error("Error updating user", error);
      throw error;
    }
  }
}
