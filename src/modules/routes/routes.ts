import { Router } from "express";
import  userRoutes  from "../user/user.route"
const router = Router();

router.use("/v1/users",userRoutes)

export default router;