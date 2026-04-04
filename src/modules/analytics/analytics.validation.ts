import { z } from "zod";

export const categoryBreakdownSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
});

export const monthlyTrendsSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const cashflowSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const topExpensesSchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 5))
    .pipe(z.number().min(1).max(100)),
});

export const userBreakdownSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1))
    .pipe(z.number().min(1)),
  pageSize: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20))
    .pipe(z.number().min(1).max(100)),
});


export type CategoryBreakdownQuery = z.infer<typeof categoryBreakdownSchema>;
export type MonthlyTrendsQuery = z.infer<typeof monthlyTrendsSchema>;
export type CashflowQuery = z.infer<typeof cashflowSchema>;
export type TopExpensesQuery = z.infer<typeof topExpensesSchema>;
export type UserBreakdownQuery = z.infer<typeof userBreakdownSchema>;
