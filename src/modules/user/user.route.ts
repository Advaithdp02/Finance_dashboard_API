import { Router } from "express";
import { UserController } from "./user.controller";
import { authorize } from "../../middlewares/authorize.middleware";
import { Role } from "@prisma/client";
import { validate } from "../../middlewares/validate.middleware";
import { createUserSchema, updateUserRoleSchema, updateUserSchema, updateUserStatusSchema, userIdParamSchema, userQuerySchema } from "./user.validation";

const router = Router();

// Shared
router.get("/:id", authorize([Role.ADMIN, Role.ANALYST]),validate(userIdParamSchema),UserController.getUserById);

// Self
router.patch("/self",validate(updateUserSchema), UserController.updateSelf);

// Admin only
router.post("/", authorize([Role.ADMIN]),validate(createUserSchema), UserController.createUser);
router.get("/", authorize([Role.ADMIN]),validate(userQuerySchema), UserController.getAllUsers);
router.patch("/:id/role", authorize([Role.ADMIN]), validate(updateUserRoleSchema), UserController.updateUserRole);
router.patch("/:id/status", authorize([Role.ADMIN]), validate(updateUserStatusSchema), UserController.updateUserStatus);
router.delete("/:id", authorize([Role.ADMIN]), validate(userIdParamSchema), UserController.deleteUser);

export default router;