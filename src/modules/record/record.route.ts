import { Router } from "express";
import { Role } from "@prisma/client";
import { auth } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { validate } from "../../middlewares/validate.middleware";

import * as RecordController from "./record.controller";
import {
  createRecordSchema,
  updateRecordSchema,
} from "./record.validation";
import { rateLimit } from "../../middlewares/ratelimit.middleware";

const router = Router();
const recordLimiter = rateLimit({
  window: 60,
  limit: 100, 
  keyPrefix: "record",
  useUserId: true,
});
router.use(auth, authorize([Role.ADMIN]),recordLimiter);


router.post("/",validate(createRecordSchema),RecordController.createRecordHandler);

router.patch("/:id",validate(updateRecordSchema),RecordController.updateRecordHandler);

router.delete("/:id",RecordController.deleteRecordHandler);

export default router;
