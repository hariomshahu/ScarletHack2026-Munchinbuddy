-- CreateTable
CREATE TABLE "BloodReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "labJson" TEXT NOT NULL,
    "rawAiOutput" TEXT NOT NULL,
    "reportDate" DATETIME,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloodReport_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "BloodReport_childId_uploadedAt_idx" ON "BloodReport"("childId", "uploadedAt");
