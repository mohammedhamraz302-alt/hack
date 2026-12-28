import { describe, it, expect } from 'vitest';
import { computeTwin } from '../services/twinEngine.js';

const base = { sleepHrs: 8, sleepQuality: 8, bedtime: '22:45', steps: 9000, sitHrs: 5, workoutMin: 45, workoutIntensity: 7, calories: 2200, proteinG: 125, carbsG: 260, fatG: 70, waterL: 2.5, caffeineMg: 150, alcoholUnits: 0, stress: 3, mood: 8, focusHrs: 5, screenHrs: 5 };
const profile = { weightKg: 72 };

describe('BODYVERSE twin engine', () => {
  it('starts systems high and produces a valid overall score', () => { const r = computeTwin(base, null, profile); expect(r.scores.nervous).toBeGreaterThan(85); expect(r.derived.overallScore).toBeGreaterThan(80); });
  it('applies R1 low sleep to nervous', () => { expect(computeTwin({ ...base, sleepHrs: 5 }, null, profile).scores.nervous).toBeLessThan(70); });
  it('applies R2 good sleep quality', () => { expect(computeTwin(base, null, profile).reasons.nervous.some(r => r.ruleId === 'R2')).toBe(true); });
  it('applies R3 excessive screen time', () => { expect(computeTwin({ ...base, screenHrs: 9 }, null, profile).reasons.nervous.some(r => r.ruleId === 'R3')).toBe(true); });
  it('applies R4 high caffeine', () => { expect(computeTwin({ ...base, caffeineMg: 350 }, null, profile).reasons.nervous.some(r => r.ruleId === 'R4')).toBe(true); });
  it('applies R5 focus plus good sleep', () => { expect(computeTwin({ ...base, focusHrs: 4 }, null, profile).reasons.nervous.some(r => r.ruleId === 'R5')).toBe(true); });
  it('applies R6 high stress to cardio', () => { expect(computeTwin({ ...base, stress: 8 }, null, profile).reasons.cardio.some(r => r.ruleId === 'R6')).toBe(true); });
  it('applies R7 8000 steps', () => { expect(computeTwin(base, null, profile).reasons.cardio.some(r => r.ruleId === 'R7')).toBe(true); });
  it('applies R8 sleep ripple to cardio', () => { expect(computeTwin({ ...base, sleepHrs: 5 }, null, profile).reasons.cardio.some(r => r.ruleId === 'R8')).toBe(true); });
  it('applies R9 alcohol', () => { expect(computeTwin({ ...base, alcoholUnits: 3 }, null, profile).reasons.cardio.some(r => r.ruleId === 'R9')).toBe(true); });
  it('applies R10 low protein after workout', () => { expect(computeTwin({ ...base, proteinG: 20 }, null, profile).reasons.muscular.some(r => r.ruleId === 'R10')).toBe(true); });
  it('applies R11 adapted workout', () => { expect(computeTwin(base, null, profile).reasons.muscular.some(r => r.ruleId === 'R11')).toBe(true); });
  it('applies R12 prolonged sitting', () => { expect(computeTwin({ ...base, sitHrs: 10 }, null, profile).scores.skeletal).toBeLessThan(70); });
  it('applies R13 low steps', () => { expect(computeTwin({ ...base, steps: 1000 }, null, profile).reasons.skeletal.some(r => r.ruleId === 'R13')).toBe(true); });
  it('applies R14 cardio and breathing rules', () => { const r = computeTwin(base, null, profile); expect(r.reasons.respiratory.length).toBeGreaterThan(0); });
  it('clamps extreme values', () => { const r = computeTwin({ ...base, sleepHrs: 0, sitHrs: 24, stress: 10, screenHrs: 24, caffeineMg: 1000, alcoholUnits: 30 }, null, profile); Object.values(r.scores).forEach(s => expect(s).toBeGreaterThanOrEqual(0) && expect(s).toBeLessThanOrEqual(100)); });
  it('fires previous nervous ripple', () => { const r = computeTwin(base, { nervousScore: 40 }, profile); expect(r.reasons.cardio.some(x => x.ruleId === 'RIPPLE_PREV')).toBe(true); expect(r.reasons.muscular.some(x => x.ruleId === 'RIPPLE_PREV')).toBe(true); });
  it('fires sleep-stress cardio chain', () => { const r = computeTwin({ ...base, sleepHrs: 4.5, stress: 8 }, null, profile); expect(r.chains).toContain('sleep>nervous>cardio'); });
  it('fires sedentary skeletal-muscular chain', () => { const r = computeTwin({ ...base, sitHrs: 10, workoutMin: 0 }, null, profile); expect(r.chains).toContain('sedentary>skeletal>muscular'); });
  it('produces hero story crash day in red', () => { const r = computeTwin({ ...base, sleepHrs: 4.5, sitHrs: 10, stress: 8, workoutMin: 0, proteinG: 70, screenHrs: 9 }, null, profile); expect(r.scores.nervous).toBeLessThan(50); expect(r.scores.cardio).toBeLessThan(50); expect(r.scores.skeletal).toBeLessThan(50); });
  it('generates simulated HR and HRV', () => { const r = computeTwin(base, null, profile); expect(r.derived.restingHr).toBeGreaterThan(35); expect(r.derived.hrv).toBeGreaterThan(10); });
});
