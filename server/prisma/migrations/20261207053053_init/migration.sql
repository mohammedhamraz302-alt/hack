-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "age" INTEGER,
    "sex" TEXT,
    "heightCm" INTEGER,
    "weightKg" REAL,
    "goal" TEXT NOT NULL DEFAULT 'GENERAL_HEALTH',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "DailyLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "sleepHrs" REAL NOT NULL,
    "sleepQuality" INTEGER NOT NULL,
    "bedtime" TEXT NOT NULL,
    "steps" INTEGER NOT NULL,
    "sitHrs" REAL NOT NULL,
    "workoutMin" INTEGER NOT NULL,
    "workoutIntensity" INTEGER NOT NULL,
    "calories" INTEGER NOT NULL,
    "proteinG" INTEGER NOT NULL,
    "carbsG" INTEGER NOT NULL,
    "fatG" INTEGER NOT NULL,
    "waterL" REAL NOT NULL,
    "caffeineMg" INTEGER NOT NULL,
    "alcoholUnits" REAL NOT NULL,
    "stress" INTEGER NOT NULL,
    "mood" INTEGER NOT NULL,
    "focusHrs" REAL NOT NULL,
    "screenHrs" REAL NOT NULL,
    "restingHr" INTEGER NOT NULL,
    "hrv" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DailyLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TwinSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "dailyLogId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "nervousScore" INTEGER NOT NULL,
    "cardioScore" INTEGER NOT NULL,
    "muscularScore" INTEGER NOT NULL,
    "skeletalScore" INTEGER NOT NULL,
    "respiratoryScore" INTEGER NOT NULL,
    "digestiveScore" INTEGER NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "energyLevel" INTEGER NOT NULL,
    "recoveryPct" INTEGER NOT NULL,
    "postureRisk" INTEGER NOT NULL,
    "fitnessTrend" REAL NOT NULL,
    "reasonsJson" JSONB NOT NULL,
    "chainsJson" JSONB NOT NULL,
    CONSTRAINT "TwinSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TwinSnapshot_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Insight" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "relatedSystems" JSONB NOT NULL,
    "severity" TEXT NOT NULL,
    CONSTRAINT "Insight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Scenario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "baseDate" DATETIME NOT NULL,
    "overridesJson" JSONB NOT NULL,
    "resultJson" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Scenario_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "DailyLog_userId_date_idx" ON "DailyLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyLog_userId_date_key" ON "DailyLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "TwinSnapshot_dailyLogId_key" ON "TwinSnapshot"("dailyLogId");

-- CreateIndex
CREATE INDEX "TwinSnapshot_userId_date_idx" ON "TwinSnapshot"("userId", "date");

-- CreateIndex
CREATE INDEX "Insight_userId_date_idx" ON "Insight"("userId", "date");

-- CreateIndex
CREATE INDEX "Scenario_userId_baseDate_idx" ON "Scenario"("userId", "baseDate");
