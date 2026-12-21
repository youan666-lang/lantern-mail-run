// The valley the mail plane flies: seven lantern rings strung over a
// river at dusk, pine woods, a scatter of lit farmhouses, and the
// home runway waiting past the last ring. Everything is seeded, so
// every flight crosses the same valley.

export const RINGS = [
  { x: 0, y: 210, z: 650, r: 62 },
  { x: -120, y: 250, z: 1250, r: 58 },
  { x: 110, y: 190, z: 1850, r: 58 },
  { x: -60, y: 300, z: 2450, r: 54 },
  { x: 150, y: 230, z: 3050, r: 54 },
  { x: -150, y: 270, z: 3650, r: 50 },
  { x: 0, y: 200, z: 4250, r: 50 },
];

export const RUNWAY = { x: 0, z0: 4750, z1: 5250, halfWidth: 46 };
export const COURSE_END = 5400;

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildScenery() {
  const rand = seededRandom(20261221);
  const trees = [];
  for (let z = 120; z < COURSE_END; z += 55) {
    const count = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const side = rand() < 0.5 ? -1 : 1;
      trees.push({
        x: side * (90 + rand() * 380),
        z: z + rand() * 40,
        h: 26 + rand() * 30,
        tone: rand(),
      });
    }
  }
  const houses = [];
  for (let z = 500; z < COURSE_END - 400; z += 620) {
    const side = rand() < 0.5 ? -1 : 1;
    houses.push({ x: side * (150 + rand() * 160), z: z + rand() * 200, w: 34 + rand() * 18 });
  }
  const stars = [];
  for (let i = 0; i < 130; i++) stars.push({ x: rand(), y: rand() * 0.42, r: 0.6 + rand() * 1.5, tw: rand() * 6.28 });
  const lanterns = [];
  for (let z = 300; z < COURSE_END; z += 300) {
    lanterns.push({ x: -70 + Math.sin(z / 480) * 55, y: 60 + (z % 3) * 14, z });
    lanterns.push({ x: 70 + Math.cos(z / 520) * 55, y: 84 + (z % 4) * 11, z: z + 150 });
  }
  return { trees, houses, stars, lanterns };
}

export function riverCenterX(z) {
  return Math.sin(z / 700) * 130;
}

export function ridgeHeight(seed, i) {
  const rand = seededRandom(seed + i * 977);
  return 40 + rand() * 120;
}
