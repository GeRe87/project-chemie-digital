import { euclidean } from "./hca.js";
import { zSamples } from "./water100.js";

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

// Keep every table used in a Lloyd iteration. The WSS belongs to the new means.
export function fitKMeans(samples, k, seed = 12) {
  if (!Number.isInteger(k) || k < 1 || k > samples.length) throw new RangeError("Choose 1 to n centres.");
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
  // Draw from the shuffled table, then index by original row so the external
  // assay and the silhouettes stay paired with the right sample. Number the
  // centres consistently with the later C1 vs C2 comparison.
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

export const starts = 20;
export function compareCounts(samples, ks) {
  // The multi-start validation is independent of the two teaching examples.
  const waterSeed = 73151182;
  const distances = samples.map(s => samples.map(t => euclidean(s.values, t.values)));
  const random = randomSequence(waterSeed);
  const seeds = Array.from({length: starts}, (_, i) => i ? random() * 4294967296 : waterSeed);
  return ks.map(k => {
    let fit;
    for (const seed of seeds) {
      const current = fitKMeans(samples, k, seed);
      if (!fit || current.final.wss < fit.final.wss) fit = current;
    }
    return {k, fit, silhouette: meanSilhouette(distances, fit.final)};
  });
}
