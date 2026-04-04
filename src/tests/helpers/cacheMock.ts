export const mockWithCache = jest.fn();
export const mockInvalidateCache = jest.fn();

jest.mock("../../utils/cache", () => ({
  withCache: mockWithCache,
  invalidateCache: mockInvalidateCache,
  CACHE_TTL: {
    CATEGORY_BREAKDOWN: 300,
    MONTHLY_TRENDS: 600,
    CASHFLOW: 300,
    TOP_EXPENSES: 300,
    USER_BREAKDOWN: 300,
  },
}));

beforeEach(() => {
  mockWithCache.mockImplementation((_key: string, _ttl: number, fetcher: () => Promise<unknown>) =>
    fetcher()
  );
  mockInvalidateCache.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.clearAllMocks();
});