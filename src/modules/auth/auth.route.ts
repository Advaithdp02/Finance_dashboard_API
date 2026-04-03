import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validate } from "../../middlewares/validate.middleware";
import { loginSchema } from "./auth.validation";

const router = Router();

router.post("/login", validate(loginSchema), AuthController.login);

export default router;