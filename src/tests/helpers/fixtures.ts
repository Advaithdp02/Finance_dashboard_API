import { RecordType } from "@prisma/client";

export const mockUser = {
  id: "user-001",
  email: "analyst@example.com",
  name: "Test Analyst",
  role: "ANALYST",
};

export const mockAdminUser = {
  id: "user-admin",
  email: "admin@example.com",
  name: "Test Admin",
  role: "ADMIN",
};

export const mockViewerUser = {
  id: "user-viewer",
  email: "viewer@example.com",
  name: "Test Viewer",
  role: "VIEWER",
};

export const mockRecord = {
  id: "record-001",
  type: "EXPENSE" as RecordType,
  amount: 250.5,
  category: "Food",
  notes: "Lunch",
  date: new Date("2024-03-15"),
  currency: "USD",
  userId: "user-001",
  createdAt: new Date("2024-03-15"),
  updatedAt: new Date("2024-03-15"),
  deletedAt: null,
};

export const mockIncomeRecord = {
  id: "record-002",
  type: "INCOME" as RecordType,
  amount: 5000,
  category: "Salary",
  notes: "Monthly salary",
  date: new Date("2024-03-01"),
  currency: "USD",
  userId: "user-001",
  createdAt: new Date("2024-03-01"),
  updatedAt: new Date("2024-03-01"),
  deletedAt: null,
};

export const mockRecordList = [mockRecord, mockIncomeRecord];

export const mockGroupByResult = [
  {
    category: "Food",
    _sum: { amount: 500 },
    _count: { id: 3 },
  },
  {
    category: "Transport",
    _sum: { amount: 200 },
    _count: { id: 2 },
  },
];

export const mockAggregateIncome = {
  _sum: { amount: 5000 },
};

export const mockAggregateExpense = {
  _sum: { amount: 2000 },
};

export const mockUserGroupBy = [
  {
    userId: "user-001",
    _sum: { amount: 1500 },
    _count: { id: 5 },
  },
  {
    userId: "user-002",
    _sum: { amount: 800 },
    _count: { id: 3 },
  },
];

export function generateToken(role: string = "ANALYST"): string {
  return `mock-jwt-token-${role.toLowerCase()}`;
}


export const mockFullUser = {
  id: "user-001",
  name: "Test User",
  email: "test@example.com",
  password: "$2b$10$hashedpasswordvalue1234567890ab",
  role: "ANALYST" as const,
  status: "ACTIVE" as const,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  deletedAt: null,
};

export const mockFullAdminUser = {
  id: "user-admin",
  name: "Admin User",
  email: "admin@example.com",
  password: "$2b$10$hashedpasswordvalue1234567890ab",
  role: "ADMIN" as const,
  status: "ACTIVE" as const,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  deletedAt: null,
};

export const mockFullViewerUser = {
  id: "user-viewer",
  name: "Viewer User",
  email: "viewer@example.com",
  password: "$2b$10$hashedpasswordvalue1234567890ab",
  role: "VIEWER" as const,
  status: "ACTIVE" as const,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
  deletedAt: null,
};

export const mockFullRecord = {
  id: "record-001",
  type: "EXPENSE" as const,
  amount: 250.5,
  category: "Food",
  notes: "Lunch",
  date: new Date("2024-03-15"),
  currency: "INR",
  userId: "user-001",
  createdAt: new Date("2024-03-15"),
  updatedAt: new Date("2024-03-15"),
  deletedAt: null,
};

export const mockJwtToken = "mock.jwt.token";