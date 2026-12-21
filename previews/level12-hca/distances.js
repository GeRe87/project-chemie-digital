import { euclidean, minkowski } from "./hca.js";

function checkVectors(rows, size) {
  if (!size || rows.some(row => row.length !== size || !row.every(Number.isFinite))) {
    throw new RangeError("Expected finite vectors of the same nonzero length.");
  }
}

export function dot(x, y) {
  checkVectors([x, y], x.length);
  return x.reduce((sum, value, i) => sum + value * y[i], 0);
}

export function center(x) {
  checkVectors([x], x.length);
  // Shift first so a constant channel or profile centres to exactly zero.
  const offsets = x.map(value => value - x[0]);
  const mean = offsets.reduce((sum, value) => sum + value, 0) / x.length;
  return offsets.map(value => value - mean);
}

export function cosineDistance(x, y) {
  const product = dot(x, y);
  const norm = Math.hypot(...x) * Math.hypot(...y);
  if (!norm) throw new RangeError("Cosine requires two nonzero vectors.");
  return Math.max(0, Math.min(2, 1 - product / norm));
}

export function pearsonDistance(x, y) {
  return cosineDistance(center(x), center(y));
}

export function covariance(rows) {
  if (rows.length < 2) throw new RangeError("Sample covariance requires at least two rows.");
  checkVectors(rows, rows[0].length);
  const columns = rows[0].map((_, i) => center(rows.map(row => row[i])));
  return columns.map(x => columns.map(y => dot(x, y) / (rows.length - 1)));
}

export function mahalanobis(x, y, S) {
  const n = x.length;
  checkVectors([x, y, ...S], n);
  if (S.length !== n) throw new RangeError("Covariance must have one row per variable.");

  // Cholesky S = L Lᵀ. Solve L z = x − y and take ||z|| without forming S⁻¹.
  const L = [];
  const z = [];
  for (let i = 0; i < n; i++) {
    L.push([]);
    let delta = x[i] - y[i];
    for (let j = 0; j <= i; j++) {
      if (S[i][j] !== S[j][i]) throw new RangeError("Covariance must be symmetric.");
      let value = S[i][j];
      for (let k = 0; k < j; k++) value -= L[i][k] * L[j][k];
      if (i === j) {
        if (value <= Number.EPSILON * n * S[i][i]) {
          throw new RangeError("Covariance must be positive definite.");
        }
        L[i][i] = Math.sqrt(value);
      } else {
        L[i][j] = value / L[j][j];
        delta -= L[i][j] * z[j];
      }
    }
    z.push(delta / L[i][i]);
  }
  return Math.hypot(...z);
}

export function distanceRows([a, b, c], S) {
  const measures = [
    ["manhattan", (x, y) => minkowski(x, y, 1)],
    ["euclidean", euclidean],
    ["minkowski", (x, y) => minkowski(x, y, 3)],
    ["cosine", cosineDistance],
    ["pearson", pearsonDistance],
    ["mahalanobis", (x, y) => mahalanobis(x, y, S)],
  ];
  return measures.map(([key, measure]) => ({key, ab: measure(a, b), ac: measure(a, c)}));
}
