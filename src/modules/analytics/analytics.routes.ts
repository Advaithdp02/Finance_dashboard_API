import { Router } from "express";
import { Role } from "@prisma/client";
import { auth } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { validate } from "../../middlewares/validate.middleware";

import {
  categoryBreakdownHandler,
  monthlyTrendsHandler,
  cashflowHandler,
  topExpensesHandler,
  userBreakdownHandler,
} from "./analytics.controller";

import {
  categoryBreakdownSchema,
  monthlyTrendsSchema,
  cashflowSchema,
  topExpensesSchema,
  userBreakdownSchema,
} from "./analytics.validation";

const router = Router();

router.use(auth, authorize([Role.ANALYST, Role.ADMIN]));

router.get("/category-breakdown", validate(categoryBreakdownSchema), categoryBreakdownHandler);
router.get("/monthly", validate(monthlyTrendsSchema), monthlyTrendsHandler);
router.get("/cashflow", validate(cashflowSchema), cashflowHandler);
router.get("/top-expenses", validate(topExpensesSchema), topExpensesHandler);
router.get("/user-breakdown", validate(userBreakdownSchema), userBreakdownHandler);

export default router;