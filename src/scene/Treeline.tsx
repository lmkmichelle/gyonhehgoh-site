import { Instance, Instances, useGLTF } from '@react-three/drei'
import { BLACK, Clickable, HOVER, useModel } from './Field'

// Forest edge behind the field. maple.glb is 14 m tall, ~13 m across.
// shortcut: every tree is a maple until nut-tree.glb exists; then mix them and give nut trees their own panel.
const rand = (i: number) => {
  const x = Math.sin(i * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const trees = Array.from({ length: 44 }, (_, i) => {
  const a = Math.PI * (0.88 + (i / 43) * 1.25) + (rand(i) - 0.5) * 0.06 // arc behind the field
  const r = 18 + (i % 2) * 7 + rand(i + 7) * 5 // two staggered rows
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.7 + rand(i + 3) * 0.45, ry: rand(i + 5) * Math.PI * 2 }
})

useGLTF.preload('/models/maple.glb')

export function Treeline({ onSelect }: { onSelect: (id: string) => void }) {
  const maple = useModel('/models/maple.glb')
  return (
    <Clickable id="maple" label="Maple" onSelect={onSelect}>
      {(hover) => {
        maple.material.emissive = hover ? HOVER : BLACK
        return (
          <Instances limit={trees.length} geometry={maple.geometry} material={maple.material} castShadow receiveShadow>
            {trees.map((t, i) => <Instance key={i} position={[t.x, 0, t.z]} rotation={[0, t.ry, 0]} scale={t.s} />)}
          </Instances>
        )
      }}
    </Clickable>
  )
}
