-- CreateTable
CREATE TABLE "Child" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "demoWeightKg" REAL NOT NULL DEFAULT 32,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "MealLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "rawTranscript" TEXT NOT NULL,
    "parsedJson" TEXT NOT NULL,
    "calories" REAL NOT NULL,
    "proteinG" REAL NOT NULL,
    "carbsG" REAL NOT NULL,
    "fatG" REAL NOT NULL,
    "satFatG" REAL NOT NULL,
    "fiberG" REAL NOT NULL DEFAULT 0,
    "sodiumMg" REAL NOT NULL DEFAULT 0,
    "confidence" REAL NOT NULL DEFAULT 0.7,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MealLog_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WearableDay" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "activeEnergyKcal" REAL NOT NULL,
    "steps" INTEGER NOT NULL,
    "exerciseMinutes" INTEGER NOT NULL,
    "restingEnergyKcal" REAL,
    "moveGoalKcal" REAL NOT NULL DEFAULT 400,
    "exerciseGoalMin" INTEGER NOT NULL DEFAULT 30,
    "standGoalHours" INTEGER NOT NULL DEFAULT 12,
    "standHours" INTEGER NOT NULL DEFAULT 8,
    "source" TEXT NOT NULL DEFAULT 'mock_watch',
    CONSTRAINT "WearableDay_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "start" DATETIME NOT NULL,
    "end" DATETIME NOT NULL,
    "audience" TEXT NOT NULL,
    "summaryMarkdown" TEXT NOT NULL,
    "statsJson" TEXT NOT NULL,
    "clinicalBulletsJson" TEXT,
    "dataQualityNotes" TEXT,
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Report_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "MealLog_childId_createdAt_idx" ON "MealLog"("childId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WearableDay_childId_date_key" ON "WearableDay"("childId", "date");

-- CreateIndex
CREATE INDEX "Report_childId_start_end_audience_idx" ON "Report"("childId", "start", "end", "audience");
