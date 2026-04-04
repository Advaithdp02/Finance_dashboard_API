import { Request, Response, NextFunction } from "express";
import logger from "../../utils/logger";
import {
  getRecords,
  getRecordById,
  getDashboardSummary,
  getRecentActivity,
  getTrends,
} from "./viewer.service";
import { recentActivitySchema } from "./viewer.validation";

export const getRecordsHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    logger.info("Fetching viewer records", { userId: req.user?.id });
    const query = {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
      sortBy: (req.query.sortBy as "amount" | "date") || "date",
      order: (req.query.order as "asc" | "desc") || "desc",
      type: req.query.type as "INCOME" | "EXPENSE" | undefined,
      category: req.query.category as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    };

    const result = await getRecords(query);

    logger.info("Viewer records fetched successfully", {
      userId: req.user?.id,
      total: result.pagination.total,
    });

    res.status(200).json({ success: true, ...result });
  } catch (error) {
    logger.error("Error fetching viewer records", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
};

export const getRecordByIdHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params as { id: string };
    logger.info("Fetching viewer record by id", { userId: req.user?.id, id });

    const record = await getRecordById(id);

    if (!record) {
      res.status(404).json({ success: false, error: "Record not found" });
      return;
    }

    logger.info("Viewer record fetched successfully", {
      userId: req.user?.id,
      id,
    });

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    logger.error("Error fetching viewer record by id", {
      userId: req.user?.id,
      id: req.params.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
};

export const getSummaryHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    logger.info("Fetching dashboard summary", { userId: req.user?.id });

    const data = await getDashboardSummary();

    logger.info("Dashboard summary fetched successfully", {
      userId: req.user?.id,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching dashboard summary", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
};

export const getRecentActivityHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    logger.info("Fetching recent activity", { userId: req.user?.id });
    
    const parsed= recentActivitySchema.parse(req.query);

    const data = await getRecentActivity(parsed);

    logger.info("Recent activity fetched successfully", {
      userId: req.user?.id,
      count: data.length,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching recent activity", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
};

export const getTrendsHandler = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    logger.info("Fetching viewer trends", { userId: req.user?.id });

    const data = await getTrends(req.query);

    logger.info("Viewer trends fetched successfully", {
      userId: req.user?.id,
      monthCount: data.length,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching viewer trends", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
};
