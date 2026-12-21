import { euclidean } from "./hca.js";
import { zSamples, wss } from "./water100.js";

function randomSequence(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function drawRows(n, k, seed) {
  const random = randomSequence(seed);
  const pool = Array.from({length: n}, (_, i) => i);
  return Array.from({length: k}, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

// Only needed for degenerate inputs. A tied point keeps its previous group,
// so even duplicate profiles stay assigned after an empty group is repaired.
function fillEmptyGroups(assignment, counts, distances) {
  counts.forEach((size, empty) => {
    if (size) return;
    let donor = -1, max = -1;
    assignment.forEach((group, i) => {
      if (counts[group] > 1 && distances[i][group] > max) {
        max = distances[i][group];
        donor = i;
      }
    });
    counts[assignment[donor]]--;
    counts[empty]++;
    assignment[donor] = empty;
  });
}

function checkCount(n, k) {
  if (!Number.isInteger(k) || k < 1 || k > n) throw new RangeError("Choose 1 to n centres.");
}

// Keep every table used in a Lloyd iteration. The WSS belongs to the new means.
export function fitKMeans(samples, k, seed = 12) {
  checkCount(samples.length, k);
  return fitFromRows(samples, drawRows(samples.length, k, seed));
}

function fitFromRows(samples, seeds) {
  const k = seeds.length;
  const rounds = [];
  let centres = seeds.map(i => [...samples[i].values]);
  let previous = [];
  for (let iteration = 0; iteration < 500; iteration++) {
    const distances = samples.map(s => centres.map(c => euclidean(s.values, c)));
    const assignment = distances.map((row, i) => {
      const min = Math.min(...row);
      return row[previous[i]] === min ? previous[i] : row.indexOf(min);
    });
    const counts = Array(k).fill(0);
    assignment.forEach(g => counts[g]++);
    fillEmptyGroups(assignment, counts, distances);
    const changed = assignment.filter((g, i) => g !== previous[i]).length;
    const next = centres.map(c => c.map(() => 0));
    samples.forEach((s, i) => s.values.forEach((x, j) => next[assignment[i]][j] += x));
    next.forEach((c, g) => c.forEach((x, j) => c[j] = x / counts[g]));
    const wss = samples.reduce((sum, s, i) => sum + euclidean(s.values, next[assignment[i]]) ** 2, 0);
    const round = {centres, distances, assignment, counts, next, changed, wss};
    rounds.push(round);
    if (!changed) return {seeds, rounds, final: round};
    centres = next;
    previous = assignment;
  }
  throw new Error("K-means did not converge within 500 rounds.");
}

// Use the very same Lloyd iterations as the water-profile demo. A single
// measurement makes every contribution to the within-cluster error visible.
export function nitrateExample() {
  const samples = [1, 3, 5, 7, 9].map((x, i) => ({label: "ABCDE"[i], values:[x]}));
  const [one, first, second] = [[2], [1,4], [0,3]].map(seeds => {
    const {final} = fitFromRows(samples, seeds);
    const centres = final.assignment.map(g => final.next[g][0]);
    const squares = centres.map((c,i) => (samples[i].values[0] - c) ** 2);
    return {...final, centres, seeds, squares};
  });
  const pairs = [];
  for (let i=0; i<samples.length; i++) {
    for (let j=i+1; j<samples.length; j++) {
      const a = first.assignment[i] === first.assignment[j];
      const b = second.assignment[i] === second.assignment[j];
      pairs.push({i, j, name:samples[i].label + samples[j].label, a, b, agree:a === b});
    }
  }
  // With sizes 2 and 3, choosing the two members determines the entire split.
  const shuffles = pairs.map(({i,j,name}) => {
    const small = t => t === i || t === j;
    const rest = samples.filter((_,t) => !small(t)).map(s => s.label).join("");
    const agreement = pairs.map(p => p.a === (small(p.i) === small(p.j)));
    return {name, rest, agreement, matches:agreement.filter(Boolean).length};
  });
  const chance = shuffles.reduce((s,p) => s + p.matches, 0) / shuffles.length;
  const observed = pairs.filter(p => p.agree).length;
  return {samples, one, first, second, pairs, shuffles, observed, chance,
    ari: adjustedRand(first.assignment, second.assignment)};
}

function simulateScatter() {
  const random = randomSequence(12345);
  const locations = [[2.3, 2.5], [5, 7.5], [7.7, 2.5]];
  const samples = [];
  for (let i = 0; i < 54; i++) {
    // Separate the markers enough for a projected scatter plot.
    let values;
    do {
      values = locations[i % 3].map(x => x + 2.2 * (random() + random() - 1));
    } while (samples.some(s => euclidean(s.values, values) < 0.4));
    samples.push({label: String(i + 1).padStart(2, "0"), values});
  }
  return samples;
}

// Shuffle complete rows, preserving the IDs and measurements. Replay and back
// navigation must see the same draws. Only the starting centres affect the fit.
const points = simulateScatter();
export const scatterSamples = drawRows(points.length, points.length, 2705).map(i => points[i]);
export const waterOrder = drawRows(zSamples.length, zSamples.length, 1703);

export function fitWaterDemo(samples) {
  if (samples.length !== waterOrder.length) throw new RangeError("The water demo needs the full sample set.");
  // Draw from the shuffled table, then keep the demo's display numbering.
  const drawn = drawRows(samples.length, 5, 6048).map(position => waterOrder[position]);
  return fitFromRows(samples, [2,3,1,4,0].map(j => drawn[j]));
}
export const tableFit = fitWaterDemo(zSamples);

export function scatterFit(k) {
  return fitKMeans(scatterSamples, k, 390389);
}

function meanSilhouette(distances, {assignment, counts}) {
  if (counts.length === 1 || counts.length === distances.length) return null;
  let sum = 0;
  distances.forEach((row, i) => {
    const own = assignment[i];
    if (counts[own] === 1) return; // A singleton contributes zero.
    const totals = counts.map(() => 0);
    row.forEach((d, j) => totals[assignment[j]] += d);
    const a = totals[own] / (counts[own] - 1);
    const b = Math.min(...totals.map((total, g) => g === own ? Infinity : total / counts[g]));
    if (a || b) sum += (b - a) / Math.max(a, b);
  });
  return sum / distances.length;
}

// Count unordered sample pairs in the same group in each fit and in both.
// The group numbers may differ even when the memberships are identical.
export function adjustedRand(a, b) {
  if (a.length !== b.length) throw new RangeError("Both fits must contain the same samples.");
  if (a.length < 2) return 1;
  const rows = new Map(), cols = new Map(), cells = new Map();
  function add(counts, key) {
    const previous = counts.get(key) ?? 0;
    counts.set(key, previous + 1);
    return previous; // Each earlier member forms one new pair with this sample.
  }
  let left = 0, right = 0, both = 0;
  for (let i = 0; i < a.length; i++) {
    left += add(rows, a[i]);
    right += add(cols, b[i]);
    if (!cells.has(a[i])) cells.set(a[i], new Map());
    both += add(cells.get(a[i]), b[i]);
  }
  const pairs = a.length * (a.length - 1) / 2;
  const expected = left * right / pairs;
  const maximum = (left + right) / 2;
  return maximum === expected ? 1 : (both - expected) / (maximum - expected);
}

function agreement(runs, best) {
  let sum = 0, hits = 1;
  for (let i = 0; i < runs.length; i++) {
    const a = runs[i].assignment;
    for (let j = 0; j < i; j++) {
      const b = runs[j].assignment;
      const score = adjustedRand(a, b);
      sum += score;
      if (score === 1 && (a === best || b === best)) hits++;
    }
  }
  return {hits, ari: sum / (runs.length * (runs.length - 1) / 2)};
}

export const starts = 50;
export function compareCounts(samples, ks) {
  if (!ks.length) return [];
  const n = samples.length;
  for (const k of ks) checkCount(n, k);
  const total = wss([{members: samples}]);
  const distances = samples.map(s => samples.map(t => euclidean(s.values, t.values)));
  // Reuse a start across k, reserving a separate block of draws for every restart.
  const stride = Math.max(10, ...ks);
  let seed = 73151182;
  const random = randomSequence(seed);
  const seeds = Array.from({length: starts}, () => {
    const initial = seed;
    for (let i = 0; i < stride; i++) seed = random() * 4294967296;
    return initial;
  });
  return ks.map(k => {
    let fit;
    const runs = [];
    for (const seed of seeds) {
      const current = fitFromRows(samples, drawRows(n, k, seed));
      runs.push({wss: current.final.wss, assignment: current.final.assignment, seeds: current.seeds});
      if (!fit || current.final.wss < fit.final.wss) fit = current;
    }
    const {hits, ari} = k === 1 ? {hits: runs.length, ari: null} : agreement(runs, fit.final.assignment);
    const within = fit.final.wss;
    const ch = k > 1 && k < n && within > 0 ? ((total - within) / (k - 1)) / (within / (n - k)) : null;
    return {k, fit, silhouette: meanSilhouette(distances, fit.final), runs, hits, ari, ch};
  });
}
