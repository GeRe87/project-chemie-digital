// The response is generated from the water simulator's source groups, independently
// of the measured predictors. It is never passed to the clustering algorithm.
import {samples, zSamples, wss} from "./water100.js";
import {tableFit, compareCounts} from "./kmeans-model.js";

function simulateAssay() {
  let seed = 12026;
  const uniform = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed + .5) / 4294967296;
  };
  const means = [100, 109, 88, 122, 95];
  return samples.map(({group}) => {
    const normal = Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
    return means[group - 1] + 9 * normal;
  });
}

// Independent observations, one fitted mean per fixed group, no intercept.
function fitMeans(y, assignment) {
  const members = Array.from({length: Math.max(...assignment) + 1}, () => []);
  assignment.forEach((g, i) => members[g].push(i));
  const means = members.map(rows => rows.reduce((sum, i) => sum + y[i], 0) / rows.length);
  const sse = y.reduce((sum, value, i) => sum + (value - means[assignment[i]]) ** 2, 0);
  return {assignment, members, means, sse, df: y.length - means.length};
}

// F(1, df) = t(df)². With t = sqrt(df) cot(theta), the density on the
// positive half is proportional to sin(theta)^(df-1). Integrate the upper
// tail directly so very small p-values survive rounding.
export function oneDfTail(f, df) {
  if (!(f >= 0) || !Number.isInteger(df) || df < 1) throw new RangeError("Invalid F statistic or residual df.");
  function area(upper) {
    const n = 8192; // Composite Simpson rule for the 90–99 residual df in this example.
    const h = upper / n;
    const density = theta => Math.sin(theta) ** (df - 1);
    let sum = density(0) + density(upper);
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * density(i * h);
    return sum * h / 3;
  }
  return area(Math.atan2(Math.sqrt(df), Math.sqrt(f))) / area(Math.PI / 2);
}

// One planned contrast. Pool C1 and C2, leaving all other assignments intact.
// This reduced model is deliberately NOT a new four-centre k-means fit.
export function assayComparison() {
  const labels = tableFit.final.assignment;
  const y = simulateAssay();
  const reduced = fitMeans(y, labels.map(g => Math.max(0, g - 1)));
  const full = fitMeans(y, labels);
  const gain = reduced.sse - full.sse;
  const cost = reduced.df - full.df;
  const mse = full.sse / full.df;
  const f = (gain / cost) / mse;
  // 95th percentile of F(1,95) for this fixed 100-row teaching example.
  const critical = 3.941221546919586;
  return {y, reduced, full, gain, cost, mse, f, critical};
}

// Only X determines the partitions. The first four splits refine the two
// water families, keeping the planned C1 vs C2 contrast for the fifth mean.
function waterPartitions() {
  const {assignment} = tableFit.final;
  const ids = assignment.map((_, i) => i);
  const clusters = tableFit.final.counts.map((_, j) =>
    ids.filter(i => assignment[i] === j));
  const plan = [
    [[0,1,2,3,4]],
    [[0,1], [2,3,4]],
    [[0,1], [2], [3,4]],
    [[0,1], [2], [3], [4]],
    [[0], [1], [2], [3], [4]],
  ].map(cut => cut.map(indices => ({
    label: "C" + (indices[0]+1) + (indices.length > 1 ? "–" + (indices.at(-1)+1) : ""),
    ids: indices.flatMap(j => clusters[j]),
  })));
  // Split each original cluster once, starting with the largest profile WSS.
  const order = clusters.map((rows, j) => ({j, spread:wss([{members:rows.map(i => zSamples[i])}])}))
    .sort((a,b) => b.spread - a.spread);
  for (const {j} of order) {
    const parent = plan[4][j];
    const [model] = compareCounts(parent.ids.map(i => zSamples[i]), [2]);
    const children = ["a","b"].map((suffix, index) => ({
      label:parent.label + suffix,
      ids:parent.ids.filter((_, n) => model.fit.final.assignment[n] === index),
    }));
    plan.push(plan.at(-1).flatMap(node => node === parent ? children : [node]));
  }
  return plan;
}

// Each binary split adds one orthogonal contrast. Estimate the common error
// in the finest model so unresolved mean differences do not inflate earlier
// denominators. These are planned response contrasts, not tests of K-means WSS.
export function splitComparisons() {
  const plan = waterPartitions();
  const y = simulateAssay();
  const levels = plan.map((nodes, level) => {
    const labels = Array(y.length);
    nodes.forEach(({ids}, j) => ids.forEach(i => labels[i] = j));
    const fit = fitMeans(y, labels);
    const parent = plan[level-1]?.find(old => !nodes.some(node => node.label === old.label));
    return {...fit, nodes, parent, k:level+1};
  });
  const {sse, df} = levels.at(-1);
  const mse = sse / df;
  const alpha = .05 / (levels.length-1);
  levels.slice(1).forEach((level, i) => {
    level.gain = levels[i].sse - level.sse;
    level.f = level.gain / mse;
    level.p = oneDfTail(level.f, df);
    level.reject = level.p < alpha;
  });
  return {levels, df, mse, alpha};
}
