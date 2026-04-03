import { Router } from "express";
import { UserController } from "./user.controller";
import { authorize } from "../../middlewares/authorize.middleware";
import { Role } from "@prisma/client";
import { validate } from "../../middlewares/validate.middleware";
import { createUserSchema, updateUserRoleSchema, updateUserSchema, updateUserStatusSchema, userIdParamSchema, userQuerySchema } from "./user.validation";
import { auth } from "../../middlewares/auth.middleware";

const router = Router();

// Shared
router.get("/:id",auth, authorize([Role.ADMIN, Role.ANALYST]),validate(userIdParamSchema),UserController.getUserById);

// Self
router.patch("/self",auth,validate(updateUserSchema), UserController.updateSelf);

// Admin only
router.post("/", auth, authorize([Role.ADMIN]),validate(createUserSchema), UserController.createUser);
router.get("/", auth, authorize([Role.ADMIN]),validate(userQuerySchema), UserController.getAllUsers);
router.patch("/:id/role", auth, authorize([Role.ADMIN]), validate(updateUserRoleSchema), UserController.updateUserRole);
router.patch("/:id/status", auth, authorize([Role.ADMIN]), validate(updateUserStatusSchema), UserController.updateUserStatus);
router.delete("/:id", auth, authorize([Role.ADMIN]), validate(userIdParamSchema), UserController.deleteUser);

export default router;