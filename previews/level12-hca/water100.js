import { hierarchy, standardise } from "./hca.js";

export const variables = [
  "NO₃⁻ (mg/L)", "Cl⁻ (mg/L)", "SO₄²⁻ (mg/L)", "PO₄³⁻ (mg/L)",
  "EC (µS/cm)", "pH", "Turbidity (NTU)", "Fe (µg/L)", "Mg (mg/L)", "O₂ (mg/L)",
];

// Simulated water profiles. Each group has the same measurement spread.
// Conductivity and iron vary widely but have the same means in all five profiles.
function simulate(seed) {
  // A fixed sequence keeps sample identities and every merge reproducible.
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const profiles = [
    [ 4, 17, 26, 0.06, 500, 7.7, 1.4, 250, 12, 7.8],
    [12, 29, 11, 0.13, 500, 8.0, 0.5, 250, 4, 10.2],
    [21, 33, 37, 0.39, 500, 7.2, 3.2, 250, 6, 4.1],
    [14, 53, 42, 0.24, 500, 6.7, 3.6, 250, 14, 7.2],
    [26, 57, 27, 0.28, 500, 7.0, 1.6, 250, 14, 4.1],
  ];
  const spread = [1.2, 2.2, 1.8, 0.021, 200, 0.09, 0.17, 200, 0.8, 0.4];
  return Array.from({length: 100}, (_, i) => {
    const index = i % profiles.length;
    return {
      label: String(i + 1).padStart(3, "0"),
      group: index + 1,
      values: profiles[index].map((x, j) => x + (2 * random() - 1) * spread[j]),
    };
  });
}

// Evaluate each horizontal cut around its cluster centroids. This is separate
// from the average-linkage distances used to build the hierarchy.
export function wss(groups) {
  return groups.reduce((sum, {members}) => {
    const means = members[0].values.map((_, j) =>
      members.reduce((s, sample) => s + sample.values[j], 0) / members.length);
    return sum + members.reduce((s, sample) =>
      s + sample.values.reduce((d, x, j) => d + (x - means[j]) ** 2, 0), 0);
  }, 0);
}

export const samples = simulate(2009);
export const zSamples = standardise(samples);
export const raw = hierarchy(samples, "average");
export const scaled = hierarchy(zSamples, "average");
