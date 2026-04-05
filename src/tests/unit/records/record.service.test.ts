import "../../helpers/prismaMock";
import { prismaMock } from "../../helpers/prismaMock";
import { mockFullRecord } from "../../helpers/fixtures";

jest.mock("../../config/prisma", () => ({
  default: prismaMock,
}));

import * as RecordService from "../../../modules/record/record.service";

describe("RecordService", () => {
  describe("createRecord", () => {
    it("creates a record with userId and parsed date", async () => {
      prismaMock.record.create.mockResolvedValue(mockFullRecord as any);

      const data = {
        amount: 250.5,
        type: "EXPENSE",
        category: "Food",
        currency: "INR",
        date: "2024-03-15T00:00:00.000Z",
        notes: "Lunch",
      };

      const result = await RecordService.createRecord(data, "user-001");

      expect(prismaMock.record.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: "user-001",
            date: new Date("2024-03-15T00:00:00.000Z"),
          }),
        })
      );
      expect(result.id).toBe(mockFullRecord.id);
    });

    it("spreads all provided fields into the record", async () => {
      prismaMock.record.create.mockResolvedValue(mockFullRecord as any);

      await RecordService.createRecord(
        { amount: 100, type: "INCOME", category: "Salary", date: "2024-01-01T00:00:00.000Z" },
        "user-001"
      );

      expect(prismaMock.record.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            amount: 100,
            type: "INCOME",
            category: "Salary",
          }),
        })
      );
    });
  });

  describe("getRecordById", () => {
    it("returns record when found for that user", async () => {
      prismaMock.record.findFirst.mockResolvedValue(mockFullRecord as any);

      const result = await RecordService.getRecordById("record-001", "user-001");

      expect(prismaMock.record.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "record-001", userId: "user-001", deletedAt: null },
        })
      );
      expect(result?.id).toBe("record-001");
    });

    it("returns null when record not found", async () => {
      prismaMock.record.findFirst.mockResolvedValue(null);

      const result = await RecordService.getRecordById("ghost-id", "user-001");

      expect(result).toBeNull();
    });

    it("scopes query to the requesting userId", async () => {
      prismaMock.record.findFirst.mockResolvedValue(null);

      await RecordService.getRecordById("record-001", "user-999");

      expect(prismaMock.record.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: "user-999" }),
        })
      );
    });
  });

  describe("updateRecord", () => {
    it("updates and returns the record", async () => {
      const updated = { ...mockFullRecord, category: "Transport" };
      prismaMock.record.update.mockResolvedValue(updated as any);

      const result = await RecordService.updateRecord(
        "record-001",
        { category: "Transport" },
        "user-001"
      );

      expect(prismaMock.record.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "record-001" } })
      );
      expect(result.category).toBe("Transport");
    });

    it("parses date string to Date object when provided", async () => {
      prismaMock.record.update.mockResolvedValue(mockFullRecord as any);

      await RecordService.updateRecord(
        "record-001",
        { date: "2024-06-01T00:00:00.000Z" },
        "user-001"
      );

      expect(prismaMock.record.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            date: new Date("2024-06-01T00:00:00.000Z"),
          }),
        })
      );
    });

    it("does not set date field when not provided", async () => {
      prismaMock.record.update.mockResolvedValue(mockFullRecord as any);

      await RecordService.updateRecord(
        "record-001",
        { category: "Food" },
        "user-001"
      );

      expect(prismaMock.record.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ date: undefined }),
        })
      );
    });
  });

  describe("deleteRecord", () => {
    it("soft deletes by setting deletedAt", async () => {
      prismaMock.record.update.mockResolvedValue({
        ...mockFullRecord,
        deletedAt: new Date(),
      } as any);

      await RecordService.deleteRecord("record-001", "user-001");

      expect(prismaMock.record.update).toHaveBeenCalledWith({
        where: { id: "record-001" },
        data: { deletedAt: expect.any(Date) },
      });
    });
  });
});