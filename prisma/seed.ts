import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { generateWearableDays } from "../lib/mock-watch/generate";
import { startOfDay } from "../lib/date-utils";

const prisma = new PrismaClient();

type MealSeed = {
  raw: string;
  cal: number;
  p: number;
  c: number;
  f: number;
  sf: number;
  fiber: number;
  sodium: number;
  vitA: number;   // mcg RAE
  vitC: number;   // mg
  vitD: number;   // mcg
  calcium: number; // mg
  iron: number;    // mg
  hour: number;
};

const dailyMeals: MealSeed[][] = [
  // Day 0 (today) - balanced
  [
    { raw: "Oatmeal with banana and honey", cal: 310, p: 8, c: 58, f: 6, sf: 1, fiber: 5, sodium: 120, vitA: 5, vitC: 10, vitD: 0, calcium: 40, iron: 2.5, hour: 8 },
    { raw: "Turkey sandwich with lettuce and apple slices", cal: 420, p: 26, c: 48, f: 12, sf: 3, fiber: 4, sodium: 680, vitA: 30, vitC: 8, vitD: 0.2, calcium: 80, iron: 2.0, hour: 12 },
    { raw: "Grilled chicken with broccoli and rice", cal: 480, p: 38, c: 52, f: 8, sf: 1.5, fiber: 5, sodium: 420, vitA: 120, vitC: 65, vitD: 0.1, calcium: 60, iron: 2.8, hour: 18 },
  ],
  // Day 1 - protein-heavy (triggers "strong" avatar)
  [
    { raw: "Scrambled eggs with cheese and toast", cal: 380, p: 24, c: 28, f: 20, sf: 8, fiber: 2, sodium: 520, vitA: 180, vitC: 0, vitD: 1.6, calcium: 220, iron: 2.2, hour: 8 },
    { raw: "Chicken nuggets with yogurt and berries", cal: 450, p: 32, c: 38, f: 16, sf: 5, fiber: 3, sodium: 640, vitA: 20, vitC: 15, vitD: 0.4, calcium: 140, iron: 1.5, hour: 12 },
    { raw: "Steak bites with mashed potatoes and green beans", cal: 520, p: 42, c: 40, f: 18, sf: 6, fiber: 4, sodium: 580, vitA: 40, vitC: 12, vitD: 0.3, calcium: 50, iron: 4.5, hour: 18 },
    { raw: "Greek yogurt with granola", cal: 220, p: 18, c: 28, f: 6, sf: 2, fiber: 2, sodium: 90, vitA: 10, vitC: 2, vitD: 0.6, calcium: 200, iron: 0.8, hour: 15 },
  ],
  // Day 2 - junk food day (triggers "heavy" avatar)
  [
    { raw: "Chocolate chip pancakes with syrup", cal: 520, p: 8, c: 78, f: 20, sf: 10, fiber: 1, sodium: 680, vitA: 30, vitC: 0, vitD: 0.3, calcium: 80, iron: 2.0, hour: 9 },
    { raw: "Two slices of pepperoni pizza and soda", cal: 720, p: 22, c: 84, f: 28, sf: 14, fiber: 2, sodium: 1400, vitA: 80, vitC: 4, vitD: 0.1, calcium: 260, iron: 2.8, hour: 12 },
    { raw: "Cheeseburger with fries and milkshake", cal: 980, p: 30, c: 98, f: 48, sf: 22, fiber: 3, sodium: 1800, vitA: 60, vitC: 6, vitD: 0.5, calcium: 300, iron: 4.0, hour: 18 },
    { raw: "Ice cream sundae", cal: 440, p: 6, c: 62, f: 20, sf: 12, fiber: 0, sodium: 180, vitA: 100, vitC: 1, vitD: 0.2, calcium: 180, iron: 0.4, hour: 20 },
  ],
  // Day 3 - light eating day
  [
    { raw: "Apple and peanut butter", cal: 250, p: 8, c: 30, f: 14, sf: 2, fiber: 4, sodium: 120, vitA: 5, vitC: 8, vitD: 0, calcium: 20, iron: 0.8, hour: 8 },
    { raw: "Chicken soup with crackers", cal: 280, p: 16, c: 34, f: 8, sf: 2, fiber: 2, sodium: 880, vitA: 110, vitC: 4, vitD: 0.1, calcium: 30, iron: 1.5, hour: 13 },
    { raw: "Pasta with tomato sauce and a side salad", cal: 420, p: 14, c: 68, f: 10, sf: 2, fiber: 6, sodium: 640, vitA: 90, vitC: 22, vitD: 0, calcium: 50, iron: 3.0, hour: 18 },
  ],
  // Day 4 - another protein day
  [
    { raw: "Egg and cheese breakfast burrito", cal: 380, p: 22, c: 32, f: 18, sf: 7, fiber: 2, sodium: 720, vitA: 140, vitC: 2, vitD: 1.2, calcium: 200, iron: 2.5, hour: 7 },
    { raw: "Grilled fish tacos with avocado", cal: 440, p: 30, c: 36, f: 18, sf: 3, fiber: 6, sodium: 520, vitA: 40, vitC: 10, vitD: 4.5, calcium: 80, iron: 1.8, hour: 12 },
    { raw: "Baked salmon with sweet potato and spinach", cal: 480, p: 36, c: 44, f: 14, sf: 2, fiber: 6, sodium: 380, vitA: 950, vitC: 28, vitD: 14.0, calcium: 120, iron: 3.5, hour: 18 },
    { raw: "Cottage cheese with pineapple", cal: 180, p: 16, c: 22, f: 3, sf: 1, fiber: 1, sodium: 320, vitA: 40, vitC: 30, vitD: 0.1, calcium: 100, iron: 0.4, hour: 15 },
  ],
  // Day 5 - snacky day
  [
    { raw: "Cereal with milk and strawberries", cal: 280, p: 9, c: 48, f: 6, sf: 2, fiber: 3, sodium: 280, vitA: 150, vitC: 30, vitD: 2.5, calcium: 220, iron: 8.0, hour: 8 },
    { raw: "PB&J sandwich and chocolate milk", cal: 480, p: 14, c: 64, f: 18, sf: 5, fiber: 4, sodium: 540, vitA: 60, vitC: 2, vitD: 2.5, calcium: 180, iron: 2.0, hour: 12 },
    { raw: "Mac and cheese with hot dogs", cal: 580, p: 20, c: 62, f: 26, sf: 12, fiber: 2, sodium: 1200, vitA: 80, vitC: 0, vitD: 0.3, calcium: 250, iron: 2.5, hour: 18 },
    { raw: "Fruit snacks and cheese stick", cal: 180, p: 7, c: 28, f: 5, sf: 3, fiber: 0, sodium: 220, vitA: 30, vitC: 15, vitD: 0, calcium: 120, iron: 0.2, hour: 15 },
    { raw: "Cookies and milk before bed", cal: 260, p: 5, c: 38, f: 10, sf: 5, fiber: 1, sodium: 180, vitA: 40, vitC: 0, vitD: 2.5, calcium: 150, iron: 1.0, hour: 20 },
  ],
  // Day 6 - balanced healthy
  [
    { raw: "Whole wheat toast with avocado and egg", cal: 340, p: 14, c: 30, f: 20, sf: 4, fiber: 8, sodium: 380, vitA: 100, vitC: 6, vitD: 1.0, calcium: 40, iron: 2.2, hour: 8 },
    { raw: "Veggie wrap with hummus and turkey", cal: 380, p: 22, c: 42, f: 14, sf: 2, fiber: 6, sodium: 620, vitA: 160, vitC: 18, vitD: 0.2, calcium: 60, iron: 2.5, hour: 12 },
    { raw: "Stir fry vegetables with tofu and brown rice", cal: 420, p: 20, c: 58, f: 12, sf: 2, fiber: 8, sodium: 480, vitA: 200, vitC: 45, vitD: 0, calcium: 280, iron: 4.0, hour: 18 },
  ],
  // Day 7 - weekend brunch heavy
  [
    { raw: "Waffles with whipped cream and berries", cal: 480, p: 8, c: 68, f: 20, sf: 10, fiber: 2, sodium: 560, vitA: 50, vitC: 20, vitD: 0.5, calcium: 100, iron: 2.0, hour: 10 },
    { raw: "Chicken tenders with ranch and fries", cal: 620, p: 28, c: 54, f: 30, sf: 8, fiber: 2, sodium: 1100, vitA: 15, vitC: 6, vitD: 0.1, calcium: 40, iron: 1.8, hour: 14 },
    { raw: "Spaghetti and meatballs with garlic bread", cal: 680, p: 28, c: 82, f: 24, sf: 9, fiber: 4, sodium: 1200, vitA: 50, vitC: 10, vitD: 0.2, calcium: 80, iron: 4.5, hour: 19 },
  ],
  // Day 8 - veggie-forward
  [
    { raw: "Smoothie with spinach banana and protein powder", cal: 280, p: 22, c: 38, f: 4, sf: 1, fiber: 4, sodium: 140, vitA: 280, vitC: 35, vitD: 0, calcium: 100, iron: 3.0, hour: 8 },
    { raw: "Bean and cheese quesadilla with salsa", cal: 400, p: 18, c: 46, f: 16, sf: 6, fiber: 8, sodium: 780, vitA: 70, vitC: 12, vitD: 0.1, calcium: 300, iron: 3.5, hour: 12 },
    { raw: "Vegetable curry with naan bread", cal: 440, p: 12, c: 62, f: 16, sf: 4, fiber: 8, sodium: 680, vitA: 350, vitC: 30, vitD: 0, calcium: 80, iron: 3.0, hour: 18 },
  ],
  // Day 9 - athletic day (lots of fuel)
  [
    { raw: "Banana pancakes with maple syrup", cal: 380, p: 10, c: 62, f: 12, sf: 3, fiber: 2, sodium: 420, vitA: 30, vitC: 10, vitD: 0.5, calcium: 60, iron: 1.5, hour: 7 },
    { raw: "Turkey and cheese wrap with orange juice", cal: 440, p: 28, c: 46, f: 16, sf: 5, fiber: 3, sodium: 780, vitA: 50, vitC: 60, vitD: 0.3, calcium: 180, iron: 2.0, hour: 11 },
    { raw: "Energy bar and sports drink after soccer", cal: 320, p: 10, c: 52, f: 8, sf: 2, fiber: 2, sodium: 340, vitA: 75, vitC: 30, vitD: 1.0, calcium: 100, iron: 3.5, hour: 15 },
    { raw: "Baked chicken thighs with corn and rolls", cal: 540, p: 34, c: 48, f: 22, sf: 6, fiber: 4, sodium: 620, vitA: 25, vitC: 5, vitD: 0.2, calcium: 30, iron: 2.0, hour: 18 },
  ],
  // Day 10 - minimal eating (tired avatar trigger)
  [
    { raw: "Just some crackers and juice for breakfast", cal: 180, p: 3, c: 34, f: 4, sf: 1, fiber: 1, sodium: 240, vitA: 0, vitC: 40, vitD: 0, calcium: 10, iron: 0.5, hour: 9 },
    { raw: "Half a sandwich at lunch", cal: 200, p: 10, c: 24, f: 8, sf: 3, fiber: 2, sodium: 380, vitA: 10, vitC: 2, vitD: 0.1, calcium: 40, iron: 1.0, hour: 13 },
    { raw: "A few bites of dinner, wasn't hungry", cal: 180, p: 8, c: 22, f: 6, sf: 2, fiber: 2, sodium: 280, vitA: 15, vitC: 3, vitD: 0, calcium: 20, iron: 0.8, hour: 19 },
  ],
  // Day 11 - balanced recovery
  [
    { raw: "French toast with fruit and yogurt", cal: 380, p: 14, c: 52, f: 14, sf: 5, fiber: 3, sodium: 380, vitA: 80, vitC: 20, vitD: 0.8, calcium: 160, iron: 2.0, hour: 8 },
    { raw: "Grilled cheese with tomato soup", cal: 440, p: 16, c: 48, f: 22, sf: 10, fiber: 3, sodium: 1100, vitA: 100, vitC: 15, vitD: 0.3, calcium: 300, iron: 2.5, hour: 12 },
    { raw: "Teriyaki chicken bowl with rice and edamame", cal: 520, p: 32, c: 64, f: 12, sf: 2, fiber: 5, sodium: 820, vitA: 30, vitC: 8, vitD: 0.1, calcium: 80, iron: 3.5, hour: 18 },
  ],
  // Day 12 - treat day
  [
    { raw: "Donut and chocolate milk", cal: 420, p: 8, c: 62, f: 18, sf: 8, fiber: 1, sodium: 340, vitA: 40, vitC: 2, vitD: 2.5, calcium: 160, iron: 1.5, hour: 8 },
    { raw: "Pepperoni pizza bagel bites and chips", cal: 580, p: 18, c: 64, f: 28, sf: 12, fiber: 2, sodium: 1400, vitA: 50, vitC: 2, vitD: 0.1, calcium: 180, iron: 2.0, hour: 12 },
    { raw: "Tacos with sour cream and nachos", cal: 640, p: 22, c: 58, f: 34, sf: 14, fiber: 4, sodium: 1200, vitA: 60, vitC: 5, vitD: 0.2, calcium: 200, iron: 3.0, hour: 18 },
    { raw: "Brownie sundae", cal: 480, p: 6, c: 68, f: 22, sf: 12, fiber: 1, sodium: 220, vitA: 80, vitC: 0, vitD: 0.2, calcium: 120, iron: 2.0, hour: 20 },
  ],
  // Day 13 - school day normal
  [
    { raw: "Cheerios with milk and a banana", cal: 280, p: 9, c: 52, f: 4, sf: 1, fiber: 4, sodium: 320, vitA: 150, vitC: 12, vitD: 2.5, calcium: 200, iron: 8.0, hour: 7 },
    { raw: "School lunch: chicken patty, green beans, roll", cal: 460, p: 22, c: 52, f: 18, sf: 5, fiber: 4, sodium: 820, vitA: 40, vitC: 10, vitD: 0.2, calcium: 60, iron: 2.5, hour: 12 },
    { raw: "Fish sticks with coleslaw and corn", cal: 440, p: 20, c: 48, f: 18, sf: 4, fiber: 4, sodium: 680, vitA: 30, vitC: 18, vitD: 1.0, calcium: 40, iron: 1.5, hour: 18 },
    { raw: "Apple slices with caramel dip", cal: 160, p: 1, c: 36, f: 2, sf: 1, fiber: 3, sodium: 80, vitA: 5, vitC: 8, vitD: 0, calcium: 10, iron: 0.3, hour: 15 },
  ],
];

// Fake classmates for leaderboard
const classmates = [
  { name: "Maya", streak: 12, longest: 14, xp: 850, level: 5, badges: ["first_meal", "streak_3", "streak_7", "veggie_lover", "balanced_plate"] },
  { name: "Zach", streak: 8, longest: 10, xp: 520, level: 4, badges: ["first_meal", "streak_3", "streak_7", "protein_power"] },
  { name: "Lily", streak: 3, longest: 7, xp: 280, level: 3, badges: ["first_meal", "streak_3", "veggie_lover"] },
  { name: "Omar", streak: 1, longest: 5, xp: 180, level: 2, badges: ["first_meal", "balanced_plate"] },
  { name: "Sofia", streak: 6, longest: 8, xp: 440, level: 3, badges: ["first_meal", "streak_3", "protein_power", "balanced_plate"] },
  { name: "Ethan", streak: 0, longest: 4, xp: 120, level: 2, badges: ["first_meal"] },
];

async function main() {
  await prisma.gameProgress.deleteMany();
  await prisma.report.deleteMany();
  await prisma.bloodReport.deleteMany();
  await prisma.mealLog.deleteMany();
  await prisma.wearableDay.deleteMany();
  await prisma.child.deleteMany();

  // --- Kid: Alex (main demo child) ---
  const child = await prisma.child.create({
    data: { name: "Alex", mode: "kid", demoWeightKg: 32, avatarState: "strong" },
  });

  const end = startOfDay(new Date());

  const avgDays = generateWearableDays(child.id, "average", 14, end, 42);
  const sportsDays = generateWearableDays(child.id, "sports", 14, end, 77);
  const sedDays = generateWearableDays(child.id, "sedentary", 14, end, 13);

  const mixedDays = avgDays.map((day, i) => {
    if (i === 9 || i === 10) return { ...sedDays[i], date: day.date };
    if (i === 1 || i === 4) return { ...sportsDays[i], date: day.date };
    return day;
  });

  await prisma.wearableDay.createMany({
    data: mixedDays.map((d) => ({ ...d, childId: child.id })),
  });

  for (let dayOffset = 0; dayOffset < dailyMeals.length; dayOffset++) {
    for (const m of dailyMeals[dayOffset]) {
      const createdAt = new Date(end);
      createdAt.setDate(createdAt.getDate() - dayOffset);
      createdAt.setHours(m.hour, Math.floor(Math.random() * 30), 0, 0);
      await prisma.mealLog.create({
        data: {
          childId: child.id,
          rawTranscript: m.raw,
          parsedJson: JSON.stringify({ source: "seed", items: [{ name: m.raw }] }),
          calories: m.cal, proteinG: m.p, carbsG: m.c, fatG: m.f,
          satFatG: m.sf, fiberG: m.fiber, sodiumMg: m.sodium,
          vitaminAMcg: m.vitA, vitaminCMg: m.vitC, vitaminDMcg: m.vitD,
          calciumMg: m.calcium, ironMg: m.iron,
          confidence: 0.9, createdAt,
        },
      });
    }
  }

  // Blood report for Alex
  const sampleLabData = {
    reportType: "Complete Blood Count + Metabolic Panel",
    labValues: [
      { testName: "Hemoglobin", value: 11.2, unit: "g/dL", referenceRange: "11.5-15.5", flag: "low", category: "Blood Count" },
      { testName: "RBC Count", value: 4.3, unit: "M/uL", referenceRange: "4.0-5.5", flag: "normal", category: "Blood Count" },
      { testName: "WBC Count", value: 7.2, unit: "K/uL", referenceRange: "4.5-13.5", flag: "normal", category: "Blood Count" },
      { testName: "Platelets", value: 265, unit: "K/uL", referenceRange: "150-400", flag: "normal", category: "Blood Count" },
      { testName: "Iron", value: 45, unit: "mcg/dL", referenceRange: "50-120", flag: "low", category: "Minerals" },
      { testName: "Ferritin", value: 12, unit: "ng/mL", referenceRange: "15-150", flag: "low", category: "Minerals" },
      { testName: "Calcium", value: 9.5, unit: "mg/dL", referenceRange: "8.5-10.5", flag: "normal", category: "Minerals" },
      { testName: "Vitamin D", value: 22, unit: "ng/mL", referenceRange: "30-100", flag: "low", category: "Vitamins" },
      { testName: "Vitamin B12", value: 320, unit: "pg/mL", referenceRange: "200-900", flag: "normal", category: "Vitamins" },
      { testName: "Folate", value: 8.5, unit: "ng/mL", referenceRange: "3.0-17.0", flag: "normal", category: "Vitamins" },
      { testName: "Blood Glucose", value: 88, unit: "mg/dL", referenceRange: "70-100", flag: "normal", category: "Metabolic" },
      { testName: "Total Cholesterol", value: 165, unit: "mg/dL", referenceRange: "<200", flag: "normal", category: "Lipids" },
      { testName: "HDL", value: 52, unit: "mg/dL", referenceRange: ">40", flag: "normal", category: "Lipids" },
      { testName: "LDL", value: 95, unit: "mg/dL", referenceRange: "<130", flag: "normal", category: "Lipids" },
    ],
    reportDate: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
    summary: "Slightly low hemoglobin, iron, and ferritin suggest mild iron deficiency. Vitamin D below optimal range.",
  };

  await prisma.bloodReport.create({
    data: {
      childId: child.id,
      fileName: "alex-blood-report-sample.pdf",
      filePath: "seed-sample.pdf",
      labJson: JSON.stringify(sampleLabData),
      rawAiOutput: JSON.stringify(sampleLabData),
      reportDate: new Date(Date.now() - 7 * 86400000),
    },
  });

  // Game progress for Alex
  await prisma.gameProgress.create({
    data: {
      childId: child.id,
      xp: 380,
      level: 3,
      currentStreak: 5,
      longestStreak: 7,
      lastStreakDate: new Date().toISOString().slice(0, 10),
      badgesJson: JSON.stringify(["first_meal", "streak_3", "balanced_plate", "protein_power"]),
    },
  });

  console.log(`Seeded kid Alex (${child.id}) with ${dailyMeals.flat().length} meals, game progress, blood report`);

  // --- Classmates for leaderboard ---
  for (const mate of classmates) {
    const c = await prisma.child.create({
      data: { name: mate.name, mode: "kid", demoWeightKg: 28 + Math.floor(Math.random() * 10) },
    });
    await prisma.gameProgress.create({
      data: {
        childId: c.id,
        xp: mate.xp,
        level: mate.level,
        currentStreak: mate.streak,
        longestStreak: mate.longest,
        badgesJson: JSON.stringify(mate.badges),
      },
    });
  }
  console.log(`Seeded ${classmates.length} classmates for leaderboard`);
  console.log("Seed complete!");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
