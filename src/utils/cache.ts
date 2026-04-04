import redisClient from "../config/redis";
import logger from "./logger";

const DEFAULT_TTL = 300;

export async function withCache<T>(
  key: string,
  ttl: number,
  fetcher: () => Promise<T>
): Promise<T> {
  try {
    const cached = await redisClient.get(key);
    if (cached) {
      logger.info("Cache hit", { key });
      return JSON.parse(cached) as T;
    }
  } catch (err) {
    logger.error("Cache read failed, falling through to DB", {
      key,
      error: err instanceof Error ? err.message : err,
    });
  }

  const data = await fetcher();

  try {
    await redisClient.setEx(key, ttl, JSON.stringify(data));
    logger.info("Cache set", { key, ttl });
  } catch (err) {
    logger.error("Cache write failed", {
      key,
      error: err instanceof Error ? err.message : err,
    });
  }

  return data;
}

export async function invalidateCache(pattern: string): Promise<void> {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.info("Cache invalidated", { pattern, count: keys.length });
    }
  } catch (err) {
    logger.error("Cache invalidation failed", {
      pattern,
      error: err instanceof Error ? err.message : err,
    });
  }
}

export const CACHE_TTL = {
  CATEGORY_BREAKDOWN: DEFAULT_TTL,
  MONTHLY_TRENDS: 600,
  CASHFLOW: DEFAULT_TTL,
  TOP_EXPENSES: DEFAULT_TTL,
  USER_BREAKDOWN: DEFAULT_TTL,
} as const;