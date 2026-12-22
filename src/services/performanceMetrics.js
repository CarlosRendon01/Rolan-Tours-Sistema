const history = [];
const totals = { network:0, shared:0, complete:0, error:0 };
export function recordRequestMetric(metric) {
  if (Object.hasOwn(totals, metric.type)) totals[metric.type]++;
  history.push({ ...metric, time:Date.now() });
  if (history.length > 200) history.shift();
}
export function getRequestMetrics() { return { ...totals, recent:history.map((entry) => ({ ...entry })) }; }

const renderHistory = [];
export function recordRenderMetric(id, phase, actualDuration, baseDuration) {
  renderHistory.push({ id, phase, durationMs:actualDuration, baseDurationMs:baseDuration, time:Date.now() });
  if (renderHistory.length > 200) renderHistory.shift();
}
export function getRenderMetrics() {
  const totals = new Map();
  for (const entry of renderHistory) {
    const aggregate = totals.get(entry.id) || { id:entry.id, commits:0, durationMs:0 };
    aggregate.commits++;
    aggregate.durationMs += entry.durationMs;
    totals.set(entry.id, aggregate);
  }
  return { recent:renderHistory.map((entry) => ({ ...entry })), byModule:[...totals.values()] };
}
