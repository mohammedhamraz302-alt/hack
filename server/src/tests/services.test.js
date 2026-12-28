import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { EventEmitter } from 'node:events';
import { PrismaClient } from '@prisma/client';
import { computeTwin } from '../services/twinEngine.js';
import { compareTwin } from '../services/whatIfService.js';
import { generateInsights } from '../services/insightService.js';
import { createApp } from '../app.js';

const base = {
  sleepHrs: 8,
  sleepQuality: 8,
  bedtime: '22:45',
  steps: 9000,
  sitHrs: 5,
  workoutMin: 45,
  workoutIntensity: 7,
  calories: 2200,
  proteinG: 125,
  carbsG: 260,
  fatG: 70,
  waterL: 2.5,
  caffeineMg: 150,
  alcoholUnits: 0,
  stress: 3,
  mood: 8,
  focusHrs: 5,
  screenHrs: 5
};

function invokeExpress(app, { method = 'GET', url, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = { ...headers };
    req.socket = { remoteAddress: '127.0.0.1' };
    req.ip = '127.0.0.1';
    if (body !== null) {
      req.body = body;
      req._body = true;
    }

    const resHeaders = {};
    const chunks = [];
    const res = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (k, v) => {
      resHeaders[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => resHeaders[k.toLowerCase()];
    res.removeHeader = (k) => {
      delete resHeaders[k.toLowerCase()];
    };
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (payload) => {
      res.end(JSON.stringify(payload));
      return res;
    };
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      const text = Buffer.concat(chunks).toString('utf8');
      let parsed = text;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        // leave text
      }
      resolve({ status: res.statusCode, body: parsed, headers: resHeaders });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
      else resolve({ status: 404, body: null, headers: resHeaders });
    });
  });
}

describe('Percentage integrity and counterfactual services', () => {
  it('computes exact weighted overallScore from the 6 systems summing to 100%', () => {
    const res = computeTwin(base, null, { weightKg: 72 });
    const expected = Math.round(
      res.scores.nervous * 0.22 +
        res.scores.cardio * 0.2 +
        res.scores.muscular * 0.15 +
        res.scores.skeletal * 0.15 +
        res.scores.respiratory * 0.13 +
        res.scores.digestive * 0.15
    );
    expect(res.derived.overallScore).toBe(expected);
    for (const val of [
      res.derived.overallScore,
      res.derived.recoveryPct,
      res.derived.energyLevel,
      res.derived.postureRisk,
      res.derived.fitnessTrend,
      ...Object.values(res.scores)
    ]) {
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(100);
    }
  });

  it('computes exact percentage deltas in compareTwin', () => {
    const before = computeTwin({ ...base, sleepHrs: 4.5, sitHrs: 10, stress: 8 }, null, { weightKg: 72 });
    const overrides = { sleepHrs: 8.5, sitHrs: 4, stress: 2 };
    const after = computeTwin({ ...base, ...overrides }, null, { weightKg: 72 });
    const cmp = compareTwin(before, after, { ...base, sleepHrs: 4.5, sitHrs: 10, stress: 8 }, overrides);

    expect(cmp.deltas.overallScore).toBe(after.derived.overallScore - before.derived.overallScore);
    expect(cmp.deltas.recoveryPct).toBe(after.derived.recoveryPct - before.derived.recoveryPct);
    expect(cmp.deltas.energyLevel).toBe(after.derived.energyLevel - before.derived.energyLevel);
    expect(cmp.deltas.postureRisk).toBe(after.derived.postureRisk - before.derived.postureRisk);
    expect(cmp.deltas.cardio).toBe(after.scores.cardio - before.scores.cardio);
    expect(cmp.narrative).toContain('%');
  });

  it('generates correlation and streak insights for multi-day logs', () => {
    const logs = [
      { ...base, sitHrs: 5, stress: 3 },
      { ...base, sitHrs: 10, sleepHrs: 5, stress: 8 },
      { ...base, sitHrs: 10, sleepHrs: 4.5, stress: 8 }
    ];
    const snaps = logs.map((l) => {
      const r = computeTwin(l, null, { weightKg: 72 });
      return {
        nervousScore: r.scores.nervous,
        cardioScore: r.scores.cardio,
        skeletalScore: r.scores.skeletal,
        fitnessTrend: r.derived.fitnessTrend
      };
    });
    const insights = generateInsights(logs, snaps);
    expect(insights.length).toBeGreaterThan(0);
  });
});

describe('API routes end-to-end (in-process)', () => {
  const prisma = new PrismaClient();
  const app = createApp();
  let token = '';
  let latestDate = '';

  beforeAll(async () => {
    const login = await invokeExpress(app, {
      method: 'POST',
      url: '/api/auth/login',
      body: { email: 'demo@bodyverse.app', password: 'demo1234' }
    });
    expect(login.status).toBe(200);
    token = login.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns today snapshot, 14-day timeline, and insights with valid percentages', async () => {
    const authHdr = { authorization: `Bearer ${token}` };
    const today = await invokeExpress(app, { url: '/api/twin/today', headers: authHdr });
    expect(today.status).toBe(200);
    expect(today.body.snapshot).toBeTruthy();
    expect(today.body.snapshot.overallScore).toBeGreaterThanOrEqual(0);
    expect(today.body.snapshot.overallScore).toBeLessThanOrEqual(100);
    latestDate = today.body.snapshot.date.slice(0, 10);

    const timeline = await invokeExpress(app, { url: '/api/twin/timeline?days=14', headers: authHdr });
    expect(timeline.status).toBe(200);
    expect(timeline.body.snapshots.length).toBe(14);
  });

  it('saves and deletes What-If scenarios and resets demo cleanly without invalidating session', async () => {
    const authHdr = { authorization: `Bearer ${token}` };

    const sim = await invokeExpress(app, {
      method: 'POST',
      url: '/api/whatif',
      headers: authHdr,
      body: {
        baseDate: latestDate,
        overrides: { sleepHrs: 4.5, sitHrs: 10, stress: 8 },
        save: true,
        name: 'Vitest Crash Simulation'
      }
    });
    expect(sim.status).toBe(200);
    expect(sim.body.saved?.id).toBeTruthy();
    expect(sim.body.deltas.overallScore).toBeLessThan(0);

    const saved = await invokeExpress(app, { url: '/api/whatif/saved', headers: authHdr });
    expect(saved.status).toBe(200);
    expect(saved.body.scenarios.some((s) => s.id === sim.body.saved.id)).toBe(true);

    const del = await invokeExpress(app, {
      method: 'DELETE',
      url: `/api/whatif/saved/${sim.body.saved.id}`,
      headers: authHdr
    });
    expect(del.status).toBe(200);

    const saveDay = await invokeExpress(app, {
      method: 'POST',
      url: '/api/logs',
      headers: authHdr,
      body: { ...base, date: latestDate, sleepHrs: 6.5, sitHrs: 9, stress: 6 }
    });
    expect(saveDay.status).toBe(200);
    expect(saveDay.body.snapshot?.log?.sleepHrs).toBe(6.5);

    const profUpdate = await invokeExpress(app, {
      method: 'PUT',
      url: '/api/profile',
      headers: authHdr,
      body: { name: 'Arjun', age: 24, sex: 'Male', heightCm: 178, weightKg: 74, goal: 'GENERAL_HEALTH' }
    });
    expect(profUpdate.status).toBe(200);
    expect(profUpdate.body.user.weightKg).toBe(74);

    const appleSync = await invokeExpress(app, {
      method: 'POST',
      url: '/api/wearables/apple-health/sync',
      headers: authHdr,
      body: {
        date: latestDate,
        steps: 11250,
        workoutMin: 52,
        workoutIntensity: 8,
        restingHr: 58,
        hrv: 67,
        sleepHrs: 7.8,
        sleepQuality: 9
      }
    });
    expect(appleSync.status).toBe(200);
    expect(appleSync.body.source).toBe('apple_health');
    expect(appleSync.body.acceptedMetrics).toContain('restingHr');

    const wearableStatus = await invokeExpress(app, {
      url: '/api/wearables/status',
      headers: authHdr
    });
    expect(wearableStatus.status).toBe(200);
    expect(wearableStatus.body.integrations.find((item) => item.id === 'apple_health').connected).toBe(true);
    expect(wearableStatus.body.integrations.find((item) => item.id === 'apple_health').latestMetrics.steps).toBe(11250);

    const healthConnectSync = await invokeExpress(app, {
      method: 'POST',
      url: '/api/wearables/health_connect/sync',
      headers: authHdr,
      body: {
        date: latestDate,
        steps: 9800,
        restingHr: 61,
        hrv: 72,
        sleepHrs: 8.1,
        sleepQuality: 8
      }
    });
    expect(healthConnectSync.status).toBe(200);
    expect(healthConnectSync.body.source).toBe('health_connect');

    const reset = await invokeExpress(app, {
      method: 'POST',
      url: '/api/demo/reset',
      headers: authHdr
    });
    expect(reset.status).toBe(200);
    expect(reset.body.ok).toBe(true);

    const timelineAfter = await invokeExpress(app, { url: '/api/twin/timeline?days=14', headers: authHdr });
    expect(timelineAfter.status).toBe(200);
    expect(timelineAfter.body.snapshots.length).toBe(14);
  });
});
