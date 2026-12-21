// The model search uses only measured profiles. No simulated group or response labels.
export function peak(models, key) {
  return models.filter(m => Number.isFinite(m[key])).reduce((a, b) =>
    b[key] > a[key] || (b[key] === a[key] && b.k < a.k) ? b : a);
}

// Apply the same fixed global maximum to every simulated null data set.
// Counts include ties. The observed data contribute one rank, even above all simulations.
export function assessSearch(models, maxima, alpha = .05) {
  const best = peak(models, "ch");
  const above = maxima.filter(value => value >= best.ch).length;
  const p = (1 + above) / (1 + maxima.length);
  return {best, above, p, alpha, selected: p <= alpha ? best.k : 1};
}

// Compare the same start index across k. Keep the unrounded score alongside
// the winning k so the tiles and the conditional medians use the same runs.
export function singleStartWinners(models, n) {
  const total = models.find(m => m.k === 1).fit.final.wss;
  const candidates = models.filter(m => m.k > 1);
  return models[0].runs.map((_, i) => peak(candidates.map(({k, runs}) => {
    const within = runs[i].wss;
    return {k, ch: ((total - within) / (k - 1)) / (within / (n-k))};
  }), "ch"));
}

export function summariseWins(winners) {
  const byK = new Map();
  for (const {k, ch} of winners) {
    if (!byK.has(k)) byK.set(k, []);
    byK.get(k).push(ch);
  }
  return [...byK].sort(([a],[b]) => a-b).map(([k, scores]) => {
    scores.sort((a,b) => a-b);
    const count = scores.length;
    const mid = Math.floor(count / 2);
    const median = count % 2 ? scores[mid] : (scores[mid-1] + scores[mid]) / 2;
    return {k, count, share:count / winners.length, median};
  });
}

export function pairedMembership(first, second) {
  const parts = Array.from({length: Math.max(...first)+1}, () => Array(Math.max(...second)+1).fill(0));
  let changed = 0;
  first.forEach((g,i) => {
    parts[g][second[i]]++;
    for (let j = 0; j < i; j++) {
      if ((g === first[j]) !== (second[i] === second[j])) changed++;
    }
  });
  return {parts, changed};
}
