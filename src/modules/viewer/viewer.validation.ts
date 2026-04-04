import { Request, Response, NextFunction } from "express";
import { z, ZodSchema } from "zod";

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: "Validation failed",
        details: result.error.flatten().fieldErrors,
      });
      return;
    }
    req.query = result.data as Record<string, string>;
    next();
  };
}

export const getRecordsSchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1))
    .pipe(z.number().min(1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Math.min(parseInt(val, 10), 50) : 10))
    .pipe(z.number().min(1).max(50)),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  category: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(["amount", "date"]).optional().default("date"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const recentActivitySchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? Math.min(parseInt(val, 10), 10) : 5))
    .pipe(z.number().min(1).max(10)),
});

export const trendsSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type GetRecordsQuery = z.infer<typeof getRecordsSchema>;
export type RecentActivityQuery = z.infer<typeof recentActivitySchema>;
export type TrendsQuery = z.infer<typeof trendsSchema>;
