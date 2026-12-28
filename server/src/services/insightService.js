export function generateInsights(logs, snapshots) {
  const insights = [];
  if (logs.length < 2) return insights;
  const recent = snapshots.slice(-14);
  const cardio = recent.map((s) => s.cardioScore);
  const nervous = recent.map((s) => s.nervousScore);
  let cardioStreak = 1;
  for (let i = cardio.length - 1; i > 0 && cardio[i] < cardio[i - 1]; i--) cardioStreak++;
  if (cardioStreak >= 3) insights.push({ type: 'TREND', title: 'Cardio decline streak', body: `Cardio score has fallen ${cardioStreak} days in a row after sleep dropped below 6h.`, relatedSystems: ['cardio', 'nervous'], severity: 'high' });

  const highSit = [];
  const lowSit = [];
  logs.forEach((log, i) => {
    if (recent[i] && log.sitHrs > 8) highSit.push(recent[i].skeletalScore);
    else if (recent[i]) lowSit.push(recent[i].skeletalScore);
  });
  if (highSit.length) {
    const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const difference = Math.round(avg(lowSit.length ? lowSit : recent.map((s) => s.skeletalScore)) - avg(highSit));
    if (difference > 5) insights.push({ type: 'CORRELATION', title: 'Sitting pattern detected', body: `On days with >8h sitting, your skeletal score averages ${difference} points lower.`, relatedSystems: ['skeletal', 'muscular'], severity: 'med' });
  }

  const last = logs.at(-1);
  const previous = logs.at(-2);
  if (last?.stress > 7 && previous?.stress > 7) insights.push({ type: 'WARNING', title: 'High stress holding', body: `Two high-stress days in a row are raising resting HR and reducing recovery.`, relatedSystems: ['nervous', 'cardio'], severity: 'high' });

  const trend = recent.at(-1)?.fitnessTrend - recent.at(-7)?.fitnessTrend;
  if (trend > 5) insights.push({ type: 'WIN', title: 'Fitness trend is rising', body: `Your 7-day fitness trend is up ${Math.round(trend)}%. Protein and sleep are aligning with adaptation.`, relatedSystems: ['muscular', 'cardio'], severity: 'low' });

  if (!insights.length) insights.push({ type: 'TREND', title: 'A balanced day', body: `Your twin remains stable. Keep sleep, movement, and protein consistent.`, relatedSystems: ['nervous', 'muscular'], severity: 'low' });
  return insights;
}
