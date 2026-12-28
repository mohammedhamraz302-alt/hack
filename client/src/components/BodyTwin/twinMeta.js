export const SYSTEM_META = {
  nervous: {
    id: 'nervous',
    name: 'Nervous System',
    short: 'Nervous',
    weight: 22,
    description: 'Brain, spinal cord, autonomic tone & cognitive resilience',
    drivers: ['Sleep duration & quality', 'Screen exposure', 'Caffeine', 'Focus load']
  },
  cardio: {
    id: 'cardio',
    name: 'Cardiovascular',
    short: 'Cardio',
    weight: 20,
    description: 'Heart rate variability, vascular recovery & cardiac strain',
    drivers: ['Stress load', 'Daily steps', 'Sleep recovery', 'Alcohol intake']
  },
  muscular: {
    id: 'muscular',
    name: 'Muscular System',
    short: 'Muscular',
    weight: 15,
    description: 'Skeletal muscle repair, protein synthesis & training adaptation',
    drivers: ['Workout load', 'Protein per kg', 'Sleep recovery', 'Sedentary hours']
  },
  skeletal: {
    id: 'skeletal',
    name: 'Skeletal & Posture',
    short: 'Skeletal',
    weight: 15,
    description: 'Spinal alignment, joint loading & bone mineral stimulus',
    drivers: ['Sitting hours', 'Daily steps', 'Movement breaks']
  },
  respiratory: {
    id: 'respiratory',
    name: 'Respiratory',
    short: 'Respiratory',
    weight: 13,
    description: 'Pulmonary capacity, breathing depth & aerobic efficiency',
    drivers: ['Cardio intensity', 'Sleep recovery', 'Stress response']
  },
  digestive: {
    id: 'digestive',
    name: 'Digestive & Renal',
    short: 'Digestive',
    weight: 15,
    description: 'Metabolic rhythm, hydration balance & nutrient absorption',
    drivers: ['Bedtime timing', 'Caloric balance', 'Water intake']
  }
};

export const SYSTEM_ORDER = ['nervous', 'cardio', 'muscular', 'skeletal', 'respiratory', 'digestive'];

export const names = Object.fromEntries(
  SYSTEM_ORDER.map((id) => [id, SYSTEM_META[id].name])
);

export function colorFor(score) {
  const s = Number(score ?? 0);
  if (s >= 80) return '#3CE6B5';
  if (s >= 50) return '#E0A948';
  return '#F04454';
}

export function statusFor(score) {
  const s = Number(score ?? 0);
  if (s >= 80) return { label: 'Optimal', tier: 'optimal', color: '#3CE6B5' };
  if (s >= 50) return { label: 'Watch', tier: 'watch', color: '#E0A948' };
  return { label: 'Critical', tier: 'critical', color: '#F04454' };
}

export function namesForSystem(id) {
  return SYSTEM_META[id]?.name || id;
}
