import { prisma } from "@/lib/prisma";
import { generateWearableDays } from "@/lib/mock-watch/generate";
import { startOfDay } from "@/lib/date-utils";

/** Creates demo child + mock wearable days if the DB was never seeded (e.g. fresh VPS). */
export async function getOrCreateDefaultChild() {
  const existing = await prisma.child.findFirst({
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;

  const child = await prisma.child.create({
    data: { name: "Alex", demoWeightKg: 32 },
  });

  const end = startOfDay(new Date());
  const days = generateWearableDays(child.id, "average", 14, end, 42);
  await prisma.wearableDay.createMany({
    data: days.map((d) => ({ ...d, childId: child.id })),
  });

  return child;
}
