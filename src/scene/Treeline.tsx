import { Instance, Instances } from '@react-three/drei'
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
}).filter((t) => !wet(t.x, t.z, 1.5))

const maples = trees.filter((_, i) => i % 3 !== 1)
const nuts = trees.filter((_, i) => i % 3 === 1)

const mapleMark = pick(maples, -7, -19), nutMark = pick(nuts, 7, -19)

export function Treeline({ onSelect }: { onSelect: Select }) {
  const maple = useModel('/models/maple.glb')
  const nut = useModel('/models/nut-tree.glb')
  return (
    <>
      <Clickable id="maple" label="Maple" marker={[mapleMark.x, 3.5, mapleMark.z]} onSelect={onSelect}>
        {(hover) => {
          maple.material.emissive = hover ? HOVER : BLACK
          return (
            <Instances limit={maples.length} geometry={maple.geometry} material={maple.material} castShadow receiveShadow>
              {maples.map((t, i) => <Instance key={i} position={[t.x, 0, t.z]} rotation={[0, t.ry, 0]} scale={t.s} />)}
            </Instances>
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
