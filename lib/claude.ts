import Anthropic from "@anthropic-ai/sdk";

const DEFAULT_MODEL = "claude-sonnet-4-20250514";

function getModel(): string {
  return process.env.CLAUDE_MODEL ?? DEFAULT_MODEL;
}

function getClient(): Anthropic | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  return new Anthropic({ apiKey: key });
}

export type AppMode = "kid" | "parent";

export type ParsedMeal = {
  items: Array<{
    name: string;
    portionGuess: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    satFatG: number;
    fiberG: number;
    sodiumMg: number;
    vitaminAMcg: number;
    vitaminCMg: number;
    vitaminDMcg: number;
    calciumMg: number;
    ironMg: number;
  }>;
  flags: { high_sat_fat: boolean; high_protein_meal: boolean };
  confidence: number;
};

function mockParse(transcript: string): ParsedMeal {
  const t = transcript.trim() || "something yummy";
  return {
    items: [
      {
        name: "Logged meal (demo estimate)",
        portionGuess: t.slice(0, 120),
        calories: 320,
        proteinG: 12,
        carbsG: 40,
        fatG: 12,
        satFatG: 4,
        fiberG: 3,
        sodiumMg: 400,
        vitaminAMcg: 80,
        vitaminCMg: 12,
        vitaminDMcg: 0.5,
        calciumMg: 120,
        ironMg: 2,
      },
    ],
    flags: { high_sat_fat: false, high_protein_meal: false },
    confidence: 0.55,
  };
}

export async function parseMealFromTranscript(
  transcript: string,
): Promise<ParsedMeal> {
  const client = getClient();
  if (!client) return mockParse(transcript);

  const message = await client.messages.create({
    model: getModel(),
    max_tokens: 1500,
    system: `You are a nutrition logging assistant for a health demo.
Estimate reasonable macros AND micronutrients from vague descriptions.
Respond with ONLY valid minified JSON matching this shape (no markdown):
{"items":[{"name":string,"portionGuess":string,"calories":number,"proteinG":number,"carbsG":number,"fatG":number,"satFatG":number,"fiberG":number,"sodiumMg":number,"vitaminAMcg":number,"vitaminCMg":number,"vitaminDMcg":number,"calciumMg":number,"ironMg":number}],"flags":{"high_sat_fat":boolean,"high_protein_meal":boolean},"confidence":number}
Vitamin A in mcg RAE, Vitamin C in mg, Vitamin D in mcg, Calcium in mg, Iron in mg.`,
    messages: [
      {
        role: "user",
        content: `The user said they ate this (may be messy): """${transcript}"""`,
      },
    ],
  });

  const text = message.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No text from Claude");
  let raw = text.text.trim();
  if (raw.startsWith("```")) {
    raw = raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  const parsed = JSON.parse(raw) as ParsedMeal;
  if (!parsed.items?.length) throw new Error("Invalid parse structure");
  return parsed;
}

export function sumParsedMeal(p: ParsedMeal) {
  return p.items.reduce(
    (acc, i) => ({
      calories: acc.calories + i.calories,
      proteinG: acc.proteinG + i.proteinG,
      carbsG: acc.carbsG + i.carbsG,
      fatG: acc.fatG + i.fatG,
      satFatG: acc.satFatG + i.satFatG,
      fiberG: acc.fiberG + i.fiberG,
      sodiumMg: acc.sodiumMg + i.sodiumMg,
      vitaminAMcg: acc.vitaminAMcg + (i.vitaminAMcg ?? 0),
      vitaminCMg: acc.vitaminCMg + (i.vitaminCMg ?? 0),
      vitaminDMcg: acc.vitaminDMcg + (i.vitaminDMcg ?? 0),
      calciumMg: acc.calciumMg + (i.calciumMg ?? 0),
      ironMg: acc.ironMg + (i.ironMg ?? 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, satFatG: 0, fiberG: 0, sodiumMg: 0, vitaminAMcg: 0, vitaminCMg: 0, vitaminDMcg: 0, calciumMg: 0, ironMg: 0 },
  );
}

// --- Mode-aware coach reply ---

export async function coachReply(input: {
  childName: string;
  todayIn: number;
  todayBurn: number;
  lastMealSummary: string;
  avatarState: string;
  mealIsJunk?: boolean;
  mode?: AppMode;
  streak?: number;
  newBadges?: string[];
}): Promise<string> {
  const mode = input.mode ?? "kid";
  const isJunk = input.mealIsJunk ?? false;
  const client = getClient();

  if (!client) {
    if (mode === "kid") {
      if (isJunk) {
        return "Uh oh! That's a SUGARY treat and your buddy's tummy is NOT happy! 🤢 They feel all wobbly and slow... Quick, next time grab some crunchy carrots or a juicy apple so your buddy can ZOOM around again! 🥕🍎";
      }
      const avatarReaction = input.avatarState === "strong" ? "Look at those MUSCLES! 💪"
        : input.avatarState === "energy_high" ? "SO much ENERGY! ⚡"
        : input.avatarState === "heavy" ? "Oh no, your buddy's tummy HURTS! They feel SO heavy and sleepy... Quick, eat some crunchy veggies or juicy fruits to help them feel ZIPPY again! 🥕🍎"
        : input.avatarState === "tired_low_fuel" ? "Your buddy is falling ASLEEP! They need yummy healthy food to wake up! Try a banana or some carrots! 🍌"
        : "Keep feeding your buddy awesome stuff!";
      const streakMsg = input.streak && input.streak > 1 ? ` ${input.streak}-day streak, WOW!` : "";
      return input.avatarState === "heavy"
        ? avatarReaction
        : `YAY! Your buddy LOVED that food! ${avatarReaction}${streakMsg}`;
    }
    return `Logged! ${input.childName} ate about ${Math.round(input.todayIn)} kcal today, burned ${Math.round(input.todayBurn)}. ${input.lastMealSummary.slice(0, 80)}`;
  }

  const junkWarning = isJunk
    ? `\n\n⚠️ THIS MEAL IS JUNK FOOD / SUGARY DRINK. You MUST:
  1. Show the buddy feeling SICK, SLOW, or UNCOMFORTABLE — NOT happy or flexing
  2. Name the food and say it made the buddy feel BAD: "That coke made your buddy's tummy go BLEH!"
  3. Suggest a healthy alternative for next time
  NEVER celebrate or praise junk food. This app prevents childhood obesity and diabetes.`
    : "";

  const systemPrompts: Record<AppMode, string> = {
    kid: `You are a SUPER FUN game buddy talking to a little kid (age 6-10).
This app is for PREVENTING CHILDHOOD OBESITY AND DIABETES. Your #1 job is teaching kids what food is good vs bad for their body through their buddy character.

RULES - follow these EXACTLY:
- MAX 3 short sentences.
- NEVER say numbers. No calories, no grams, no percentages. EVER.
- Use CAPS for excitement: "WOOHOO!", "AMAZING!", "SO COOL!"

CRITICAL — JUDGE THE SPECIFIC FOOD, NOT JUST THE AVATAR STATE:
- Junk food (soda, candy, chips, cake, donuts, pizza, burgers, fries, ice cream, cookies, sugary drinks like coke/pepsi/juice boxes) = ALWAYS NEGATIVE reaction. The buddy feels SICK, SLOW, HEAVY, gets a tummy ache. NEVER praise junk food.
- Healthy food (fruits, vegetables, eggs, fish, chicken, rice, oats, nuts, yogurt, milk, salad, soup) = POSITIVE reaction. The buddy feels STRONG, FAST, ENERGETIC.

AVATAR STATE REACTIONS:
  - "strong" + healthy food = "Your buddy is FLEXING! Look at those MUSCLES! 💪"
  - "strong" + junk food = "Even though your buddy was strong, that junk food is making them feel YUCKY! 🤢"
  - "heavy" = "Oh no! Your buddy's tummy HURTS! They feel SO heavy and sleepy..."
  - "energy_high" = "Your buddy is BOUNCING off the walls with ENERGY! ⚡"
  - "tired_low_fuel" = "Your buddy is falling ASLEEP... they need yummy healthy food to wake up!"

- ALWAYS mention the food by name and how it affects the buddy
- ALWAYS suggest a healthy alternative when junk food is eaten: "Next time try some crunchy carrots or a yummy banana!"
${input.streak && input.streak > 1 ? `- They are on a ${input.streak}-day healthy streak! Celebrate it (only if they ate healthy)!` : ""}
${input.newBadges?.length ? `- They just earned NEW badges: ${input.newBadges.join(", ")}! Make it exciting!` : ""}
- No medical words. No shame. But SHOW CONSEQUENCES through the buddy's feelings.${junkWarning}`,

    parent: `You are MunchkinLog's nutrition assistant providing a concise update for a parent.
- 2-3 informative sentences with key numbers
- Mention calories eaten vs burned, notable macros
- Reference the specific food logged
- Flag any concerns gently (high sodium, low protein, etc.)
- Professional but warm tone`,
  };

  const message = await client.messages.create({
    model: getModel(),
    max_tokens: mode === "kid" ? 150 : 300,
    system: systemPrompts[mode],
    messages: [{ role: "user", content: JSON.stringify(input) }],
  });
  const text = message.content.find((b) => b.type === "text");
  return text?.type === "text" ? text.text : "You're doing great!";
}

// --- Blood report extraction ---

export type LabValue = {
  testName: string;
  value: number | string;
  unit: string;
  referenceRange: string;
  flag: "normal" | "low" | "high" | "borderline";
  category: string;
};

export type ParsedBloodReport = {
  reportType: string;
  labValues: LabValue[];
  reportDate: string | null;
  summary: string;
};

function mockBloodReport(): ParsedBloodReport {
  return {
    reportType: "Complete Blood Count + Metabolic Panel (demo)",
    labValues: [
      { testName: "Hemoglobin", value: 11.2, unit: "g/dL", referenceRange: "11.5-15.5", flag: "low", category: "Blood Count" },
      { testName: "Iron", value: 45, unit: "mcg/dL", referenceRange: "50-120", flag: "low", category: "Minerals" },
      { testName: "Vitamin D", value: 22, unit: "ng/mL", referenceRange: "30-100", flag: "low", category: "Vitamins" },
      { testName: "Calcium", value: 9.5, unit: "mg/dL", referenceRange: "8.5-10.5", flag: "normal", category: "Minerals" },
      { testName: "Blood Glucose", value: 88, unit: "mg/dL", referenceRange: "70-100", flag: "normal", category: "Metabolic" },
      { testName: "Total Cholesterol", value: 165, unit: "mg/dL", referenceRange: "<200", flag: "normal", category: "Lipids" },
      { testName: "Vitamin B12", value: 320, unit: "pg/mL", referenceRange: "200-900", flag: "normal", category: "Vitamins" },
    ],
    reportDate: null,
    summary: "Demo data. Shows low hemoglobin, low iron, and low vitamin D as example flags.",
  };
}

export async function parseBloodReport(
  base64Data: string,
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf",
): Promise<{ parsed: ParsedBloodReport; rawOutput: string }> {
  const client = getClient();
  if (!client) {
    const mock = mockBloodReport();
    return { parsed: mock, rawOutput: JSON.stringify(mock) };
  }

  const contentBlock: Anthropic.Messages.ContentBlockParam =
    mediaType === "application/pdf"
      ? { type: "document" as const, source: { type: "base64" as const, media_type: mediaType, data: base64Data } }
      : { type: "image" as const, source: { type: "base64" as const, media_type: mediaType, data: base64Data } };

  const message = await client.messages.create({
    model: getModel(),
    max_tokens: 3000,
    system: `You are a medical lab report data extractor. Extract ALL lab values from the blood report image/PDF.
Return ONLY valid minified JSON (no markdown, no explanation) matching this shape:
{"reportType":string,"labValues":[{"testName":string,"value":number|string,"unit":string,"referenceRange":string,"flag":"normal"|"low"|"high"|"borderline","category":string}],"reportDate":string|null,"summary":string}

Rules:
- Extract EVERY test result you can find
- Group tests by category (Blood Count, Lipids, Metabolic, Vitamins, Minerals, etc.)
- Set flag based on whether the value is within the reference range
- If the report shows a date, include it as reportDate in ISO format
- Summary should be 1-2 sentences noting any abnormal values`,
    messages: [
      { role: "user", content: [contentBlock, { type: "text", text: "Extract all lab values from this blood report." }] },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("No text response from Claude");

  const rawOutput = textBlock.text;
  let raw = rawOutput.trim();
  if (raw.startsWith("```")) {
    raw = raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  const parsed = JSON.parse(raw) as ParsedBloodReport;
  if (!parsed.labValues) throw new Error("Invalid blood report parse");
  return { parsed, rawOutput };
}

// --- Daily recommendations ---

export type DailyRecommendation = {
  remainingCalories: number;
  macroGaps: { proteinG: number; carbsG: number; fatG: number };
  suggestions: Array<{ meal: string; reason: string; approxCalories: number }>;
  deficiencyTips: string[];
  overallAdvice: string;
};

function mockRecommendation(remaining: number): DailyRecommendation {
  return {
    remainingCalories: remaining,
    macroGaps: { proteinG: 20, carbsG: 60, fatG: 10 },
    suggestions: [
      { meal: "Grilled chicken wrap with veggies", reason: "Good protein + balanced macros", approxCalories: 380 },
      { meal: "Banana smoothie with milk", reason: "Quick energy + calcium", approxCalories: 220 },
      { meal: "Apple slices with peanut butter", reason: "Healthy fats + fiber", approxCalories: 200 },
    ],
    deficiencyTips: ["Demo mode -- add ANTHROPIC_API_KEY for personalized tips"],
    overallAdvice: `You have about ${remaining} calories left today. Try to get some protein and colorful veggies!`,
  };
}

export async function dailyRecommendation(input: {
  childName: string;
  weightKg: number;
  caloriesEaten: number;
  caloriesBurned: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  bloodReportSummary: string | null;
  deficiencies: string[];
}): Promise<DailyRecommendation> {
  const targetCalories = Math.round(input.weightKg * 55);
  const remaining = Math.max(0, targetCalories - input.caloriesEaten + Math.round(input.caloriesBurned * 0.3));

  const client = getClient();
  if (!client) return mockRecommendation(remaining);

  const message = await client.messages.create({
    model: getModel(),
    max_tokens: 1500,
    system: `You are a nutrition advisor. Given current daily intake, activity, and blood report findings, suggest what to eat for the rest of the day.
Return ONLY valid minified JSON (no markdown) matching:
{"remainingCalories":number,"macroGaps":{"proteinG":number,"carbsG":number,"fatG":number},"suggestions":[{"meal":string,"reason":string,"approxCalories":number}],"deficiencyTips":[string],"overallAdvice":string}

Rules:
- Target ~${targetCalories} kcal/day for a ${input.weightKg}kg person
- Suggest 2-4 meals/snacks
- If blood report shows deficiencies, suggest specific foods that help
- overallAdvice should be 1-2 encouraging sentences
- No medical diagnosis`,
    messages: [{ role: "user", content: JSON.stringify(input) }],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return mockRecommendation(remaining);

  let raw = textBlock.text.trim();
  if (raw.startsWith("```")) {
    raw = raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  try {
    return JSON.parse(raw) as DailyRecommendation;
  } catch {
    return mockRecommendation(remaining);
  }
}

// --- Unified chat: intent classification + time range + nutrition advisor ---

export type ChatIntent = "log_meal" | "ask_nutrition" | "general_chat";

export type IntentResult = {
  intent: ChatIntent;
  days: number;
  periodLabel: string;
};

function extractTimeRangeFromKeywords(message: string): { days: number; periodLabel: string } {
  const lower = message.toLowerCase();

  const nDayMatch = lower.match(/(?:last|past)\s+(\d+)\s*days?/);
  if (nDayMatch) {
    const n = parseInt(nDayMatch[1], 10);
    return { days: Math.min(n, 90), periodLabel: `last ${n} days` };
  }

  const nWeekMatch = lower.match(/(?:last|past)\s+(\d+)\s*weeks?/);
  if (nWeekMatch) {
    const n = parseInt(nWeekMatch[1], 10);
    return { days: Math.min(n * 7, 90), periodLabel: `last ${n} weeks` };
  }

  if (/\bthis\s+month\b|\blast\s+month\b|\bpast\s+month\b|\b30\s*days?\b/.test(lower))
    return { days: 30, periodLabel: "this month" };
  if (/\btwo\s+weeks?\b|\b2\s+weeks?\b|\bfortnight\b/.test(lower))
    return { days: 14, periodLabel: "last 2 weeks" };
  if (/\bthis\s+week\b|\blast\s+week\b|\bpast\s+week\b|\bweekly\b|\b7\s*days?\b/.test(lower))
    return { days: 7, periodLabel: "this week" };
  if (/\byesterday\b/.test(lower))
    return { days: 2, periodLabel: "yesterday & today" };
  if (/\btoday\b|\bright\s+now\b|\bso\s+far\b/.test(lower))
    return { days: 1, periodLabel: "today" };

  return { days: 1, periodLabel: "today" };
}

export async function classifyIntent(message: string): Promise<IntentResult> {
  const client = getClient();
  const timeRange = extractTimeRangeFromKeywords(message);

  if (!client) {
    const lower = message.toLowerCase();
    const eatWords = ["ate", "had", "eaten", "drank", "drink", "lunch", "dinner", "breakfast", "snack", "pizza", "rice", "chicken", "milk"];
    const nutritionWords = ["should i eat", "what to eat", "suggest", "recommend", "calories left", "protein", "vitamin", "iron", "how much", "need more", "deficien", "blood report", "eating correctly", "eating right", "diet", "nutrition"];
    if (eatWords.some((w) => lower.includes(w)) && !nutritionWords.some((w) => lower.includes(w)))
      return { intent: "log_meal", ...timeRange };
    if (nutritionWords.some((w) => lower.includes(w)))
      return { intent: "ask_nutrition", ...timeRange };
    return { intent: "general_chat", ...timeRange };
  }

  const response = await client.messages.create({
    model: getModel(),
    max_tokens: 40,
    system: `Classify the user's message. Reply with ONLY a JSON object, nothing else:
{"intent":"<INTENT>","days":<NUMBER>}

INTENT must be one of:
- log_meal -- telling you what they ate/drank (e.g. "I had pizza")
- ask_nutrition -- asking about diet, what to eat, calories, vitamins, protein, blood report, etc.
- general_chat -- greetings, fun questions, anything else

DAYS = the time period they are asking about:
- 1 for today/now/no time mentioned
- 2 for yesterday
- 3 for "last 3 days"
- 7 for "this week"/"last week"
- 14 for "last 2 weeks"
- 30 for "this month"
- Use the number they mention, default to 1`,
    messages: [{ role: "user", content: message }],
  });

  const text = response.content.find((b) => b.type === "text");
  const raw = text?.type === "text" ? text.text.trim() : "";

  try {
    const parsed = JSON.parse(raw) as { intent: string; days: number };
    const intent: ChatIntent =
      parsed.intent === "log_meal" ? "log_meal" :
      parsed.intent === "ask_nutrition" ? "ask_nutrition" :
      "general_chat";
    const days = typeof parsed.days === "number" ? Math.max(1, Math.min(parsed.days, 90)) : timeRange.days;
    const periodLabel = days === 1 ? "today" :
      days === 2 ? "yesterday & today" :
      days === 7 ? "this week" :
      days === 14 ? "last 2 weeks" :
      days === 30 ? "this month" :
      `last ${days} days`;
    return { intent, days, periodLabel };
  } catch {
    const lower = raw.toLowerCase();
    const intent: ChatIntent =
      lower.includes("log_meal") ? "log_meal" :
      lower.includes("ask_nutrition") ? "ask_nutrition" :
      "general_chat";
    return { intent, ...timeRange };
  }
}

export type DayBreakdown = {
  date: string;
  caloriesIn: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sodiumMg: number;
  satFatG: number;
  totalBurnEstimate: number;
  steps: number;
  exerciseMinutes: number;
};

export type NutritionAdvisorInput = {
  childName: string;
  question: string;
  periodLabel: string;
  days: number;
  mode?: AppMode;
  totals: {
    caloriesIn: number;
    caloriesBurned: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    sodiumMg: number;
    satFatG: number;
    steps: number;
    exerciseMinutes: number;
  };
  dailyAvg: {
    caloriesIn: number;
    caloriesBurned: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  remainingCaloriesToday: number;
  dayBreakdown: DayBreakdown[];
  deficiencies: string[];
  avatarState: string;
  targetCaloriesPerDay: number;
};

export async function nutritionAdvisorReply(input: NutritionAdvisorInput): Promise<string> {
  const mode = input.mode ?? "kid";
  const client = getClient();
  const isToday = input.days === 1;
  const { totals, dailyAvg } = input;

  if (!client) {
    if (mode === "kid") {
      return isToday
        ? `Your buddy wants MORE awesome food! Try some colorful fruits or crunchy veggies next!`
        : `Your buddy has been eating GREAT this ${input.periodLabel}! Keep trying new colorful foods!`;
    }
    return `Over the ${input.periodLabel}, ${input.childName} averaged ${Math.round(dailyAvg.caloriesIn)} kcal/day with ${Math.round(dailyAvg.proteinG)}g protein daily. (Demo mode)`;
  }

  const dayBreakdownText = input.dayBreakdown.length <= 14
    ? `\nPer-day breakdown:\n${input.dayBreakdown.map((d) =>
        `  ${d.date}: ${Math.round(d.caloriesIn)} kcal in, ${Math.round(d.totalBurnEstimate)} kcal burned, P:${Math.round(d.proteinG)}g C:${Math.round(d.carbsG)}g F:${Math.round(d.fatG)}g fiber:${Math.round(d.fiberG)}g sodium:${Math.round(d.sodiumMg)}mg steps:${d.steps}`
      ).join("\n")}`
    : "";

  const statsBlock = `
Period: ${input.periodLabel} (${input.days} day${input.days > 1 ? "s" : ""})
Target: ~${input.targetCaloriesPerDay} kcal/day

${isToday ? "TODAY'S" : `${input.periodLabel.toUpperCase()} TOTAL`} stats:
- Calories eaten: ${Math.round(totals.caloriesIn)} kcal
- Calories burned: ${Math.round(totals.caloriesBurned)} kcal
- Protein: ${Math.round(totals.proteinG)}g | Carbs: ${Math.round(totals.carbsG)}g | Fat: ${Math.round(totals.fatG)}g
- Sat fat: ${Math.round(totals.satFatG)}g | Fiber: ${Math.round(totals.fiberG)}g | Sodium: ${Math.round(totals.sodiumMg)}mg
- Steps: ${totals.steps.toLocaleString()} | Exercise: ${totals.exerciseMinutes} min
${!isToday ? `\nDAILY AVERAGES:\n- Avg calories: ${Math.round(dailyAvg.caloriesIn)} kcal/day\n- Avg protein: ${Math.round(dailyAvg.proteinG)}g | carbs: ${Math.round(dailyAvg.carbsG)}g | fat: ${Math.round(dailyAvg.fatG)}g` : ""}
${isToday ? `- Remaining today: ~${input.remainingCaloriesToday} kcal` : ""}
- Avatar state: ${input.avatarState}
${input.deficiencies.length > 0 ? `- Blood report flags: ${input.deficiencies.join("; ")}` : "- No blood report on file"}
${dayBreakdownText}`;

  const modePrompts: Record<AppMode, string> = {
    kid: `You are a SUPER FUN game buddy for a little kid.
${statsBlock}

RULES:
- MAX 2 short sentences
- NEVER mention numbers, calories, grams, or percentages
- Talk about their buddy/avatar and how food makes it feel
- Use excitement: "WOOHOO!", "AMAZING!"
- For multi-day: "Your buddy has been getting STRONGER all week!"
- Suggest fun foods: "Try some crunchy carrots -- they are like POWER STICKS!"
- No medical words. Pure fun.`,

    parent: `You are a nutrition assistant providing data for a parent about their child.
${statsBlock}

RULES:
- Use actual numbers from the data above
- 3-5 sentences for multi-day, 2-4 for today
- Reference trends, flag concerns, suggest improvements
- Professional but warm tone
- Reference blood report deficiencies when relevant`,
  };

  const message = await client.messages.create({
    model: getModel(),
    max_tokens: mode === "kid" ? 150 : 500,
    system: modePrompts[mode],
    messages: [{ role: "user", content: input.question }],
  });

  const text = message.content.find((b) => b.type === "text");
  return text?.type === "text" ? text.text : "Try some colorful fruits and veggies!";
}

export async function reportNarrative(input: {
  audience: "family" | "pediatrician";
  statsJson: object;
  limitations: string;
}): Promise<string> {
  const client = getClient();
  if (!client) {
    if (input.audience === "family") {
      return `## This week\nFamilies see trends in the charts. Demo-mode summary: keep offering colorful plates and regular meal times.\n\n_Data is estimated; ${input.limitations}_`;
    }
    return `## Visit-oriented notes (demo)\n- Review intake vs activity trends in attached stats.\n- Intake is voice-estimated; wearable data simulated.\n\n_Add ANTHROPIC_API_KEY for AI-generated narrative._`;
  }

  const system =
    input.audience === "family"
      ? `Write a supportive weekly/monthly summary for parents. Use markdown with short sections: Highlights, Gentle watch-outs, Ideas for next week. Non-clinical.`
      : `You assist pediatric clinicians with visit prep only. Use markdown: Observed patterns (bullet), Energy balance context, Macro/fiber/sodium notes if data present, Questions for discussion. Explicitly state limitations. Non-diagnostic. Professional tone.`;

  const message = await client.messages.create({
    model: getModel(),
    max_tokens: 1200,
    system: system + `\nAlways end with a one-line disclaimer about estimates and need for clinical assessment.`,
    messages: [
      {
        role: "user",
        content: `limitations: ${input.limitations}\n\nstats:\n` + JSON.stringify(input.statsJson, null, 2),
      },
    ],
  });
  const text = message.content.find((b) => b.type === "text");
  return text?.type === "text" ? text.text : "_No narrative generated._";
}
