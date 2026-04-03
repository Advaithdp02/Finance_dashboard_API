import prisma from "../../config/prisma";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import logger from "../../utils/logger";
import { SignOptions } from "jsonwebtoken";

export class AuthService {
  static async login(email: string, password: string) {
    try {
      logger.info("Login attempt", { email });

      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user || user.deletedAt) {
        logger.warn("Login failed - user not found", { email });
        throw new Error("Invalid credentials");
      }

      if (user.status === "INACTIVE") {
        logger.warn("Login blocked - inactive user", { userId: user.id });
        throw new Error("Account is inactive");
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        logger.warn("Login failed - wrong password", { email });
        throw new Error("Invalid credentials");
      }

      const token = jwt.sign(
        {
          id: user.id,
          role: user.role,
          status: user.status,
        },
        process.env.JWT_SECRET as string,
        {
          expiresIn: (process.env.JWT_EXPIRES_IN ||
            "1d") as SignOptions["expiresIn"],
        },
      );

      logger.info("Login successful", { userId: user.id });

      return {
        user,
        token,
      };
    } catch (error: any) {
      logger.error("Auth login error", {
        error: error.message,
      });
      throw error;
    }
  }
}
