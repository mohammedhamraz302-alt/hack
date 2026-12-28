import { SYSTEM_ORDER, SYSTEM_META } from '../components/BodyTwin/twinMeta.js';

export const DEFAULT_LOG = {
  sleepHrs: 7.5,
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

/**
 * Extracts normalized system scores (0-100%) and derived telemetry
 * consistently from either a saved TwinSnapshot or a What-If preview result.
 */
export function extractTwinState(snapshot, previewAfter = null) {
  if (previewAfter?.scores) {
    return {
      scores: {
        nervous: previewAfter.scores.nervous ?? 0,
        cardio: previewAfter.scores.cardio ?? 0,
        muscular: previewAfter.scores.muscular ?? 0,
        skeletal: previewAfter.scores.skeletal ?? 0,
        respiratory: previewAfter.scores.respiratory ?? 0,
        digestive: previewAfter.scores.digestive ?? 0
      },
      overallScore: previewAfter.derived?.overallScore ?? 0,
      recoveryPct: previewAfter.derived?.recoveryPct ?? 0,
      energyLevel: previewAfter.derived?.energyLevel ?? 0,
      postureRisk: previewAfter.derived?.postureRisk ?? 0,
      fitnessTrend: Math.round(previewAfter.derived?.fitnessTrend ?? 50),
      restingHr: previewAfter.derived?.restingHr ?? 68,
      hrv: previewAfter.derived?.hrv ?? 72,
      reasons: previewAfter.reasons || {},
      chains: previewAfter.chains || []
    };
  }

  if (!snapshot) {
    return {
      scores: { nervous: 85, cardio: 85, muscular: 85, skeletal: 85, respiratory: 85, digestive: 85 },
      overallScore: 85,
      recoveryPct: 84,
      energyLevel: 84,
      postureRisk: 12,
      fitnessTrend: 50,
      restingHr: 64,
      hrv: 78,
      reasons: {},
      chains: []
    };
  }

  return {
    scores: {
      nervous: snapshot.nervousScore ?? 85,
      cardio: snapshot.cardioScore ?? 85,
      muscular: snapshot.muscularScore ?? 85,
      skeletal: snapshot.skeletalScore ?? 85,
      respiratory: snapshot.respiratoryScore ?? 85,
      digestive: snapshot.digestiveScore ?? 85
    },
    overallScore: snapshot.overallScore ?? 85,
    recoveryPct: snapshot.recoveryPct ?? 84,
    energyLevel: snapshot.energyLevel ?? 84,
    postureRisk: snapshot.postureRisk ?? 15,
    fitnessTrend: Math.round(snapshot.fitnessTrend ?? 50),
    restingHr: snapshot.log?.restingHr ?? snapshot.restingHr ?? 68,
    hrv: snapshot.log?.hrv ?? snapshot.hrv ?? 72,
    reasons: snapshot.reasonsJson || {},
    chains: Array.isArray(snapshot.chainsJson) ? snapshot.chainsJson : []
  };
}

export function extractLogValues(snapshot) {
  const log = snapshot?.log;
  if (!log) return { ...DEFAULT_LOG };
  return {
    sleepHrs: log.sleepHrs ?? DEFAULT_LOG.sleepHrs,
    sleepQuality: log.sleepQuality ?? DEFAULT_LOG.sleepQuality,
    bedtime: log.bedtime ?? DEFAULT_LOG.bedtime,
    steps: log.steps ?? DEFAULT_LOG.steps,
    sitHrs: log.sitHrs ?? DEFAULT_LOG.sitHrs,
    workoutMin: log.workoutMin ?? DEFAULT_LOG.workoutMin,
    workoutIntensity: log.workoutIntensity ?? DEFAULT_LOG.workoutIntensity,
    calories: log.calories ?? DEFAULT_LOG.calories,
    proteinG: log.proteinG ?? DEFAULT_LOG.proteinG,
    carbsG: log.carbsG ?? DEFAULT_LOG.carbsG,
    fatG: log.fatG ?? DEFAULT_LOG.fatG,
    waterL: log.waterL ?? DEFAULT_LOG.waterL,
    caffeineMg: log.caffeineMg ?? DEFAULT_LOG.caffeineMg,
    alcoholUnits: log.alcoholUnits ?? DEFAULT_LOG.alcoholUnits,
    stress: log.stress ?? DEFAULT_LOG.stress,
    mood: log.mood ?? DEFAULT_LOG.mood,
    focusHrs: log.focusHrs ?? DEFAULT_LOG.focusHrs,
    screenHrs: log.screenHrs ?? DEFAULT_LOG.screenHrs
  };
}

export function computeWeightedBreakdown(scores) {
  return SYSTEM_ORDER.map((id) => {
    const score = Math.round(scores[id] ?? 0);
    const weight = SYSTEM_META[id].weight;
    const contribution = Number(((score * weight) / 100).toFixed(1));
    return { id, name: SYSTEM_META[id].short, score, weight, contribution };
  });
}

export function formatShortDate(dateValue) {
  if (!dateValue) return 'Today';
  return new Date(dateValue).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function computeBmi(heightCm, weightKg) {
  if (!heightCm || !weightKg) return null;
  const hM = Number(heightCm) / 100;
  return (Number(weightKg) / (hM * hM)).toFixed(1);
}
