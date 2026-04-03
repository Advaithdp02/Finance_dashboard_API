import "dotenv/config";
import { PrismaClient, Role, Status, RecordType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await prisma.record.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash("Password@123", 10);

  // ─── Users ───────────────────────────────────────────────────────────────────
  const admin = await prisma.user.create({
    data: {
      name: "Advaith Admin",
      email: "advaithdp@example.com",
      password: hashedPassword,
      role: Role.ADMIN,
      status: Status.ACTIVE,
    },
  });

  const analyst = await prisma.user.create({
    data: {
      name: "Bob Analyst",
      email: "bob@example.com",
      password: hashedPassword,
      role: Role.ANALYST,
      status: Status.ACTIVE,
    },
  });

  const viewer = await prisma.user.create({
    data: {
      name: "Charlie Viewer",
      email: "charlie@example.com",
      password: hashedPassword,
      role: Role.VIEWER,
      status: Status.INACTIVE,
    },
  });

  console.log("✅ Users created");

  // ─── Records ─────────────────────────────────────────────────────────────────
  await prisma.record.createMany({
    data: [
      // Advaith's records
      {
        userId: admin.id,
        amount: 85000,
        type: RecordType.INCOME,
        category: "Salary",
        currency: "INR",
        date: new Date("2024-01-01"),
        notes: "January salary",
      },
      {
        userId: admin.id,
        amount: 1200,
        type: RecordType.EXPENSE,
        category: "Utilities",
        currency: "INR",
        date: new Date("2024-01-05"),
        notes: "Electricity bill",
      },
      {
        userId: admin.id,
        amount: 3500,
        type: RecordType.EXPENSE,
        category: "Groceries",
        currency: "INR",
        date: new Date("2024-01-10"),
        notes: null,
      },
      {
        userId: admin.id,
        amount: 15000,
        type: RecordType.INCOME,
        category: "Freelance",
        currency: "INR",
        date: new Date("2024-01-15"),
        notes: "Website project payment",
      },
      {
        userId: admin.id,
        amount: 800,
        type: RecordType.EXPENSE,
        category: "Transport",
        currency: "INR",
        date: new Date("2024-01-20"),
        notes: "Monthly metro pass",
      },

      // Bob's records
      {
        userId: analyst.id,
        amount: 65000,
        type: RecordType.INCOME,
        category: "Salary",
        currency: "INR",
        date: new Date("2024-01-01"),
        notes: "January salary",
      },
      {
        userId: analyst.id,
        amount: 12000,
        type: RecordType.EXPENSE,
        category: "Rent",
        currency: "INR",
        date: new Date("2024-01-02"),
        notes: "Monthly rent",
      },
      {
        userId: analyst.id,
        amount: 4500,
        type: RecordType.EXPENSE,
        category: "Food",
        currency: "INR",
        date: new Date("2024-01-08"),
        notes: "Dining and takeout",
      },
      {
        userId: analyst.id,
        amount: 5000,
        type: RecordType.INCOME,
        category: "Dividends",
        currency: "INR",
        date: new Date("2024-01-25"),
        notes: "Quarterly dividend payout",
      },

      // Charlie's records
      {
        userId: viewer.id,
        amount: 40000,
        type: RecordType.INCOME,
        category: "Salary",
        currency: "INR",
        date: new Date("2024-01-01"),
        notes: "January salary",
      },
      {
        userId: viewer.id,
        amount: 9000,
        type: RecordType.EXPENSE,
        category: "Rent",
        currency: "INR",
        date: new Date("2024-01-03"),
        notes: null,
      },
      {
        userId: viewer.id,
        amount: 2000,
        type: RecordType.EXPENSE,
        category: "Entertainment",
        currency: "INR",
        date: new Date("2024-01-18"),
        notes: "OTT subscriptions and movies",
      },
    ],
  });

  console.log("✅ Records created");
  console.log("🎉 Seeding complete");
  console.log("\n📋 Login credentials (all users):");
  console.log("   Password: Password@123");
  console.log(`   Admin   : ${admin.email}`);
  console.log(`   Analyst : ${analyst.email}`);
  console.log(`   Viewer  : ${viewer.email}`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });