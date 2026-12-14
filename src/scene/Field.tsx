import { useMemo, useState, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Html, Instances, Instance, useGLTF } from '@react-three/drei'
import { Color, CylinderGeometry, Mesh, MeshStandardMaterial } from 'three'
import type { Season } from '../content'

export type Select = (id: string, at: { x: number; y: number }) => void
type Vec3 = [number, number, number]

// Pick the item that lands nearest a spot in the default view, so markers spread out and stay on screen.
// The default camera looks from (7, _, 9): screen-right is (9, -7), toward-camera is (7, 9), both /11.4 to get metres.
export const pick = <T extends { x: number; z: number }>(list: T[], across: number, toward: number) =>
  [...list].sort((a, b) => cost(a, across, toward) - cost(b, across, toward))[0]
const cost = (p: { x: number; z: number }, across: number, toward: number) =>
  Math.abs((9 * p.x - 7 * p.z) / 11.4 - across) + Math.abs((7 * p.x + 9 * p.z) / 11.4 - toward)

// Deterministic jitter so the field looks the same on every load.
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

// Corn on a regular grid (not mounds): 8 × 8, 1 m apart. corn.glb and corn-bean.glb are 2.0 m tall.
// Beans climb every other stalk (checkerboard), so corn and beans each stay clickable on their own.
const GRID = 8
const stalks = Array.from({ length: GRID * GRID }, (_, i) => ({
  x: (i % GRID) - (GRID - 1) / 2 + (rand(i + 7) - 0.5) * 0.12,
  z: Math.floor(i / GRID) - (GRID - 1) / 2 + (rand(i + 13) - 0.5) * 0.12,
  s: (1.8 + rand(i) * 0.4) / 2,
  r: rand(i + 99) * Math.PI * 2,
  bean: ((i % GRID) + Math.floor(i / GRID)) % 2 === 1,
}))
const corn = stalks.filter((c) => !c.bean)
const beans = stalks.filter((c) => c.bean)

// Squash sprawls low between the corn rows and around the field edge (on the soil). squash.glb is 1.6 m across.
const squash = Array.from({ length: 20 }, (_, i) => {
  const edge = i < 12
  const a = (i / 12) * Math.PI * 2 + 0.2
  return edge
    ? { x: Math.cos(a) * 4.9, z: Math.sin(a) * 4.4, r: a, s: 0.85 + rand(i) * 0.3 }
    : { x: (i - 15.5) + 0.5, z: (rand(i) - 0.5) * 5, r: rand(i + 3) * 6, s: 0.6 + rand(i + 5) * 0.25 }
})

// Tobacco grows among the squash (it deters the insects squash attracts). tobacco.glb is 1.2 m tall.
// Placed beside the edge squash (not inside the field) so the shorter tobacco isn't hidden by corn.
const tobacco = [0, 1, 3, 5, 7, 9].map((i, k) => {
  const a = (i / 12) * Math.PI * 2 + 0.2 + 0.3 // just past squash i on the edge ring
  return { x: Math.cos(a) * 5.0, z: Math.sin(a) * 4.5, r: rand(k + 40) * 6, s: 1.25 + rand(k + 41) * 0.2 } // ~1.6 m: enlarged so it reads among 2 m corn
})


// Food storage just outside the field on the left, toward the trees (as in the reference image):
// drying rack (2 m) and baskets of dried corn.
// Warming season: mostly empty (one rack, one basket). Cold season: full, a second rack and more baskets (15-season-map).
const rack = [{ x: -6.9, z: 0.9, r: Math.PI / 2, s: 1 }] // parallel to the field edge
const coldRacks = [...rack, { x: -7.6, z: 3.4, r: Math.PI / 2 + 0.35, s: 0.95 }]
const baskets = [{ x: -6.0, z: 1.9, r: 0.3, s: 1 }]
// Squash dries in spirals on racks (08-storage): strings of rings on a pole, hung between two posts.
const spirals = { x: -8.9, z: -1.4, r: Math.PI / 2 }
const postMat = new MeshStandardMaterial({ color: '#5d4a35', roughness: 0.95 })
const postGeo = new CylinderGeometry(0.035, 0.045, 1.9, 7).translate(0, 0.95, 0)

function SquashSpirals({ hover }: { hover: boolean }) {
  postMat.emissive = hover ? HOVER : BLACK
  return (
    <group position={[spirals.x, 0, spirals.z]} rotation-y={spirals.r}>
      {[-0.74, 0.74].map((x) => <mesh key={x} geometry={postGeo} material={postMat} position-x={x} castShadow receiveShadow />)}
      {/* model is 1.25 m tall with its pole at the top: lift it so the pole rests at the post tops */}
      <Planted url="/models/squash-spirals.glb" items={[{ x: 0, z: 0, r: 0, s: 1, y: 0.62 }]} hover={hover} />
    </group>
  )
}

const coldBaskets = [
  ...baskets,
  { x: -6.5, z: 2.5, r: 1.9, s: 0.85 },
  { x: -7.9, z: 0.1, r: 4.1, s: 0.95 },
  { x: -6.6, z: 4.3, r: 2.6, s: 0.9 },
  { x: -8.4, z: 2.2, r: 5.2, s: 1 },
  { x: -6.2, z: -0.3, r: 0.9, s: 0.8 },
]

// Wild strawberries in low patches along the edge of the soil, leaving a gap beside the storage area.
const strawberries = Array.from({ length: 30 }, (_, i) => {
  const a = (i / 30) * Math.PI * 2
  return { x: Math.cos(a) * 5.95, z: Math.sin(a) * 5.35, r: rand(i + 60) * 6, s: 1.5 + rand(i + 61) * 0.4 } // ~40 cm: enlarged (real ones are ~20 cm) so berries show
}).filter((p) => Math.hypot(p.x - rack[0].x, p.z - rack[0].z) > 2.4)

// The single mesh in a cleaned model, with its own material copy so hover can tint it.
export function useModel(url: string) {
  const { scene } = useGLTF(url)
  return useMemo(() => {
    let mesh: Mesh | undefined
    scene.traverse((o) => { if (!mesh && (o as Mesh).isMesh) mesh = o as Mesh })
    const material = (mesh!.material as MeshStandardMaterial).clone()
    // leaves are alpha-cutout cards: cutout (not blending) keeps sorting and shadows correct
    material.transparent = false
    material.alphaTest = 0.5
    return { geometry: mesh!.geometry, material }
  }, [scene])
}

export const HOVER = new Color('#3a2a08')
export const BLACK = new Color('#000')

// Glowing marker that shows a plant can be clicked. A real <button>, so keyboard and screen readers reach it too.
function Hotspot({ position, label, hidden, onPress }: {
  position: Vec3; label: string; hidden?: boolean; onPress: (at: { x: number; y: number }) => void
}) {
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <button
        hidden={hidden}
        className="hotspot"
        aria-label={`Learn about ${label}`}
        // stop here so the 3D scene underneath doesn't also receive this click
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          const r = e.currentTarget.getBoundingClientRect()
          onPress({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
        }}
      >
        <span className="hotspot-label">{label}</span>
      </button>
    </Html>
  )
}

// hidden: out of season. Stays mounted (unmounting drei <Html> mid-render throws), but is invisible and not clickable.
export function Clickable({ id, label, marker, hidden, onSelect, children }: {
  id: string; label: string; marker: Vec3; hidden?: boolean; onSelect: Select; children: (hover: boolean) => ReactNode
}) {
  const [hover, setHover] = useState(false)
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }
  const out = () => { setHover(false); document.body.style.cursor = '' }
  return (
    <group
      name={id}
      userData={{ label }}
      visible={!hidden}
      onPointerOver={hidden ? undefined : over}
      onPointerOut={hidden ? undefined : out}
      onClick={hidden ? undefined : (e) => { e.stopPropagation(); onSelect(id, { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY }) }}
    >
      {!hidden && children(hover)}
      <Hotspot position={marker} label={label} hidden={hidden} onPress={(at) => onSelect(id, at)} />
    </group>
  )
}

const tobaccoMark = pick(tobacco, -1, 4), squashMark = pick(squash, 0.5, 4), beanMark = pick(beans, 2.5, 2), cornMark = pick(corn, -1.5, -1.5)
const berryMark = pick(strawberries, 4.5, 4)

type Placed = { x: number; z: number; r: number; s: number; y?: number }

// One model instanced at every placement; tinted while its group is hovered.
function Planted({ url, items, hover }: { url: string; items: Placed[]; hover: boolean }) {
  const { geometry, material } = useModel(url)
  material.emissive = hover ? HOVER : BLACK
  return (
    <Instances limit={items.length} geometry={geometry} material={material} castShadow receiveShadow>
      {items.map((p, i) => <Instance key={i} position={[p.x, p.y ?? 0, p.z]} rotation={[0, p.r, 0]} scale={p.s} />)}
    </Instances>
  )
}

// Cold season: the field is left with cut stalks (01-corn) — a short stub on every grid point, some stalks knocked flat.
const stubs = stalks.map((c, i) => ({ ...c, h: 0.25 + rand(i + 200) * 0.25, tx: (rand(i + 201) - 0.5) * 0.3, tz: (rand(i + 202) - 0.5) * 0.3 }))
const fallen = stalks.filter((_, i) => i % 5 === 0).map((c, i) => ({ ...c, a: rand(i + 300) * Math.PI * 2 }))
const stalkGeo = new CylinderGeometry(0.022, 0.04, 1, 7).translate(0, 0.5, 0)
const stalkMat = new MeshStandardMaterial({ color: '#7d6a4a', roughness: 0.95 })

function Stubble({ hover }: { hover: boolean }) {
  stalkMat.emissive = hover ? HOVER : BLACK
  return (
    <>
      <Instances limit={stubs.length} geometry={stalkGeo} material={stalkMat} castShadow receiveShadow>
        {stubs.map((c, i) => <Instance key={i} position={[c.x, 0, c.z]} rotation={[c.tx, c.r, c.tz]} scale={[1, c.h, 1]} />)}
      </Instances>
      <Instances limit={fallen.length} geometry={stalkGeo} material={stalkMat} castShadow receiveShadow>
        {fallen.map((c, i) => <Instance key={i} position={[c.x, 0.03, c.z]} rotation={[Math.PI / 2 - 0.08, 0, c.a]} scale={[0.8, 0.9, 0.8]} />)}
      </Instances>
    </>
  )
}

export function Field({ season, onSelect }: { season: Season; onSelect: Select }) {
  const cold = season === 'cold' // what shows in which season: research/site-copy/15-season-map.md
  return (
    <>
      <Clickable id="corn" label="Corn" marker={[cornMark.x, cold ? 0.9 : cornMark.s * 2 + 0.25, cornMark.z]} onSelect={onSelect}>
        {(hover) => cold ? <Stubble hover={hover} /> : <Planted url="/models/corn.glb" items={corn} hover={hover} />}
      </Clickable>
      <Clickable id="beans" label="Beans" hidden={cold} marker={[beanMark.x, beanMark.s * 0.9, beanMark.z]} onSelect={onSelect}>
        {(hover) => <Planted url="/models/corn-bean.glb" items={beans} hover={hover} />}
      </Clickable>
      <Clickable id="squash" label="Squash" hidden={cold} marker={[squashMark.x, 0.85, squashMark.z]} onSelect={onSelect}>
        {(hover) => <Planted url="/models/squash.glb" items={squash} hover={hover} />}
      </Clickable>
      <Clickable id="tobacco" label="Tobacco" hidden={cold} marker={[tobaccoMark.x, tobaccoMark.s * 1.2 + 0.2, tobaccoMark.z]} onSelect={onSelect}>
        {(hover) => <Planted url="/models/tobacco.glb" items={tobacco} hover={hover} />}
      </Clickable>
      <Clickable id="strawberries" label="Wild strawberries" hidden={cold} marker={[berryMark.x, 0.45, berryMark.z]} onSelect={onSelect}>
        {(hover) => <Planted url="/models/strawberry.glb" items={strawberries} hover={hover} />}
      </Clickable>
      <Clickable id="storage" label="Food storage" marker={[rack[0].x, 1.3, rack[0].z]} onSelect={onSelect}>
        {(hover) => (
          <>
            <Planted url="/models/drying-rack.glb" items={cold ? coldRacks : rack} hover={hover} />
            <Planted url="/models/basket.glb" items={cold ? coldBaskets : baskets} hover={hover} />
            {cold && <SquashSpirals hover={hover} />}
          </>
        )}
      </Clickable>
    </>
  )
}
