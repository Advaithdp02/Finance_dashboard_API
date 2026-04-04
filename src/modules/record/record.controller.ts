import { Request, Response, NextFunction } from "express";
import * as RecordService from "./record.service";
import logger from "../../utils/logger";

export const createRecordHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const record = await RecordService.createRecord(
      req.body,
      req.user!.id
    );

    res.status(201).json({
      success: true,
      data: record,
    });
  } catch (err) {
    logger.error("Error creating record", { err });
    next(err);
  }
};

export const getRecordsHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const records = await RecordService.getRecords(
      req.query,
      req.user!.id
    );

    res.json({
      success: true,
      data: records,
    });
  } catch (err) {
    logger.error("Error fetching records", { err });
    next(err);
  }
};

export const updateRecordHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const record = await RecordService.updateRecord(
      req.params.id as string,
      req.body,
      req.user!.id
    );

    res.json({
      success: true,
      data: record,
    });
  } catch (err) {
    logger.error("Error updating record", { err });
    next(err);
  }
};

export const deleteRecordHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    await RecordService.deleteRecord(
      req.params.id as string,
      req.user!.id
    );

    res.json({
      success: true,
      message: "Record deleted",
    });
  } catch (err) {
    logger.error("Error deleting record", { err });
    next(err);
  }
};