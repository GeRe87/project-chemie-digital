// The response is generated from the water simulator's source groups, independently
// of the measured predictors. It is never passed to the clustering algorithm.
import {samples} from "./water100.js";
import {tableFit} from "./kmeans-model.js";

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
