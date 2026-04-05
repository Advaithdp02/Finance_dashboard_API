import { Router } from "express";
import { healthCheckHandler } from "./health.controller";
import { rateLimit } from "../../middlewares/ratelimit.middleware";

const router = Router();
const checkRateLimit = rateLimit({
    window: 60, 
    limit: 60,
    keyPrefix: "auth:login",
    useUserId: false, 
  })
router.get("/", checkRateLimit, healthCheckHandler);

export default router;