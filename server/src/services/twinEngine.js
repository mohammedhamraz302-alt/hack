const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));

export function computeTwin(log, previousSnapshot = null, userProfile = {}) {
  const scores = { nervous: 85, cardio: 85, muscular: 85, skeletal: 85, respiratory: 85, digestive: 85 };
  const reasons = { nervous: [], cardio: [], muscular: [], skeletal: [], respiratory: [], digestive: [] };
  const chains = [];

  const add = (system, ruleId, text, delta, severity) => {
    scores[system] += delta;
    reasons[system].push({ ruleId, text, impact: delta, severity });
  };
  const weightKg = Number(userProfile.weightKg || 70);
  const proteinPerKg = Number(log.proteinG || 0) / weightKg;

  if (log.sleepHrs < 6) add('nervous', 'R1', `Only ${log.sleepHrs}h of sleep reduced nervous resilience`, -25, 'high');
  if (log.sleepHrs >= 7 && log.sleepHrs <= 9 && log.sleepQuality >= 7) add('nervous', 'R2', `${log.sleepHrs}h sleep at quality ${log.sleepQuality}/10 supported nervous recovery`, 5, 'low');
  if (log.screenHrs > 8) add('nervous', 'R3', `${log.screenHrs}h screen time overstimulated the nervous system`, -10, 'med');
  if (log.caffeineMg > 300) add('nervous', 'R4', `${log.caffeineMg}mg caffeine raised nervous activation`, -8, 'med');
  if (log.focusHrs >= 4 && log.sleepHrs >= 7) add('nervous', 'R5', `${log.focusHrs}h focused work benefited from ${log.sleepHrs}h of sleep`, 5, 'low');

  if (log.stress > 7) add('cardio', 'R6', `Stress at ${log.stress}/10 increased cardiovascular strain`, -20, 'high');
  if (log.steps >= 8000) add('cardio', 'R7', `${log.steps} steps delivered cardiovascular conditioning`, 8, 'low');
  if (log.sleepHrs < 6) add('cardio', 'R8', `${log.sleepHrs}h sleep rippled into lower cardiac recovery`, -10, 'high');
  if (log.alcoholUnits > 2) add('cardio', 'R9', `${log.alcoholUnits} alcohol units disturbed cardiac recovery`, -12, 'med');

  if (log.workoutMin > 30 && proteinPerKg < 1.2) add('muscular', 'R10', `${log.workoutMin}min workout with ${log.proteinG}g protein (${proteinPerKg.toFixed(1)}g/kg) limited muscle repair`, -15, 'high');
  if (log.workoutMin > 0 && proteinPerKg >= 1.2 && log.sleepHrs >= 7) add('muscular', 'R11', `${log.workoutMin}min training plus ${log.proteinG}g protein and ${log.sleepHrs}h sleep opened an adaptation window`, 10, 'low');

  if (log.sitHrs > 8) add('skeletal', 'R12', `${log.sitHrs}h sitting increased spine, hip, and posture stress`, -40, 'high');
  if (log.steps < 3000) add('skeletal', 'R13', `Only ${log.steps} steps gave the skeletal system little loading`, -10, 'med');

  const cardioLoad = log.workoutIntensity >= 6 && log.workoutMin >= 20;
  if (cardioLoad && log.sleepHrs >= 7) add('respiratory', 'R14', `${log.workoutMin}min at intensity ${log.workoutIntensity}/10 strengthened breathing after ${log.sleepHrs}h sleep`, 12, 'low');
  if (log.stress > 7) add('respiratory', 'R14', `Stress at ${log.stress}/10 drove shallow breathing`, -12, 'med');

  if (log.bedtime && (parseInt(log.bedtime.slice(0, 2), 10) >= 1 || log.bedtime.startsWith('00:')) && log.bedtime >= '00:30') {
    add('digestive', 'R15', `A bedtime of ${log.bedtime} reduced digestive recovery`, -8, 'med');
  }
  if (log.calories && (log.calories < 1400 || log.calories > 3200)) add('digestive', 'R15', `${log.calories} calories moved digestion away from the healthy range`, -10, 'med');
  if (log.waterL >= 2) add('digestive', 'R15', `${log.waterL}L water supported digestion`, 5, 'low');

  if (previousSnapshot && previousSnapshot.nervousScore < 50) {
    add('cardio', 'RIPPLE_PREV', `Yesterday's nervous score of ${previousSnapshot.nervousScore} carried stress into today`, -5, 'med');
    add('muscular', 'RIPPLE_PREV', `Yesterday's nervous score of ${previousSnapshot.nervousScore} reduced recovery capacity`, -5, 'med');
  }
  if (log.sleepHrs < 6 && log.stress > 7) {
    scores.nervous -= 5;
    reasons.nervous.push({ ruleId: 'RIPPLE_SLEEP_STRESS', text: `${log.sleepHrs}h sleep plus stress ${log.stress}/10 overloaded the nervous system`, impact: -5, severity: 'high' });
    scores.cardio -= 18;
    reasons.cardio.push({ ruleId: 'RIPPLE_SLEEP_STRESS', text: `${log.sleepHrs}h sleep plus stress ${log.stress}/10 created the sleep>nervous>cardio chain`, impact: -18, severity: 'high' });
    chains.push('sleep>nervous>cardio');
  }
  if (log.sitHrs > 8 && log.workoutMin === 0) {
    scores.muscular -= 5;
    reasons.muscular.push({ ruleId: 'RIPPLE_SEDENTARY', text: `${log.sitHrs}h sitting without training weakened muscular loading`, impact: -5, severity: 'med' });
    chains.push('sedentary>skeletal>muscular');
  }

  Object.keys(scores).forEach((key) => { scores[key] = clamp(scores[key]); });
  const hrv = log.hrv ?? clamp(88 - log.stress * 3 - Math.max(0, 7 - log.sleepHrs) * 3);
  const restingHr = log.restingHr ?? clamp(58 + log.stress * 2 + Math.max(0, 6 - log.sleepHrs) * 2);
  const recoveryPct = clamp(Math.round(log.sleepHrs / 8 * 55 + hrv / 100 * 35 - log.stress * 1.5 + 12));
  const energyLevel = clamp(Math.round(scores.nervous * 0.35 + scores.cardio * 0.25 + scores.respiratory * 0.2 + recoveryPct * 0.2));
  const postureRisk = clamp(Math.round(Math.max(0, log.sitHrs - 4) * 6 + (scores.skeletal < 50 ? 35 : 0)));
  const fitnessTrend = clamp(scores.muscular * 0.5 + scores.cardio * 0.5 - 85 + 50);
  const overallScore = clamp(scores.nervous * 0.22 + scores.cardio * 0.20 + scores.muscular * 0.15 + scores.skeletal * 0.15 + scores.respiratory * 0.13 + scores.digestive * 0.15);

  return { scores, derived: { overallScore, energyLevel, recoveryPct, postureRisk, fitnessTrend, restingHr, hrv }, reasons, chains };
}
