import { Router } from "express";
import  userRoutes  from "../user/user.route"
import authRotes from "../auth/auth.route";
import viewerRoutes from "../viewer/viewer.routes";
import analyticRoutes from "../analytics/analytics.routes";


const router = Router();

router.use("/v1/users",userRoutes)
router.use("/v1/auth",authRotes);
router.use("/v1/viewer", viewerRoutes);
router.use("/v1/analytics", analyticRoutes);;

export default router;