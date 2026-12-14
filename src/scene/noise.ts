// Smooth 2D value noise for terrain shape and colour (deterministic, so the scene is the same on every load).
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const smooth = (t: number) => t * t * (3 - 2 * t)

export function noise(x: number, y: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y), tx = smooth(x - x0), ty = smooth(y - y0)
  const a = hash(x0, y0) + (hash(x0 + 1, y0) - hash(x0, y0)) * tx
  const b = hash(x0, y0 + 1) + (hash(x0 + 1, y0 + 1) - hash(x0, y0 + 1)) * tx
  return a + (b - a) * ty
}

/** 0–1, four octaves */
export const fbm = (x: number, y: number) =>
  (noise(x, y) * 8 + noise(x * 2 + 17, y * 2 + 5) * 4 + noise(x * 4 + 3, y * 4 + 41) * 2 + noise(x * 8 + 29, y * 8 + 11)) / 15

export const smoothstep = (a: number, b: number, x: number) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))))
