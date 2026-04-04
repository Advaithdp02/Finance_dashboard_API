import "dotenv/config";
import { PrismaClient, Role, Status, RecordType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const categories = {
  INCOME: ["Salary", "Freelance", "Dividends", "Bonus"],
  EXPENSE: ["Rent", "Food", "Transport", "Shopping", "Utilities", "Entertainment"],
};

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomAmount(type: RecordType) {
  if (type === RecordType.INCOME) {
    return Math.floor(Math.random() * 80000) + 20000; // 20k–1L
  }
  return Math.floor(Math.random() * 10000) + 200; // 200–10k
}

function getRandomDate() {
  const start = new Date(2024, 0, 1);
  const end = new Date();
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function generateRecords(userId: string, count: number) {
  const records = [];

  for (let i = 0; i < count; i++) {
    const type = Math.random() > 0.4 ? RecordType.EXPENSE : RecordType.INCOME;

    records.push({
      userId,
      amount: getRandomAmount(type),
      type,
      category: getRandomItem(categories[type]),
      currency: "INR",
      date: getRandomDate(),
      notes: Math.random() > 0.7 ? "Auto-generated record" : null,
    });
  }

  return records;
}

async function main() {
  console.log("🌱 Seeding database...");

  await prisma.record.deleteMany();
  await prisma.user.deleteMany();

  const hashedPassword = await bcrypt.hash("Password@123", 10);

  // Users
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

  // 🔥 Generate 150–200 records per user
  const allRecords = [
    ...generateRecords(admin.id, 180),
    ...generateRecords(analyst.id, 160),
    ...generateRecords(viewer.id, 150),
  ];

  // Insert in batches (better for performance)
  await prisma.record.createMany({
    data: allRecords,
  });

  console.log(`✅ ${allRecords.length} Records created`);
  console.log("🎉 Seeding complete");

  console.log("\n📋 Login credentials:");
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