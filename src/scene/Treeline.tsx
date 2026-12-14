import { Instance, Instances } from '@react-three/drei'
import type { Season } from '../content'
import { wet } from './Stream'
import { BLACK, Clickable, HOVER, pick, useModel, type Select } from './Field'

// Forest edge behind the field: maples (14 m) mixed with nut trees (16 m), every third tree a nut tree.
const rand = (i: number) => {
  const x = Math.sin(i * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const trees = Array.from({ length: 44 }, (_, i) => {
  const a = Math.PI * (0.88 + (i / 43) * 1.25) + (rand(i) - 0.5) * 0.06 // arc behind the field
  const r = 18 + (i % 2) * 7 + rand(i + 7) * 5 // two staggered rows
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.7 + rand(i + 3) * 0.45, ry: rand(i + 5) * Math.PI * 2 }
})
// Outer ring all the way round, so the garden sits in a clearing. Kept beyond the camera's 24 m orbit so it never blocks the view.
const outer = Array.from({ length: 34 }, (_, i) => {
  const a = (i / 34) * Math.PI * 2 + (rand(i + 101) - 0.5) * 0.12
  const r = 40 + rand(i + 107) * 12
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.8 + rand(i + 103) * 0.45, ry: rand(i + 105) * Math.PI * 2 }
})
const dry = (t: { x: number; z: number }) => !wet(t.x, t.z, 1.5)

const inner = { maples: trees.filter((t, i) => i % 3 !== 1 && dry(t)), nuts: trees.filter((t, i) => i % 3 === 1 && dry(t)) }
const maples = [...inner.maples, ...outer.filter((t, i) => i % 3 !== 1 && dry(t))]
const nuts = [...inner.nuts, ...outer.filter((t, i) => i % 3 === 1 && dry(t))]

// Warming season: sap runs into bark tubs (06-maple). One tub at the foot of each of the three maples nearest the field, on the field side.
const tubs = [...inner.maples].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 3).map((t, i) => {
  const d = Math.hypot(t.x, t.z), k = (d - 1.1 * t.s) / d
  return { x: t.x * k, z: t.z * k, r: Math.atan2(t.x, t.z) + Math.PI / 2 + (rand(i + 120) - 0.5) * 0.6 }
})

const mapleMark = pick(inner.maples, -7, -19), nutMark = pick(inner.nuts, 7, -19)

// Cold season: bare trees. shortcut: nut-tree-bare.glb from Meshy has no crown (a bare pole), so nut-tree slots
// use the bare maple too; switch to '/models/nut-tree-bare.glb' once a regenerated one has branches.
const BARE = { maple: '/models/maple-bare.glb', nut: '/models/maple-bare.glb' }

export function Treeline({ season, onSelect }: { season: Season; onSelect: Select }) {
  const cold = season === 'cold'
  const maple = useModel(cold ? BARE.maple : '/models/maple.glb')
  const nut = useModel(cold ? BARE.nut : '/models/nut-tree.glb')
  const tub = useModel('/models/sap-tub.glb')
  return (
    <>
      <Clickable id="maple" label="Maple" marker={[mapleMark.x, 3.5, mapleMark.z]} onSelect={onSelect}>
        {(hover) => {
          maple.material.emissive = tub.material.emissive = hover ? HOVER : BLACK
          return (
            <>
            {!cold && (
              <Instances limit={tubs.length} geometry={tub.geometry} material={tub.material} castShadow receiveShadow>
                {tubs.map((t, i) => <Instance key={i} position={[t.x, 0, t.z]} rotation={[0, t.r, 0]} scale={1.4} />)} {/* enlarged ~1.4× (real ~40 cm) so it reads beside 14 m trees */}
              </Instances>
            )}
            <Instances limit={maples.length} geometry={maple.geometry} material={maple.material} castShadow receiveShadow>
              {maples.map((t, i) => <Instance key={i} position={[t.x, 0, t.z]} rotation={[0, t.ry, 0]} scale={t.s} />)}
            </Instances>
            </>
          )
        }}
      </Clickable>
      <Clickable id="forest-edge" label="Nut trees" marker={[nutMark.x, 3.5, nutMark.z]} onSelect={onSelect}>
        {(hover) => {
          nut.material.emissive = hover ? HOVER : BLACK
          return (
            <Instances limit={nuts.length} geometry={nut.geometry} material={nut.material} castShadow receiveShadow>
              {nuts.map((t, i) => <Instance key={i} position={[t.x, 0, t.z]} rotation={[0, t.ry, 0]} scale={t.s} />)}
            </Instances>
          )
        }}
      </Clickable>
    </>
  )
}
