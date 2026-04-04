import { Router } from "express";
import { Role } from "@prisma/client";
import { auth } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/authorize.middleware";
import { validate } from "../../middlewares/validate.middleware";

import * as RecordController from "./record.controller";
import {
  createRecordSchema,
  updateRecordSchema,
  getRecordsSchema,
} from "./record.validation";

const router = Router();

router.post("/",auth,authorize([Role.ADMIN]),validate(createRecordSchema),RecordController.createRecordHandler);

router.get("/",auth,authorize([Role.ADMIN, Role.ANALYST]),validate(getRecordsSchema),RecordController.getRecordsHandler);

router.patch("/:id",auth,authorize([Role.ADMIN]),validate(updateRecordSchema),RecordController.updateRecordHandler);

router.delete("/:id",auth,authorize([Role.ADMIN]),RecordController.deleteRecordHandler);

export default router;
