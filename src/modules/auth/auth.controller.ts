import { Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service";
import logger from "../../utils/logger";

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      const result = await AuthService.login(email, password);

      return res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
      });
    } catch (error) {
      logger.error("Login controller error", error);
      next(error);
    }
  }
}