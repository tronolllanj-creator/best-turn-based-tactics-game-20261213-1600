// Seeded PRNG — mulberry32. Deterministic (no Math.random).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Factory wrapping mulberry32 with convenience helpers.
export function createRng(seed) {
  const gen = mulberry32(seed);
  return {
    next: () => gen(),
    range: (min, max) => min + gen() * (max - min),
    int: (min, max) => min + Math.floor(gen() * (max - min + 1)), // inclusive
    pick: (arr) => arr[Math.floor(gen() * arr.length)]
  };
}
