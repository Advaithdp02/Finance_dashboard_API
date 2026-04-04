import { PrismaClient, Prisma } from "@prisma/client";
import logger from "../../utils/logger";
import { withCache, CACHE_TTL } from "../../utils/cache";
import { GetRecordsQuery, RecentActivityQuery, TrendsQuery } from "./viewer.validation";

const prisma = new PrismaClient();

function buildDateFilter(startDate?: string, endDate?: string) {
  const filter: Record<string, unknown> = {};
  if (startDate) filter.gte = new Date(startDate);
  if (endDate) filter.lte = new Date(endDate);
  return Object.keys(filter).length > 0 ? filter : undefined;
}

export async function getRecords(query: GetRecordsQuery) {
  logger.info("Service: getRecords called", { query });

  const cacheKey = `viewer:records:${JSON.stringify(query)}`;

  return withCache(cacheKey, CACHE_TTL.CATEGORY_BREAKDOWN, async () => {
    const { page, limit, type, category, startDate, endDate, sortBy, order } = query;

    const where: Prisma.RecordWhereInput = {
      deletedAt: null,
      ...(type && { type }),
      ...(category && { category }),
      ...(buildDateFilter(startDate, endDate) && { date: buildDateFilter(startDate, endDate) }),
    };

    const [records, total] = await Promise.all([
      prisma.record.findMany({
        where,
        orderBy: { [sortBy ?? "date"]: order ?? "desc" },
        skip: ((page ?? 1) - 1) * (limit ?? 10),
        take: limit ?? 10,
        select: {
          id: true,
          type: true,
          amount: true,
          category: true,
          notes: true,
          date: true,
          currency: true,
          userId: true,
          createdAt: true,
        },
      }),
      prisma.record.count({ where }),
    ]);

    const totalPages = Math.ceil(total / (limit ?? 10));

    logger.info("Service: getRecords success", { total, page, limit });

    return {
      records: records.map((r) => ({ ...r, amount: Number(r.amount) })),
      pagination: {
        total,
        page: page ?? 1,
        limit: limit ?? 10,
        totalPages,
      },
    };
  });
}

export async function getRecordById(id: string) {
  logger.info("Service: getRecordById called", { id });

  const record = await prisma.record.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      type: true,
      amount: true,
      category: true,
      notes: true,
      date: true,
      currency: true,
      userId: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!record) return null;

  logger.info("Service: getRecordById success", { id });

  return { ...record, amount: Number(record.amount) };
}

export async function getDashboardSummary() {
  logger.info("Service: getDashboardSummary called");

  return withCache("viewer:summary", CACHE_TTL.CASHFLOW, async () => {
    const [incomeAgg, expenseAgg] = await Promise.all([
      prisma.record.aggregate({
        where: { deletedAt: null, type: "INCOME" },
        _sum: { amount: true },
      }),
      prisma.record.aggregate({
        where: { deletedAt: null, type: "EXPENSE" },
        _sum: { amount: true },
      }),
    ]);

    const totalIncome = Number(incomeAgg._sum.amount ?? 0);
    const totalExpense = Number(expenseAgg._sum.amount ?? 0);
    const netBalance = totalIncome - totalExpense;

    logger.info("Service: getDashboardSummary success", {
      totalIncome,
      totalExpense,
      netBalance,
    });

    return { totalIncome, totalExpense, netBalance };
  });
}

export async function getRecentActivity(query: RecentActivityQuery) {
  logger.info("Service: getRecentActivity called", { query });

  const limit = query.limit ?? 5;
  const cacheKey = `viewer:recent:limit=${limit}`;

  return withCache(cacheKey, CACHE_TTL.CATEGORY_BREAKDOWN, async () => {
    const records = await prisma.record.findMany({
      where: { deletedAt: null },
      orderBy: { date: "desc" },
      take: limit,
      select: {
        id: true,
        type: true,
        amount: true,
        category: true,
        notes: true,
        date: true,
        currency: true,
        userId: true,
      },
    });

    logger.info("Service: getRecentActivity success", { count: records.length });

    return records.map((r) => ({ ...r, amount: Number(r.amount) }));
  });
}

export async function getTrends(query: TrendsQuery) {
  logger.info("Service: getTrends called", { query });

  const cacheKey = `viewer:trends:${JSON.stringify(query)}`;

  return withCache(cacheKey, CACHE_TTL.MONTHLY_TRENDS, async () => {
    const dateFilter = buildDateFilter(query.startDate, query.endDate);
    const where: Prisma.RecordWhereInput = {
      deletedAt: null,
      ...(dateFilter && { date: dateFilter }),
    };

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
      if (!monthMap[month]) monthMap[month] = { month, totalIncome: 0, totalExpense: 0 };
      monthMap[month].totalIncome += Number(record.amount);
    }

    for (const record of expenseRecords) {
      const month = record.date.toISOString().slice(0, 7);
      if (!monthMap[month]) monthMap[month] = { month, totalIncome: 0, totalExpense: 0 };
      monthMap[month].totalExpense += Number(record.amount);
    }

    const trends = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));

    logger.info("Service: getTrends success", { monthCount: trends.length });

    return trends;
  });
}
