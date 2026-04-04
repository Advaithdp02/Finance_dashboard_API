import prisma from "../../config/prisma";
import logger from "../../utils/logger";

export const createRecord = async (data: any, userId: string) => {
  logger.info("Creating record", { userId });

  const record = await prisma.record.create({
    data: {
      ...data,
      date: new Date(data.date),
      userId,
    },
  });

  return record;
};

export const getRecords = async (query: any, userId: string) => {
  logger.info("Fetching records", { userId, query });

  const where: any = {
    userId,
    deletedAt: null,
  };

  if (query.type) where.type = query.type;
  if (query.category) where.category = query.category;

  if (query.startDate || query.endDate) {
    where.date = {};
    if (query.startDate) where.date.gte = new Date(query.startDate);
    if (query.endDate) where.date.lte = new Date(query.endDate);
  }

  return prisma.record.findMany({
    where,
    orderBy: { date: "desc" },
  });
};

export const getRecordById = async (id: string, userId: string) => {
  return prisma.record.findFirst({
    where: { id, userId, deletedAt: null },
  });
};

export const updateRecord = async (
  id: string,
  data: any,
  userId: string
) => {
  logger.info("Updating record", { id, userId });

  return prisma.record.update({
    where: { id },
    data: {
      ...data,
      date: data.date ? new Date(data.date) : undefined,
    },
  });
};

export const deleteRecord = async (id: string, userId: string) => {
  logger.info("Deleting record (soft)", { id, userId });

  return prisma.record.update({
    where: { id },
    data: {
      deletedAt: new Date(),
    },
  });
};