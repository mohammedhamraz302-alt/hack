export function compareTwin(before, after, baseLog, overrides) {
  const deltas = {};
  Object.keys(after.scores).forEach((key) => { deltas[key] = after.scores[key] - before.scores[key]; });
  deltas.overallScore = after.derived.overallScore - before.derived.overallScore;
  deltas.recoveryPct = after.derived.recoveryPct - before.derived.recoveryPct;
  deltas.energyLevel = after.derived.energyLevel - before.derived.energyLevel;
  deltas.postureRisk = after.derived.postureRisk - before.derived.postureRisk;
  deltas.fitnessTrend = Math.round(after.derived.fitnessTrend - before.derived.fitnessTrend);
  deltas.restingHr = after.derived.restingHr - before.derived.restingHr;
  deltas.hrv = after.derived.hrv - before.derived.hrv;
  const sleepDelta = Number(overrides.sleepHrs ?? baseLog.sleepHrs) - Number(baseLog.sleepHrs);
  const sitDelta = Number(overrides.sitHrs ?? baseLog.sitHrs) - Number(baseLog.sitHrs);
  const stressDelta = Number(overrides.stress ?? baseLog.stress) - Number(baseLog.stress);
  const parts = [];
  if (sleepDelta) parts.push(`Changing sleep by ${sleepDelta > 0 ? '+' : ''}${sleepDelta}h shifts recovery by ${deltas.recoveryPct > 0 ? '+' : ''}${deltas.recoveryPct}%`);
  if (sitDelta) parts.push(`changing sitting by ${sitDelta > 0 ? '+' : ''}${sitDelta}h moves posture risk ${deltas.postureRisk >= 0 ? `+${deltas.postureRisk}` : deltas.postureRisk}%`);
  if (stressDelta) parts.push(`adjusting stress by ${stressDelta > 0 ? '+' : ''}${stressDelta} shifts cardio by ${deltas.cardio > 0 ? '+' : ''}${deltas.cardio}%`);
  if (!parts.length) parts.push('Adjust lifestyle sliders to simulate real-time physiological shifts');
  return { before, after, deltas, narrative: parts.join(', ') + '.' };
}
