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

// Each column of starts corresponds to a new run of the entire search
// with just one initialization per k. Show the cost of skipping restarts.
export function singleStartWinners(models, n) {
  const total = models.find(m => m.k === 1).fit.final.wss;
  return models[0].runs.map((_, i) => peak(models.filter(m => m.k > 1).map(({k, runs}) => {
    const within = runs[i].wss;
    return {k, ch: ((total - within) / (k - 1)) / (within / (n-k))};
  }), "ch").k);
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
