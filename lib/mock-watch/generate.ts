import type { Prisma } from "@prisma/client";
import { readFileSync } from "fs";
import { join } from "path";
import { addDays, startOfDay } from "@/lib/date-utils";

export type ScenarioName = "sedentary" | "sports" | "average";

type Range = { min: number; max: number };

type ScenarioFile = {
  label: string;
  activeEnergyKcal: Range;
  steps: Range;
  exerciseMinutes: Range;
  restingEnergyKcal: Range;
  standHours: Range;
};

function loadScenario(name: ScenarioName): ScenarioFile {
  const p = join(process.cwd(), "lib/mock-watch/scenarios", `${name}.json`);
  return JSON.parse(readFileSync(p, "utf8")) as ScenarioFile;
}

function rnd(seed: number, dayIndex: number, salt: number): number {
  const x = Math.sin(seed * 9973 + dayIndex * 131 + salt) * 10000;
  return x - Math.floor(x);
}

function pick(r: Range, seed: number, dayIndex: number, salt: number): number {
  const t = rnd(seed, dayIndex, salt);
  return Math.round(r.min + t * (r.max - r.min));
}

export type GeneratedDay = Omit<Prisma.WearableDayCreateManyInput, "id" | "childId">;

export function generateWearableDays(
  childId: string,
  scenario: ScenarioName,
  numDays: number,
  endDate: Date,
  seed = 42,
): GeneratedDay[] {
  const s = loadScenario(scenario);
  const out: GeneratedDay[] = [];
  const end = startOfDay(endDate);
  for (let i = 0; i < numDays; i++) {
    const dayIndex = numDays - 1 - i;
    const date = addDays(end, -dayIndex);
    out.push({
      date,
      activeEnergyKcal: pick(s.activeEnergyKcal, seed, dayIndex, 1),
      steps: pick(s.steps, seed, dayIndex, 2),
      exerciseMinutes: pick(s.exerciseMinutes, seed, dayIndex, 3),
      restingEnergyKcal: pick(s.restingEnergyKcal, seed, dayIndex, 4),
      standHours: pick(s.standHours, seed, dayIndex, 5),
      moveGoalKcal: 400,
      exerciseGoalMin: 30,
      standGoalHours: 12,
      source: "mock_watch",
    });
  }
  return out;
}

