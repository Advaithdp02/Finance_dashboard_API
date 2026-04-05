import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validate } from "../../middlewares/validate.middleware";
import { loginSchema } from "./auth.validation";
import { rateLimit } from "../../middlewares/ratelimit.middleware";

const router = Router();

router.post("/login",rateLimit({
    window: 60, 
    limit: 5,
    keyPrefix: "auth:login",
    useUserId: false, 
  }), validate(loginSchema), AuthController.login);

export default router;