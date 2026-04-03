import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role, Status } from "@prisma/client";
import logger from "../utils/logger";

export const auth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      logger.warn("No token provided", { path: req.originalUrl });

      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      id: string;
      role: string;
      status: string;
    };
    
    if (!Object.values(Role).includes(decoded.role as Role)) {
      logger.warn("Invalid role in token", { role: decoded.role });
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    if (!Object.values(Status).includes(decoded.status as Status)) {
      logger.warn("Invalid status in token", { status: decoded.status });
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    req.user = {
      id: decoded.id,
      role: decoded.role as Role,
      status: decoded.status as Status,
    };

    next();
  } catch (error: any) {
    logger.warn("Invalid token", {
      error: error.message,
    });

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};