import { Router } from "express";
import  userRoutes  from "../user/user.route"
import authRotes from "../auth/auth.route";
import viewerRoutes from "../viewer/viewer.routes";
import analyticRoutes from "../analytics/analytics.routes";
import recordRoutes from "../record/record.route";
import healthRoutes from "../health/health.route";

const router = Router();

router.use("/v1/users",userRoutes)
router.use("/v1/auth",authRotes);
router.use("/v1/viewer", viewerRoutes);
router.use("/v1/analytics", analyticRoutes);
router.use("/v1/records", recordRoutes);
router.use("/v1/health", healthRoutes);


export default router;