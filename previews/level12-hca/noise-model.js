import { hierarchy, standardise } from "./hca.js";
import { samples as water } from "./water100.js";

let example;

function analyse(rows) {
  const samples = standardise(rows);
  const stages = hierarchy(samples, "average");
  const tree = stages.at(-1).created;

  // Use the simulation labels only to evaluate the distances after fitting.
  const within = [], between = [];
  samples.forEach(({group}, i) => {
    for (let j = i + 1; j < samples.length; j++) {
      const pairs = group === samples[j].group ? within : between;
      pairs.push(stages[0].matrix[i][j]);
    }
  });
  const nearest = stages[0].matrix.map(row => {
    const distance = Math.min(...row.filter(d => d !== null));
    return {sample: samples[row.indexOf(distance)], distance};
  });
  const matches = nearest.filter(({sample}, i) => sample.group === samples[i].group).length;
  return {samples, tree, within, between, nearest, matches};
}

export function noiseExample() {
  if (example) return example;
  // A fixed sequence makes each replay use the same pseudo-random measurements.
  let seed = 12;
  function uniform() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return 2 * seed / 4294967296 - 1;
  }

  // Controlled variant of the five water profiles. EC and Fe had equal means
  // across profiles. Substitute simulated Na and Ca (mg/L) to give ten signals.
  const sodium = [11, 18, 21, 33, 37];
  const calcium = [42, 18, 23, 54, 46];
  const signal = water.map(sample => {
    const values = [...sample.values];
    values[4] = sodium[sample.group - 1] + 1.8 * uniform();
    values[7] = calcium[sample.group - 1] + 2.4 * uniform();
    return {...sample, values};
  });

  // All 90 extra channels have the same distribution in every group.
  const combined = signal.map(sample => ({
    ...sample, values: sample.values.concat(Array.from({length: 90}, uniform)),
  }));
  example = {clean: analyse(signal), noisy: analyse(combined)};
  return example;
}
