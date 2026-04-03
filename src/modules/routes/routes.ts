import { Router } from "express";
import  userRoutes  from "../user/user.route"
import authRotes from "../auth/auth.route";


const router = Router();

router.use("/v1/users",userRoutes)
router.use("/v1/auth",authRotes);

export default router;