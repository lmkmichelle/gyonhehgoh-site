import { useMemo, useState, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Html, Instances, Instance, useGLTF } from '@react-three/drei'
import { CatmullRomCurve3, Color, Mesh, MeshStandardMaterial, Vector3 } from 'three'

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

// Bean vine: a helix 1 m tall, scaled per stalk (shortcut: procedural until a bean model exists).
const helix = new CatmullRomCurve3(
  Array.from({ length: 81 }, (_, i) => new Vector3(Math.cos(i * 0.4) * 0.06, i / 80, Math.sin(i * 0.4) * 0.06)),
)

// Corn on a regular grid (not mounds): 8 × 8, 1 m apart. corn.glb is 2.0 m tall.
const GRID = 8
const corn = Array.from({ length: GRID * GRID }, (_, i) => ({
  x: (i % GRID) - (GRID - 1) / 2 + (rand(i + 7) - 0.5) * 0.12,
  z: Math.floor(i / GRID) - (GRID - 1) / 2 + (rand(i + 13) - 0.5) * 0.12,
  h: 1.8 + rand(i) * 0.4,
  r: rand(i + 99) * Math.PI * 2,
}))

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
  return { x: Math.cos(a) * 5.0, z: Math.sin(a) * 4.5, r: rand(k + 40) * 6, s: 0.9 + rand(k + 41) * 0.25 }
})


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
function Hotspot({ position, label, onPress }: { position: Vec3; label: string; onPress: (at: { x: number; y: number }) => void }) {
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <button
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

export function Clickable({ id, label, marker, onSelect, children }: {
  id: string; label: string; marker: Vec3; onSelect: Select; children: (hover: boolean) => ReactNode
}) {
  const [hover, setHover] = useState(false)
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }
  const out = () => { setHover(false); document.body.style.cursor = '' }
  return (
    <group
      name={id}
      userData={{ label }}
      onPointerOver={over}
      onPointerOut={out}
      onClick={(e) => { e.stopPropagation(); onSelect(id, { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY }) }}
    >
      {children(hover)}
      <Hotspot position={marker} label={label} onPress={(at) => onSelect(id, at)} />
    </group>
  )
}

const tobaccoMark = pick(tobacco, -4, 2), squashMark = pick(squash, 0.5, 4), beanMark = pick(corn, 2.5, 2), cornMark = pick(corn, -1.5, -1.5)

export function Field({ onSelect }: { onSelect: Select }) {
  const cornModel = useModel('/models/corn.glb')
  const squashModel = useModel('/models/squash.glb')
  const tobaccoModel = useModel('/models/tobacco.glb')

  return (
    <>
      <Clickable id="corn" label="Corn" marker={[cornMark.x, cornMark.h + 0.25, cornMark.z]} onSelect={onSelect}>
        {(hover) => {
          cornModel.material.emissive = hover ? HOVER : BLACK
          return (
            <Instances limit={corn.length} geometry={cornModel.geometry} material={cornModel.material} castShadow receiveShadow>
              {corn.map((c, i) => <Instance key={i} position={[c.x, 0, c.z]} rotation={[0, c.r, 0]} scale={c.h / 2} />)}
            </Instances>
          )
        }}
      </Clickable>

      <Clickable id="beans" label="Beans" marker={[beanMark.x, beanMark.h * 0.45, beanMark.z]} onSelect={onSelect}>
        {(hover) => (
          // vine spirals around every stalk, a bit wider than the stalk so it can be clicked on its own
          <Instances limit={corn.length}>
            <tubeGeometry args={[helix, 120, 0.009, 4]} />
            <meshStandardMaterial color={hover ? '#94c060' : '#4f6a28'} emissive={hover ? '#1e3008' : '#000'} />
            {corn.map((c, i) => (
              <Instance key={i} position={[c.x, 0, c.z]} rotation={[0, c.r, 0]} scale={[1, c.h * 0.8, 1]} />
            ))}
          </Instances>
        )}
      </Clickable>

      <Clickable id="squash" label="Squash" marker={[squashMark.x, 0.85, squashMark.z]} onSelect={onSelect}>
        {(hover) => {
          squashModel.material.emissive = hover ? HOVER : BLACK
          return (
            <Instances limit={squash.length} geometry={squashModel.geometry} material={squashModel.material} castShadow receiveShadow>
              {squash.map((s, i) => <Instance key={i} position={[s.x, 0, s.z]} rotation={[0, s.r, 0]} scale={s.s} />)}
            </Instances>
          )
        }}
      </Clickable>

      <Clickable id="tobacco" label="Tobacco" marker={[tobaccoMark.x, tobaccoMark.s * 1.2 + 0.2, tobaccoMark.z]} onSelect={onSelect}>
        {(hover) => {
          tobaccoModel.material.emissive = hover ? HOVER : BLACK
          return (
            <Instances limit={tobacco.length} geometry={tobaccoModel.geometry} material={tobaccoModel.material} castShadow receiveShadow>
              {tobacco.map((t, i) => <Instance key={i} position={[t.x, 0, t.z]} rotation={[0, t.r, 0]} scale={t.s} />)}
            </Instances>
          )
        }}
      </Clickable>
    </>
  )
}
