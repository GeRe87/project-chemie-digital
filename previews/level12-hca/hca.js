export function euclidean(left, right) {
  return Math.hypot(...left.map((value, index) => value - right[index]));
}

export function minkowski(left, right, power) {
  return left.reduce((sum, value, index) => sum + Math.abs(value - right[index]) ** power, 0) ** (1 / power);
}

export function standardise(samples) {
  const means = samples[0].values.map((_, index) =>
    samples.reduce((sum, sample) => sum + sample.values[index], 0) / samples.length);
  const scales = means.map((mean, index) => Math.sqrt(
    samples.reduce((sum, sample) => sum + (sample.values[index] - mean) ** 2, 0) / (samples.length - 1),
  ));
  return samples.map(sample => ({
    ...sample, values: sample.values.map((value, index) => scales[index] ? (value - means[index]) / scales[index] : 0),
  }));
}

export function closestPair(samples) {
  let pair;
  for (const [i, left] of samples.entries()) {
    for (const right of samples.slice(i + 1)) {
      const distance = euclidean(left.values, right.values);
      if (!pair || distance < pair.distance) pair = { label: left.label + right.label, distance };
    }
  }
  return pair;
}

export function hierarchy(samples, method) {
  // Distances between unmerged groups never change. Cache them for the large tree.
  const cache = new Map();
  const centroid = group => group.members[0].values.map((_, j) =>
    group.members.reduce((sum, s) => sum + s.values[j], 0) / group.members.length);
  const distance = (left, right) => {
    if (method === "ward") {
      // Use the increase in within-cluster SSE itself as the vertical scale.
      const a = left.members.length, b = right.members.length;
      return a * b / (a + b) * euclidean(centroid(left), centroid(right)) ** 2;
    }
    const distances = left.members.flatMap(a => right.members.map(b => euclidean(a.values, b.values)));
    // UPGMA gives each original cross-cluster sample pair equal weight.
    if (method === "average") return distances.reduce((sum, d) => sum + d, 0) / distances.length;
    return method === "single" ? Math.min(...distances) : Math.max(...distances);
  };
  let groups = samples.map(sample => ({ label: sample.label, members: [sample], height: 0 }));
  const stages = [];
  let created;
  while (groups.length) {
    const matrix = groups.map(group => {
      if (!cache.has(group)) cache.set(group, new Map());
      return Array(groups.length).fill(null);
    });
    let best;
    for (const [i, left] of groups.entries()) {
      for (let j = i + 1; j < groups.length; j += 1) {
        const right = groups[j];
        const row = cache.get(left);
        if (!row.has(right)) row.set(right, distance(left, right));
        const height = row.get(right);
        matrix[i][j] = matrix[j][i] = height;
        if (!best || height < best.node.height) {
          const members = [...left.members, ...right.members].sort((a, b) => a.label.localeCompare(b.label));
          best = { i, j, node: { label: members.map(sample => sample.label).join(""), members, height, left, right } };
        }
      }
    }
    stages.push({ groups, matrix, next: best, created });
    if (!best) break;
    created = best.node;
    groups = [...groups.filter((_, index) => index !== best.i && index !== best.j), created]
      .sort((a, b) => a.label.localeCompare(b.label));
  }
  return stages;
}

export function cutTree(node, height) {
  if (!node.left || node.height <= height) return [node];
  return [...cutTree(node.left, height), ...cutTree(node.right, height)];
}
