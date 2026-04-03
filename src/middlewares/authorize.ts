import { Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import logger from "../utils/logger";

export const authorize = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user;

      //  No user
      if (!user) {
        logger.warn("Unauthorized access attempt - no user", {
          path: req.originalUrl,
          method: req.method,
        });

        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      // Inactive user
      if (user.status === "INACTIVE") {
        logger.warn("Inactive user tried to access resource", {
          userId: user.id,
          role: user.role,
          path: req.originalUrl,
        });

        return res.status(403).json({
          success: false,
          message: "Account inactive",
        });
      }

      // Role not allowed
      if (!allowedRoles.includes(user.role)) {
        logger.warn("Forbidden access - insufficient role", {
          userId: user.id,
          role: user.role,
          allowedRoles,
          path: req.originalUrl,
        });

        return res.status(403).json({
          success: false,
          message: "Forbidden",
        });
      }

      // Success
      logger.info("Access granted", {
        userId: user.id,
        role: user.role,
        path: req.originalUrl,
      });

      next();
    } catch (error: any) {
      logger.error("Authorization middleware error", {
        error: error.message,
        stack: error.stack,
      });

      next(error);
    }
  };
};