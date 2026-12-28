import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { requireAuth } from '../middleware/auth.js';
import { computeTwin } from '../services/twinEngine.js';
import { generateInsights } from '../services/insightService.js';
import { compareTwin } from '../services/whatIfService.js';

const router = express.Router();
const prisma = new PrismaClient();

const logSchema = z.object({
  date: z.string().min(10), sleepHrs: z.number().min(0).max(14), sleepQuality: z.number().min(1).max(10), bedtime: z.string().default('23:30'),
  steps: z.number().int().min(0).max(100000), sitHrs: z.number().min(0).max(24), workoutMin: z.number().int().min(0).max(600), workoutIntensity: z.number().int().min(1).max(10),
  calories: z.number().int().min(0).max(10000), proteinG: z.number().int().min(0).max(500), carbsG: z.number().int().min(0).max(1000), fatG: z.number().int().min(0).max(500), waterL: z.number().min(0).max(20), caffeineMg: z.number().int().min(0).max(1000), alcoholUnits: z.number().min(0).max(30),
  stress: z.number().int().min(1).max(10), mood: z.number().int().min(1).max(10), focusHrs: z.number().min(0).max(24), screenHrs: z.number().min(0).max(24), restingHr: z.number().int().min(35).max(220).optional(), hrv: z.number().int().min(10).max(200).optional()
});

const dateOnly = (value) => new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
const storyDay = (offset) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - 13 + offset); return d; };
const defaultBaselineLog = { sleepHrs: 7.5, sleepQuality: 8, bedtime: '22:45', steps: 9000, sitHrs: 5, workoutMin: 45, workoutIntensity: 7, calories: 2200, proteinG: 125, carbsG: 260, fatG: 70, waterL: 2.5, caffeineMg: 150, alcoholUnits: 0, stress: 3, mood: 8, focusHrs: 5, screenHrs: 5 };
const demoStory = [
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

router.use(requireAuth);

router.get('/profile', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true, name: true, email: true, age: true, sex: true, heightCm: true, weightKg: true, goal: true } });
  res.json({ user });
});
const snapshotPayload = (result, date) => ({
  date,
  nervousScore: result.scores.nervous,
  cardioScore: result.scores.cardio,
  muscularScore: result.scores.muscular,
  skeletalScore: result.scores.skeletal,
  respiratoryScore: result.scores.respiratory,
  digestiveScore: result.scores.digestive,
  overallScore: result.derived.overallScore,
  energyLevel: result.derived.energyLevel,
  recoveryPct: result.derived.recoveryPct,
  postureRisk: result.derived.postureRisk,
  fitnessTrend: result.derived.fitnessTrend,
  reasonsJson: result.reasons,
  chainsJson: result.chains
});

router.put('/profile', async (req, res, next) => {
  try {
    const data = z.object({ name: z.string().min(2), age: z.number().int().min(10).max(120).optional(), sex: z.string().optional(), heightCm: z.number().int().min(100).max(250).optional(), weightKg: z.number().min(30).max(300).optional(), goal: z.enum(['FAT_LOSS','MUSCLE_GAIN','ENDURANCE','GENERAL_HEALTH']) }).parse(req.body);
    const user = await prisma.user.update({ where: { id: req.user.sub }, data, select: { id: true, name: true, email: true, age: true, sex: true, heightCm: true, weightKg: true, goal: true } });
    const latestLog = await prisma.dailyLog.findFirst({ where: { userId: user.id }, orderBy: { date: 'desc' } });
    if (latestLog) {
      const prevSnap = await prisma.twinSnapshot.findFirst({ where: { userId: user.id, date: { lt: latestLog.date } }, orderBy: { date: 'desc' } });
      const recomputed = computeTwin(latestLog, prevSnap, user);
      await prisma.twinSnapshot.update({
        where: { dailyLogId: latestLog.id },
        data: snapshotPayload(recomputed, latestLog.date)
      });
    }
    res.json({ user });
  } catch (error) { next(error); }
});

async function saveComputedLog(req, logData) {
  const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
  if (!user) {
    const err = new Error('Your session is invalid');
    err.status = 401;
    err.code = 'INVALID_TOKEN';
    throw err;
  }
  const date = dateOnly(logData.date);
  const previous = await prisma.twinSnapshot.findFirst({ where: { userId: user.id, date: { lt: date } }, orderBy: { date: 'desc' } });
  const input = { ...logData, restingHr: logData.restingHr ?? undefined, hrv: logData.hrv ?? undefined };
  const result = computeTwin(input, previous, user);
  const data = { ...logData, date, restingHr: result.derived.restingHr, hrv: result.derived.hrv, userId: user.id };
  delete data.dateTime;
  const log = await prisma.dailyLog.upsert({ where: { userId_date: { userId: user.id, date } }, update: data, create: data });
  const snapData = snapshotPayload(result, date);
  const snapshot = await prisma.twinSnapshot.upsert({
    where: { dailyLogId: log.id },
    update: snapData,
    create: { userId: user.id, dailyLogId: log.id, ...snapData },
    include: { log: true }
  });
  const logs = (await prisma.dailyLog.findMany({ where: { userId: user.id }, orderBy: { date: 'desc' }, take: 14 })).reverse();
  const snaps = (await prisma.twinSnapshot.findMany({ where: { userId: user.id }, orderBy: { date: 'desc' }, take: 14 })).reverse();
  const generated = generateInsights(logs, snaps);
  await prisma.insight.deleteMany({ where: { userId: user.id, date: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 365) } } });
  await prisma.insight.createMany({ data: generated.map((item) => ({ ...item, userId: user.id, date, relatedSystems: item.relatedSystems })) });
  const insights = await prisma.insight.findMany({ where: { userId: user.id }, orderBy: { date: 'desc' }, take: 20 });
  return { log, snapshot, insights };
}

router.post('/logs', async (req, res, next) => { try { const data = logSchema.parse(req.body); res.json(await saveComputedLog(req, data)); } catch (error) { next(error); } });
router.get('/logs', async (req, res) => { const logs = await prisma.dailyLog.findMany({ where: { userId: req.user.sub, ...(req.query.from && { date: { gte: dateOnly(req.query.from), ...(req.query.to && { lte: dateOnly(req.query.to) }) } }) }, orderBy: { date: 'asc' } }); res.json({ logs }); });
router.get('/logs/:date', async (req, res) => { const log = await prisma.dailyLog.findUnique({ where: { userId_date: { userId: req.user.sub, date: dateOnly(req.params.date) } } }); res.json({ log }); });

const wearableMetricSchema = z.object({
  date: z.string().min(10),
  sleepHrs: z.number().min(0).max(14).optional(),
  sleepQuality: z.number().int().min(1).max(10).optional(),
  bedtime: z.string().optional(),
  steps: z.number().int().min(0).max(100000).optional(),
  workoutMin: z.number().int().min(0).max(600).optional(),
  workoutIntensity: z.number().int().min(1).max(10).optional(),
  calories: z.number().int().min(0).max(10000).optional(),
  restingHr: z.number().int().min(35).max(220).optional(),
  hrv: z.number().int().min(10).max(200).optional(),
  standMinutes: z.number().int().min(0).max(1440).optional(),
  walkingDistanceKm: z.number().min(0).max(500).optional()
});

const wearableProviders = new Set([
  'apple_health',
  'health_connect',
  'samsung_health',
  'fitbit',
  'garmin',
  'generic'
]);

async function syncWearable(req, res, provider) {
  const incoming = wearableMetricSchema.parse(req.body);
  const date = dateOnly(incoming.date);
  const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
  if (!user) return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Your session is invalid', details: null } });

  const existing = await prisma.dailyLog.findUnique({
    where: { userId_date: { userId: user.id, date } }
  });
  const merged = {
    ...defaultBaselineLog,
    ...(existing || {}),
    ...incoming,
    date: incoming.date,
    source: provider,
    sourceSyncedAt: new Date()
  };
  delete merged.id;
  delete merged.userId;
  delete merged.createdAt;
  delete merged.updatedAt;
  delete merged.standMinutes;
  delete merged.walkingDistanceKm;

  const data = logSchema.parse(merged);
  const result = await saveComputedLog(req, data);
  await prisma.dailyLog.update({
    where: { userId_date: { userId: user.id, date } },
    data: { source: provider, sourceSyncedAt: new Date() }
  });
  await prisma.wearableConnection.upsert({
    where: { userId_provider: { userId: user.id, provider } },
    update: { connected: true, lastSyncedAt: new Date() },
    create: { userId: user.id, provider, connected: true, lastSyncedAt: new Date() }
  });
  res.json({
    ...result,
    source: provider,
    syncedAt: new Date().toISOString(),
    acceptedMetrics: Object.keys(incoming).filter((key) => key !== 'date')
  });
}

router.post('/wearables/apple-health/sync', async (req, res, next) => {
  try {
    await syncWearable(req, res, 'apple_health');
  } catch (error) { next(error); }
});

router.post('/wearables/:provider/sync', async (req, res, next) => {
  try {
    if (!wearableProviders.has(req.params.provider)) {
      return res.status(404).json({ error: { code: 'UNSUPPORTED_WEARABLE', message: 'Unsupported wearable provider', details: null } });
    }
    await syncWearable(req, res, req.params.provider);
  } catch (error) { next(error); }
});

router.get('/wearables/status', async (req, res) => {
  const providers = [
    { id: 'apple_health', name: 'Apple Health' },
    { id: 'health_connect', name: 'Health Connect' },
    { id: 'samsung_health', name: 'Samsung Health' },
    { id: 'fitbit', name: 'Fitbit' },
    { id: 'garmin', name: 'Garmin' },
    { id: 'generic', name: 'Other / Generic Device' }
  ];
  const connections = await prisma.wearableConnection.findMany({
    where: { userId: req.user.sub },
    orderBy: { lastSyncedAt: 'desc' }
  });
  const integrations = await Promise.all(providers.map(async (provider) => {
    const connection = connections.find((item) => item.provider === provider.id);
    const latest = connection ? await prisma.dailyLog.findFirst({
      where: { userId: req.user.sub, source: provider.id },
      orderBy: { sourceSyncedAt: 'desc' },
      select: { date: true, sourceSyncedAt: true, steps: true, restingHr: true, hrv: true, sleepHrs: true }
    }) : null;
    return {
      ...provider,
      connected: Boolean(connection?.connected),
      lastSyncedAt: connection?.lastSyncedAt || null,
      latestMetrics: latest
    };
  }));
  res.json({
    integrations
  });
});

router.get('/twin/today', async (req, res) => { const snapshot = await prisma.twinSnapshot.findFirst({ where: { userId: req.user.sub }, orderBy: { date: 'desc' }, include: { log: true } }); res.json({ snapshot }); });
router.get('/twin/timeline', async (req, res) => {
  const days = Math.min(60, Number(req.query.days || 14));
  const latest = await prisma.twinSnapshot.findMany({ where: { userId: req.user.sub }, orderBy: { date: 'desc' }, take: days, include: { log: true } });
  res.json({ snapshots: latest.reverse() });
});
router.get('/twin/:date', async (req, res) => { const snapshot = await prisma.twinSnapshot.findFirst({ where: { userId: req.user.sub, date: dateOnly(req.params.date) }, include: { log: true } }); res.json({ snapshot }); });

router.post('/whatif', async (req, res, next) => {
  try {
    const body = z.object({ baseDate: z.string(), overrides: z.record(z.string(), z.union([z.number(), z.string()])), save: z.boolean().optional(), name: z.string().optional() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Your session is invalid', details: null } });
    let log = await prisma.dailyLog.findUnique({ where: { userId_date: { userId: user.id, date: dateOnly(body.baseDate) } } });
    if (!log) log = await prisma.dailyLog.findFirst({ where: { userId: user.id }, orderBy: { date: 'desc' } });
    if (!log) log = { ...defaultBaselineLog, date: dateOnly(body.baseDate) };
    const previous = log.id ? await prisma.twinSnapshot.findFirst({ where: { userId: user.id, date: { lt: log.date } }, orderBy: { date: 'desc' } }) : null;
    const before = computeTwin(log, previous, user);
    const merged = { ...log, ...body.overrides };
    const after = computeTwin(merged, previous, user);
    const result = compareTwin(before, after, log, body.overrides);
    if (body.save) {
      const scenario = await prisma.scenario.create({ data: { userId: user.id, name: body.name || 'Lifestyle scenario', baseDate: log.date, overridesJson: body.overrides, resultJson: result } });
      return res.json({ ...result, saved: scenario });
    }
    res.json(result);
  } catch (error) { next(error); }
});
router.get('/whatif/saved', async (req, res) => { const scenarios = await prisma.scenario.findMany({ where: { userId: req.user.sub }, orderBy: { createdAt: 'desc' } }); res.json({ scenarios }); });
router.delete('/whatif/saved/:id', async (req, res) => {
  await prisma.scenario.deleteMany({ where: { id: req.params.id, userId: req.user.sub } });
  res.json({ ok: true });
});
router.get('/insights', async (req, res) => { const limit = Math.min(50, Number(req.query.limit || 20)); const insights = await prisma.insight.findMany({ where: { userId: req.user.sub }, orderBy: { date: 'desc' }, take: limit }); res.json({ insights }); });

router.post('/demo/reset', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found', details: null } });
    await prisma.scenario.deleteMany({ where: { userId: user.id } });
    await prisma.insight.deleteMany({ where: { userId: user.id } });
    await prisma.twinSnapshot.deleteMany({ where: { userId: user.id } });
    await prisma.dailyLog.deleteMany({ where: { userId: user.id } });
    let previous = null;
    for (let i = 0; i < demoStory.length; i++) {
      const logData = { ...defaultBaselineLog, ...demoStory[i] };
      const date = storyDay(i);
      const result = computeTwin(logData, previous, user);
      logData.restingHr = result.derived.restingHr;
      logData.hrv = result.derived.hrv;
      const log = await prisma.dailyLog.create({ data: { ...logData, date, userId: user.id } });
      previous = await prisma.twinSnapshot.create({ data: { userId: user.id, dailyLogId: log.id, date, nervousScore: result.scores.nervous, cardioScore: result.scores.cardio, muscularScore: result.scores.muscular, skeletalScore: result.scores.skeletal, respiratoryScore: result.scores.respiratory, digestiveScore: result.scores.digestive, overallScore: result.derived.overallScore, energyLevel: result.derived.energyLevel, recoveryPct: result.derived.recoveryPct, postureRisk: result.derived.postureRisk, fitnessTrend: result.derived.fitnessTrend, reasonsJson: result.reasons, chainsJson: result.chains } });
    }
    const logs = await prisma.dailyLog.findMany({ where: { userId: user.id }, orderBy: { date: 'asc' } });
    const snapshots = await prisma.twinSnapshot.findMany({ where: { userId: user.id }, orderBy: { date: 'asc' } });
    const generated = generateInsights(logs, snapshots);
    await prisma.insight.createMany({ data: generated.map((item, i) => ({ userId: user.id, date: storyDay(13 - i), type: item.type, title: item.title, body: item.body, relatedSystems: item.relatedSystems, severity: item.severity })) });
    res.json({ ok: true });
  } catch (error) { next(error); }
});

export default router;
