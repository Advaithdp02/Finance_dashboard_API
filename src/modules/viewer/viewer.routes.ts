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
import { rateLimit } from "../../middlewares/ratelimit.middleware";

const router = Router();

const allowedRoles = [Role.VIEWER, Role.ANALYST, Role.ADMIN];

const viewerLimiter = rateLimit({
  window: 60, 
  limit: 120, 
  keyPrefix: "viewer",
  useUserId: true,
});

router.use(auth, authorize(allowedRoles),viewerLimiter);

router.get("/records",validate(getRecordsSchema), getRecordsHandler);
router.get("/records/:id",getRecordByIdHandler);
router.get("/dashboard/summary",getSummaryHandler);
router.get("/dashboard/recent-activity",validate(recentActivitySchema), getRecentActivityHandler);
router.get("/dashboard/trends",validate(trendsSchema), getTrendsHandler);

export default router;