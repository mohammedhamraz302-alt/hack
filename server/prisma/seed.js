import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { computeTwin } from '../src/services/twinEngine.js';
import { generateInsights } from '../src/services/insightService.js';

const prisma = new PrismaClient();
const day = (offset) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - 13 + offset); return d; };
const defaults = { sleepQuality: 8, bedtime: '22:45', steps: 9000, sitHrs: 5, workoutMin: 45, workoutIntensity: 7, calories: 2200, proteinG: 125, carbsG: 260, fatG: 70, waterL: 2.5, caffeineMg: 150, alcoholUnits: 0, stress: 3, mood: 8, focusHrs: 5, screenHrs: 5 };

async function main() {
  await prisma.user.deleteMany({ where: { email: 'demo@bodyverse.app' } });
  const user = await prisma.user.create({ data: { name: 'Arjun', email: 'demo@bodyverse.app', passwordHash: await bcrypt.hash('demo1234', 10), age: 24, sex: 'Male', heightCm: 178, weightKg: 72, goal: 'GENERAL_HEALTH' } });
  const story = [
    { sleepHrs: 8.2 }, { sleepHrs: 8.0 }, { sleepHrs: 7.8 },
    { sleepHrs: 4.5, sleepQuality: 3, bedtime: '01:20', sitHrs: 10, steps: 1800, workoutMin: 0, stress: 8, mood: 4, screenHrs: 9, caffeineMg: 420, alcoholUnits: 2.5, proteinG: 70 },
    { sleepHrs: 5.8, sleepQuality: 5, sitHrs: 9, steps: 2600, workoutMin: 20, stress: 7, proteinG: 75 },
    { sleepHrs: 6.2, sleepQuality: 6, sitHrs: 8.5, steps: 4200, workoutMin: 35, stress: 6, proteinG: 82 },
    { sleepHrs: 8.0, sleepQuality: 8, sitHrs: 6, steps: 8200, workoutMin: 50, stress: 4, proteinG: 120 },
    { sleepHrs: 7.7, steps: 8500, sitHrs: 6.5, workoutMin: 45, stress: 4, proteinG: 125 },
    { sleepHrs: 7.9, steps: 9200, sitHrs: 5.5, workoutMin: 55, stress: 3, proteinG: 130 },
    { sleepHrs: 8.1, steps: 9600, sitHrs: 5, workoutMin: 50, stress: 3, proteinG: 135 },
    { sleepHrs: 7.6, steps: 8900, sitHrs: 5.5, workoutMin: 60, stress: 4, proteinG: 140 },
    { sleepHrs: 8.0, steps: 10200, sitHrs: 4.5, workoutMin: 55, stress: 3, proteinG: 145 },
    { sleepHrs: 8.2, steps: 11000, sitHrs: 4, workoutMin: 65, stress: 2, proteinG: 150 },
    { sleepHrs: 8.1, steps: 12000, sitHrs: 4, workoutMin: 60, stress: 2, proteinG: 155 }
  ];
  let previous = null;
  for (let i = 0; i < story.length; i++) {
    const logData = { ...defaults, ...story[i] };
    const date = day(i);
    const result = computeTwin(logData, previous, user);
    logData.restingHr = result.derived.restingHr;
    logData.hrv = result.derived.hrv;
    const log = await prisma.dailyLog.create({ data: { ...logData, date, userId: user.id } });
    const snapshot = await prisma.twinSnapshot.create({ data: { userId: user.id, dailyLogId: log.id, date, nervousScore: result.scores.nervous, cardioScore: result.scores.cardio, muscularScore: result.scores.muscular, skeletalScore: result.scores.skeletal, respiratoryScore: result.scores.respiratory, digestiveScore: result.scores.digestive, overallScore: result.derived.overallScore, energyLevel: result.derived.energyLevel, recoveryPct: result.derived.recoveryPct, postureRisk: result.derived.postureRisk, fitnessTrend: result.derived.fitnessTrend, reasonsJson: result.reasons, chainsJson: result.chains } });
    previous = snapshot;
  }
  const logs = await prisma.dailyLog.findMany({ where: { userId: user.id }, orderBy: { date: 'asc' } });
  const snapshots = await prisma.twinSnapshot.findMany({ where: { userId: user.id }, orderBy: { date: 'asc' } });
  const insights = generateInsights(logs, snapshots);
  await prisma.insight.createMany({ data: insights.map((item, i) => ({ userId: user.id, date: day(13 - i), type: item.type, title: item.title, body: item.body, relatedSystems: item.relatedSystems, severity: item.severity })) });
  console.log('Seeded Arjun and 14 BODYVERSE story days');
}
main().finally(() => prisma.$disconnect());
