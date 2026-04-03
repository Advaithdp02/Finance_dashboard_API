import { Request, Response, NextFunction } from "express";
import { UserService } from "./user.service";
import { Role, Status } from "@prisma/client";
import logger from "../../utils/logger";


const sendResponse = (res: Response, status: number, data: any, message?: string) => {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
};

export class UserController {

  // Create User 
    static async createUser(req: Request, res: Response, next: NextFunction) {
        try {
        const user = await UserService.createUser(req.body);

        return sendResponse(res, 201, user, "User created successfully");
        } catch (error) {
        logger.error("Create user failed", error);
        next(error);
        }
    }

  // Get All Users
    static async getAllUsers(req: Request, res: Response, next: NextFunction) {
        try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;

        const users = await UserService.getAllUsers(page, limit);

        return sendResponse(res, 200, users);
        } catch (error) {
        logger.error("Get users failed", error);
        next(error);
        }
  }

  //Get User by ID
    static async getUserById(req: Request, res: Response, next: NextFunction) {
        try {
        const { id } = req.params as { id: string };

        const user = await UserService.getUserById(id);

        return sendResponse(res, 200, user);
        } catch (error) {
        logger.error("Get user failed", error);
        next(error);
        }
  }

  // Update Self 
  static async updateSelf(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user.id; 

      const updatedUser = await UserService.updateUser(userId, req.body);

      return sendResponse(res, 200, updatedUser, "Profile updated");
    } catch (error) {
      logger.error("Update self failed", error);
      next(error);
    }
  }

  // Admin: Update Role
  static async updateUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params as { id: string };
      const { role } = req.body as { role: Role };

      const user = await UserService.updateUserRole(id, role);

      return sendResponse(res, 200, user, "Role updated");
    } catch (error) {
      logger.error("Update role failed", error);
      next(error);
    }
  }

  // Admin: Update Status
  static async updateUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params as { id:string };
      const { status } = req.body as { status: Status };

      const user = await UserService.updateUserStatus(id, status);

      return sendResponse(res, 200, user, "Status updated");
    } catch (error) {
      logger.error("Update status failed", error);
      next(error);
    }
  }

  // Soft Delete
  static async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params as { id: string };

      await UserService.deleteUser(id);

      return sendResponse(res, 200, null, "User deleted (soft)");
    } catch (error) {
      logger.error("Delete user failed", error);
      next(error);
    }
  }
}