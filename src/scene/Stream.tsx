import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CatmullRomCurve3, IcosahedronGeometry, MeshStandardMaterial, RepeatWrapping, Vector2, Vector3 } from 'three'
import { Instance, Instances } from '@react-three/drei'
import { BLACK, Clickable, HOVER, type Select } from './Field'

// A stream along the left-back of the field, running into the forest, with a circular stone fish enclosure built in it.
// Copy (07-forest-edge): "circles of stone, 30 to 40 feet across, built in the stream" → ring ~11 m across.
// Ends run far out into the hills (the terrain carves a valley for it), so the stream never visibly stops.
const curve = new CatmullRomCurve3([[-70, 52], [-42, 28], [-30, 16], [-18, 3], [-12, -8], [-6, -18], [-2, -32], [4, -55], [14, -90]].map(([x, z]) => new Vector3(x, 0, z)))
const path = curve.getSpacedPoints(300)
const HALF_WIDTH = 1.6
const STEP = curve.getLength() / (path.length - 1)
export const POOL = { x: -12, z: -8, r: 5.5 }

export function distToStream(x: number, z: number) {
  let d = Infinity
  for (const p of path) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2)
  return Math.sqrt(d)
}
/** True where water or the enclosure is, so grass and trees keep out. */
export const wet = (x: number, z: number, margin = 0) =>
  distToStream(x, z) < HALF_WIDTH + 0.15 + margin || Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 0.35 + margin

const rand = (i: number) => {
  const x = Math.sin(i * 91.17) * 43758.5453
  return x - Math.floor(x)
}

// Flat ribbon following the curve; width wobbles a little so the banks don't look ruled.
function ribbon(halfWidth: number, y: number) {
  const pos: number[] = []
  const uv: number[] = []
  const index: number[] = []
  path.forEach((p, i) => {
    const t = curve.getTangentAt(i / (path.length - 1))
    const w = halfWidth * (0.85 + rand(i) * 0.3)
    pos.push(p.x - t.z * w, y, p.z + t.x * w, p.x + t.z * w, y, p.z - t.x * w)
    uv.push(0, (i * STEP) / 2.5, 1.3, (i * STEP) / 2.5) // ~2.5 m tiles; v runs downstream, so scrolling the texture makes the water flow
    if (i) index.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Ripple normal map drawn once on a canvas: tileable value noise in a few octaves, so no pattern repeats visibly.
function ripples() {
  const n = 256, c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d')!, img = ctx.createImageData(n, n)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const noise = (x: number, y: number, cells: number, seed: number) => {
    const fx = (x / n) * cells, fy = (y / n) * cells
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0)
    const v = (i: number, j: number) => rand(((i % cells) + cells) % cells * 131 + (((j % cells) + cells) % cells) * 7919 + seed)
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx
    return a + (b - a) * ty
  }
  const h = (x: number, y: number) => noise(x, y, 8, 1) * 0.55 + noise(x, y, 16, 2) * 0.3 + noise(x, y, 32, 3) * 0.1
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), i = (y * n + x) * 4
      img.data.set([128 - dx * 900, 128 - dy * 900, 255, 255], i)
    }
  ctx.putImageData(img, 0, 0)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

// Stones in a ring, half sunk; small gaps let the water flow through.
const STONE_COLORS = ['#7d766a', '#6b665c', '#8a8275', '#5f5e55', '#766c5a']
const stoneColor = (i: number) => STONE_COLORS[Math.floor(rand(i + 23) * STONE_COLORS.length)]
const stones = Array.from({ length: 90 }, (_, i) => {
  const a = (i / 90) * Math.PI * 2 * 2 + (rand(i) - 0.5) * 0.08 // two loose courses, inner and outer
  const r = POOL.r + (i % 2 ? 0.35 : -0.15) + (rand(i + 9) - 0.5) * 0.25
  const s = 0.2 + rand(i + 3) * 0.16
  return { x: POOL.x + Math.cos(a) * r, z: POOL.z + Math.sin(a) * r, s, ry: rand(i + 5) * 6.28, rx: (rand(i + 7) - 0.5) * 0.4, color: stoneColor(i) }
})

// Loose stones along both banks, skipping the stretch inside the enclosure.
const bankStones = path.flatMap((p, i) => {
  if (i % 3 || Math.hypot(p.x - POOL.x, p.z - POOL.z) < POOL.r + 1) return []
  const t = curve.getTangentAt(i / (path.length - 1)), side = rand(i + 11) < 0.5 ? -1 : 1, w = HALF_WIDTH + rand(i + 13) * 0.3
  return [{ x: p.x - t.z * w * side, z: p.z + t.x * w * side, s: 0.1 + rand(i + 17) * 0.16, ry: rand(i + 19) * 6.28, color: stoneColor(i + 50) }]
})

export function Stream({ onSelect }: { onSelect: Select }) {
  const { water, pool, bank, rock, rockMat, looseMat } = useMemo(() => {
    // river stone: welded sphere, smoothly bumped and flattened, with smooth normals
    const rock = mergeVertices(new IcosahedronGeometry(1, 3).deleteAttribute('normal').deleteAttribute('uv'))
    const p = rock.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      const k = 1 + 0.14 * Math.sin(2.7 * x + 1) * Math.sin(2.3 * y + 2) * Math.sin(3.1 * z) + 0.05 * Math.sin(6 * x + 5 * z + 3 * y)
      p.setXYZ(i, x * k * 1.15, y * k * 0.6, z * k * 0.9)
    }
    rock.computeVertexNormals()
    return {
      water: new MeshStandardMaterial({ color: '#1a2c24', roughness: 0.15, metalness: 0, normalMap: ripples(), normalScale: new Vector2(0.4, 0.4), envMapIntensity: 0.15 }),
      pool: new MeshStandardMaterial({ color: '#17271f', roughness: 0.12, metalness: 0, normalMap: ripples(), normalScale: new Vector2(0.12, 0.12), envMapIntensity: 0.35 }),
      bank: new MeshStandardMaterial({ color: '#5b4a32', roughness: 1 }),
      rock,
      rockMat: new MeshStandardMaterial({ roughness: 0.9 }), // per-stone color comes from the instances
      looseMat: new MeshStandardMaterial({ roughness: 0.9 }), // own copy: doesn't glow with the enclosure
    }
  }, [])
  const waterGeo = useMemo(() => ribbon(HALF_WIDTH, 0.03), [])
  const bankGeo = useMemo(() => ribbon(HALF_WIDTH + 0.35, 0.02), [])
  const poolGeo = useMemo(() => {
    const g = new CircleGeometry(POOL.r - 0.1, 48)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.4, uv.getY(i) * 4.4) // ripples same size as in the stream
    return g
  }, [])
  useFrame((_, dt) => {
    water.normalMap!.offset.y -= dt * 0.12 // the stream flows
    pool.normalMap!.offset.x += dt * 0.006 // the enclosed water barely drifts
  })

  return (
    <>
      <mesh geometry={bankGeo} material={bank} receiveShadow />
      <mesh geometry={waterGeo} material={water} receiveShadow />
      <mesh position={[POOL.x, 0.025, POOL.z]} rotation-x={-Math.PI / 2} material={bank} receiveShadow>
        <circleGeometry args={[POOL.r + 0.6, 48]} />
      </mesh>
      <mesh position={[POOL.x, 0.031, POOL.z]} rotation-x={-Math.PI / 2} geometry={poolGeo} material={pool} receiveShadow />
      <Instances limit={bankStones.length} geometry={rock} material={looseMat} castShadow receiveShadow>
        {bankStones.map((s, i) => <Instance key={i} position={[s.x, 0.02, s.z]} rotation={[0, s.ry, 0]} scale={s.s} color={s.color} />)}
      </Instances>
      <Clickable id="forest-edge" label="Fish enclosure" marker={[POOL.x, 1.6, POOL.z]} onSelect={onSelect}>
        {(hover) => {
          rockMat.emissive = hover ? HOVER : BLACK
          return (
            <Instances limit={stones.length} geometry={rock} material={rockMat} castShadow receiveShadow>
              {stones.map((s, i) => <Instance key={i} position={[s.x, 0.05, s.z]} rotation={[s.rx, s.ry, 0]} scale={s.s} color={s.color} />)}
            </Instances>
          )
        }}
      </Clickable>
    </>
  )
}
