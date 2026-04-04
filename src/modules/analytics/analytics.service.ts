import { PrismaClient } from "@prisma/client";
import logger from "../../utils/logger";
import { withCache, CACHE_TTL } from "../../utils/cache";
import {
  CategoryBreakdownQuery,
  MonthlyTrendsQuery,
  CashflowQuery,
  TopExpensesQuery,
  UserBreakdownQuery,
} from "./analytics.validation";

const prisma = new PrismaClient();

function buildDateFilter(startDate?: string, endDate?: string) {
  const filter: Record<string, unknown> = {};
  if (startDate) filter.gte = new Date(startDate);
  if (endDate) filter.lte = new Date(endDate);
  return Object.keys(filter).length > 0 ? filter : undefined;
}

function buildCacheKey(prefix: string, params: Record<string, unknown>): string {
  const sorted = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined)
    .map((k) => `${k}=${params[k]}`)
    .join(":");
  return `analytics:${prefix}${sorted ? `:${sorted}` : ""}`;
}


export async function getCategoryBreakdown(query: CategoryBreakdownQuery) {
  logger.info("Service: getCategoryBreakdown called", { query });

  const cacheKey = buildCacheKey("category-breakdown", query as Record<string, unknown>);

  return withCache(cacheKey, CACHE_TTL.CATEGORY_BREAKDOWN, async () => {
    const dateFilter = buildDateFilter(query.startDate, query.endDate);
    const where: Record<string, unknown> = { deletedAt: null };
    if (dateFilter) where.date = dateFilter;
    if (query.type) where.type = query.type;

    const result = await prisma.record.groupBy({
      by: ["category"],
      where,
      _sum: { amount: true },
      _count: { id: true },
      orderBy: { _sum: { amount: "desc" } },
    });

    logger.info("Service: getCategoryBreakdown success", {
      resultCount: result.length,
    });

    return result.map((item) => ({
      category: item.category,
      totalAmount: item._sum.amount ?? 0,
      recordCount: item._count.id,
    }));
  });
}


export async function getMonthlyTrends(query: MonthlyTrendsQuery) {
  logger.info("Service: getMonthlyTrends called", { query });

  const cacheKey = buildCacheKey("monthly-trends", query as Record<string, unknown>);

  return withCache(cacheKey, CACHE_TTL.MONTHLY_TRENDS, async () => {
    const dateFilter = buildDateFilter(query.startDate, query.endDate);
    const where: Record<string, unknown> = { deletedAt: null };
    if (dateFilter) where.date = dateFilter;

    const [incomeRecords, expenseRecords] = await Promise.all([
      prisma.record.findMany({
        where: { ...where, type: "INCOME" },
        select: { amount: true, date: true },
      }),
      prisma.record.findMany({
        where: { ...where, type: "EXPENSE" },
        select: { amount: true, date: true },
      }),
    ]);

    const monthMap: Record<
      string,
      { month: string; totalIncome: number; totalExpense: number }
    > = {};

    for (const record of incomeRecords) {
      const month = record.date.toISOString().slice(0, 7);
      if (!monthMap[month]) {
        monthMap[month] = { month, totalIncome: 0, totalExpense: 0 };
      }
      monthMap[month].totalIncome += Number(record.amount);
    }

    for (const record of expenseRecords) {
      const month = record.date.toISOString().slice(0, 7);
      if (!monthMap[month]) {
        monthMap[month] = { month, totalIncome: 0, totalExpense: 0 };
      }
      monthMap[month].totalExpense += Number(record.amount);
    }

    const trends = Object.values(monthMap).sort((a, b) =>
      a.month.localeCompare(b.month)
    );

    logger.info("Service: getMonthlyTrends success", {
      monthCount: trends.length,
    });

    return trends;
  });
}

export async function getCashflow(query: CashflowQuery) {
  logger.info("Service: getCashflow called", { query });

  const cacheKey = buildCacheKey("cashflow", query as Record<string, unknown>);

  return withCache(cacheKey, CACHE_TTL.CASHFLOW, async () => {
    const dateFilter = buildDateFilter(query.startDate, query.endDate);
    const where: Record<string, unknown> = { deletedAt: null };
    if (dateFilter) where.date = dateFilter;

    const [incomeAgg, expenseAgg] = await Promise.all([
      prisma.record.aggregate({
        where: { ...where, type: "INCOME" },
        _sum: { amount: true },
      }),
      prisma.record.aggregate({
        where: { ...where, type: "EXPENSE" },
        _sum: { amount: true },
      }),
    ]);

    const totalIncome = Number(incomeAgg._sum.amount ?? 0);
    const totalExpense = Number(expenseAgg._sum.amount ?? 0);
    const netBalance = totalIncome - totalExpense;

    logger.info("Service: getCashflow success", {
      totalIncome,
      totalExpense,
      netBalance,
    });

    return { totalIncome, totalExpense, netBalance };
  });
}


export async function getTopExpenses(query: TopExpensesQuery) {
  logger.info("Service: getTopExpenses called", { query });

  const cacheKey = buildCacheKey("top-expenses", query as Record<string, unknown>);

  return withCache(cacheKey, CACHE_TTL.TOP_EXPENSES, async () => {
    const records = await prisma.record.findMany({
      where: {
        deletedAt: null,
        type: "EXPENSE",
      },
      orderBy: { amount: "desc" },
      take: query.limit ?? 5,
      select: {
        id: true,
        amount: true,
        category: true,
        notes: true,
        date: true,
        userId: true,
      },
    });

    logger.info("Service: getTopExpenses success", {
      recordCount: records.length,
    });

    return records.map((r) => ({
      id: r.id,
      amount: Number(r.amount),
      category: r.category,
      notes: r.notes,
      date: r.date,
      userId: r.userId,
    }));
  });
}


export async function getUserBreakdown(query: UserBreakdownQuery) {
  logger.info("Service: getUserBreakdown called", { query });

  const cacheKey = buildCacheKey("user-breakdown", query as Record<string, unknown>);

  return withCache(cacheKey, CACHE_TTL.USER_BREAKDOWN, async () => {
    const dateFilter = buildDateFilter(query.startDate, query.endDate);
    const where: Record<string, unknown> = { deletedAt: null };
    if (dateFilter) where.date = dateFilter;

    const grouped = await prisma.record.groupBy({
      by: ["userId"],
      where,
      _sum: { amount: true },
      _count: { id: true },
      orderBy: { _sum: { amount: "desc" } },
    });

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const total = grouped.length;
    const paginated = grouped.slice((page - 1) * pageSize, page * pageSize);

    const userIds = paginated.map((g) => g.userId);

    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, email: true, name: true },
    });

    const userMap = new Map(users.map((u) => [u.id, u]));

    const data = paginated.map((item) => ({
      userId: item.userId,
      user: userMap.get(item.userId) ?? null,
      totalAmount: Number(item._sum.amount ?? 0),
      recordCount: item._count.id,
    }));

    logger.info("Service: getUserBreakdown success", {
      total,
      page,
      pageSize,
      returnedCount: data.length,
    });

    return {
      data,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  });
}