// Lullock — seeded random: the same seed always deals the same night sky
// and the same starting ring offsets, so screenshots and playtests repeat.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick `count` distinct offsets on the 8-segment dial, none already home.
export function dealOffsets(rng, count, segments) {
  const taken = new Set();
  const offsets = [];
  while (offsets.length < count) {
    const slot = 1 + Math.floor(rng() * (segments - 1));
    if (taken.has(slot)) continue;
    taken.add(slot);
    offsets.push((slot * Math.PI * 2) / segments);
  }
  return offsets;
}
