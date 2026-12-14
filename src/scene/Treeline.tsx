import { Instance, Instances } from '@react-three/drei'

// Placeholder forest edge behind the field (non-clickable until step 3 adds maple and nut trees).
// shortcut: blob crowns, swap for maple.glb / nut-tree.glb when they exist.
const rand = (i: number) => {
  const x = Math.sin(i * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const trees = Array.from({ length: 110 }, (_, i) => {
  const a = Math.PI * (0.88 + (i / 109) * 1.25) + (rand(i) - 0.5) * 0.08 // arc behind the field
  const r = 17 + rand(i + 7) * 16
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, h: 9 + rand(i + 3) * 6, w: 3 + rand(i + 5) * 2 }
})
const crowns = trees.flatMap((t, i) =>
  [0, 1, 2, 3, 4].map((k) => ({
    x: t.x + (rand(i * 9 + k) - 0.5) * t.w,
    y: t.h * (0.45 + k * 0.13),
    z: t.z + (rand(i * 7 + k) - 0.5) * t.w,
    s: t.w * (0.6 + rand(i * 5 + k) * 0.35),
    c: ['#2f4216', '#3e5420', '#4d6426', '#5c7030', '#36491a'][k],
  })),
)

export function Treeline() {
  return (
    <group>
      <Instances limit={trees.length} castShadow>
        <cylinderGeometry args={[0.18, 0.3, 1, 7]} />
        <meshStandardMaterial color="#4a3a2a" roughness={1} />
        {trees.map((t, i) => <Instance key={i} position={[t.x, t.h * 0.4, t.z]} scale={[1, t.h * 0.8, 1]} />)}
      </Instances>
      <Instances limit={crowns.length} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial roughness={0.95} />
        {crowns.map((c, i) => <Instance key={i} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.8, c.s]} color={c.c} />)}
      </Instances>
    </group>
  )
}
