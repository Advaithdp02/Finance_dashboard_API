import { Request, Response, NextFunction } from "express";
import redisClient from "../config/redis";
import logger from "../utils/logger";

interface RateLimitOptions {
  window: number; // seconds
  limit: number;
  keyPrefix: string;
  useUserId?: boolean;
}

export const rateLimit = (options: RateLimitOptions) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      let identifier: string;

      
      if (options.useUserId) {
        if (!req.user?.id) {
          return res.status(401).json({ message: "Unauthorized" });
        }
        identifier = `user:${req.user.id}`;
      } else {
        const ip = req.ip || req.socket.remoteAddress || "unknown";
        identifier = `ip:${ip}`;
      }

      const key = `${options.keyPrefix}:${identifier}`;

      
      const current = await redisClient.incr(key);

     
      if (current === 1) {
        await redisClient.expire(key, options.window);
      }

      
      if (current > options.limit) {
        logger.warn("Rate limit exceeded", {
          key,
          identifier,
          count: current,
        });

        return res.status(429).json({
          success: false,
          message: "Too many requests, please try again later",
        });
      }

      next();
    } catch (err: any) {
      logger.error("Rate limit error", { error: err.message });
      next(); 
    }
  };
};