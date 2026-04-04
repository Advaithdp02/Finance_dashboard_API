import { Request, Response, NextFunction } from "express";
import logger from "../../utils/logger";
import {
  getCategoryBreakdown,
  getMonthlyTrends,
  getCashflow,
  getTopExpenses,
  getUserBreakdown,
} from "./analytics.service";
import { topExpensesSchema } from "./analytics.validation";

export async function categoryBreakdownHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    logger.info("Fetching category breakdown", { userId: req.user?.id });

    const data = await getCategoryBreakdown(req.query);

    logger.info("Category breakdown fetched successfully", {
      userId: req.user?.id,
      resultCount: data.length,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching category breakdown", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
}

export async function monthlyTrendsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    logger.info("Fetching monthly trends", { userId: req.user?.id });

    const data = await getMonthlyTrends(req.query);

    logger.info("Monthly trends fetched successfully", {
      userId: req.user?.id,
      monthCount: data.length,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching monthly trends", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
}

export async function cashflowHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    logger.info("Fetching cashflow", { userId: req.user?.id });

    const data = await getCashflow(req.query);

    logger.info("Cashflow fetched successfully", {
      userId: req.user?.id,
      netBalance: data.netBalance,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching cashflow", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
}

export async function topExpensesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    logger.info("Fetching top expenses", { userId: req.user?.id });

    const parsed = topExpensesSchema.parse(req.query);

    const data = await getTopExpenses(parsed);

    logger.info("Top expenses fetched successfully", {
      userId: req.user?.id,
      recordCount: data.length,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    logger.error("Error fetching top expenses", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
}

export async function userBreakdownHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    logger.info("Fetching user breakdown", { userId: req.user?.id });
    const query = {
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    };
    const result = await getUserBreakdown(query);

    logger.info("User breakdown fetched successfully", {
      userId: req.user?.id,
      total: result.pagination.total,
    });

    res.status(200).json({ success: true, ...result });
  } catch (error) {
    logger.error("Error fetching user breakdown", {
      userId: req.user?.id,
      error: error instanceof Error ? error.stack : error,
    });
    next(error);
  }
}
