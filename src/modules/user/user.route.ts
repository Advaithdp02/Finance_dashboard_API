import { Router } from "express";
import { UserController } from "./user.controller";
import { authorize } from "../../middlewares/authorize";
import { Role } from "@prisma/client";

const router = Router();

// Shared
router.get("/:id", authorize([Role.ADMIN, Role.ANALYST]), UserController.getUserById);

// Self
router.patch("/self", UserController.updateSelf);

// Admin only
router.post("/", authorize([Role.ADMIN]), UserController.createUser);
router.get("/", authorize([Role.ADMIN]), UserController.getAllUsers);
router.patch("/:id/role", authorize([Role.ADMIN]), UserController.updateUserRole);
router.patch("/:id/status", authorize([Role.ADMIN]), UserController.updateUserStatus);
router.delete("/:id", authorize([Role.ADMIN]), UserController.deleteUser);

export default router;