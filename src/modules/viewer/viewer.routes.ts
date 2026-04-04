import { Router } from "express";
import { Role } from "@prisma/client";
import { auth } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";

import {
  getRecordsHandler,
  getRecordByIdHandler,
  getSummaryHandler,
  getRecentActivityHandler,
  getTrendsHandler,
} from "./viewer.controller";

import {
  getRecordsSchema,
  recentActivitySchema,
  trendsSchema,
} from "./viewer.validation";
import { validate } from "../../middlewares/validate.middleware";

const router = Router();

const allowedRoles = [Role.VIEWER, Role.ANALYST, Role.ADMIN];

router.get("/records", auth, authorize(allowedRoles), validate(getRecordsSchema), getRecordsHandler);
router.get("/records/:id", auth, authorize(allowedRoles), getRecordByIdHandler);
router.get("/dashboard/summary", auth, authorize(allowedRoles), getSummaryHandler);
router.get("/dashboard/recent-activity", auth, authorize(allowedRoles), validate(recentActivitySchema), getRecentActivityHandler);
router.get("/dashboard/trends", auth, authorize(allowedRoles), validate(trendsSchema), getTrendsHandler);

export default router;