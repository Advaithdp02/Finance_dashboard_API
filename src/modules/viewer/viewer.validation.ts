
import { z } from "zod";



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
  limit: z.coerce
    .number()
    .min(1) 
    .transform((val) => Math.min(val, 10)) 
    .default(5),
});

export const trendsSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type GetRecordsQuery = z.infer<typeof getRecordsSchema>;
export type RecentActivityQuery = z.infer<typeof recentActivitySchema>;
export type TrendsQuery = z.infer<typeof trendsSchema>;
