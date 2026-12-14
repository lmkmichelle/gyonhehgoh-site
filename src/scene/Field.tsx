import { useState, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Instances, Instance } from '@react-three/drei'
import { CatmullRomCurve3, PlaneGeometry, Vector3 } from 'three'

// Deterministic jitter so the field looks the same on every load.
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

// Bean vine: a helix 1 m tall, scaled per stalk.
const helix = new CatmullRomCurve3(
  Array.from({ length: 81 }, (_, i) => new Vector3(Math.cos(i * 0.4) * 0.06, i / 80, Math.sin(i * 0.4) * 0.06)),
)

// Corn leaf: a long tapered blade that arches out and droops (shortcut: placeholder until corn.glb exists).
const leaf = (() => {
  const g = new PlaneGeometry(0.15, 1, 1, 10).translate(0, 0.5, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i)
    p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)))
    p.setZ(i, t * 0.85) // reach outward
    p.setY(i, t * 0.55 - t * t * 0.5) // arch up, then droop
  }
  g.computeVertexNormals()
  return g
})()

// Corn on a regular grid (not mounds): 8 × 8, 1 m apart.
const GRID = 8
const corn = Array.from({ length: GRID * GRID }, (_, i) => ({
  x: (i % GRID) - (GRID - 1) / 2,
  z: Math.floor(i / GRID) - (GRID - 1) / 2,
  h: 1.8 + rand(i) * 0.4,
  r: rand(i + 99) * Math.PI * 2,
}))

// Squash sprawls low between rows and along the field edge.
const squash = Array.from({ length: 22 }, (_, i) => {
  const edge = i < 14
  const a = (i / 14) * Math.PI * 2
  return edge
    ? { x: Math.cos(a) * 5.6, z: Math.sin(a) * 5.6, r: a }
    : { x: (i - 17.5) * 1 + 0.5, z: (rand(i) - 0.5) * 6, r: rand(i) * 6 }
})

const tint = (on: boolean, base: string, hi: string) => (on ? hi : base)

function Clickable({ id, label, onSelect, children }: {
  id: string; label: string; onSelect: (id: string) => void; children: (hover: boolean) => ReactNode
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
      onClick={(e) => { e.stopPropagation(); onSelect(id) }}
    >
      {children(hover)}
    </group>
  )
}

export function Field({ onSelect }: { onSelect: (id: string) => void }) {
  return (
    <>
      <Clickable id="corn" label="Corn" onSelect={onSelect}>
        {(hover) => (
          <>
            <Instances limit={corn.length} castShadow>
              <cylinderGeometry args={[0.03, 0.045, 1, 8]} />
              <meshStandardMaterial color={tint(hover, '#7d9a3e', '#b8d870')} emissive={hover ? '#3a4a10' : '#000'} />
              {corn.map((c, i) => <Instance key={i} position={[c.x, c.h / 2, c.z]} scale={[1, c.h, 1]} />)}
            </Instances>
            {/* leaves: flattened cones angled off the stalk */}
            <Instances limit={corn.length * 5} castShadow>
              <primitive object={leaf} attach="geometry" />
              <meshStandardMaterial color={tint(hover, '#6b8a34', '#a8c860')} emissive={hover ? '#2a3a0c' : '#000'} side={2} roughness={0.7} />
              {corn.flatMap((c, i) => [0, 1, 2, 3, 4].map((k) => (
                <Instance key={`${i}-${k}`} position={[c.x, 0.35 + k * 0.32, c.z]}
                  rotation={[0, c.r + k * 2.4, 0]} scale={[1, 1 - k * 0.08, 1 - k * 0.08]} />
              )))}
            </Instances>
            {/* ears with husks */}
            <Instances limit={corn.length}>
              <capsuleGeometry args={[0.045, 0.2, 3, 8]} />
              <meshStandardMaterial color={tint(hover, '#a8a25a', '#d8d48a')} roughness={0.8} />
              {corn.map((c, i) => <Instance key={i} position={[c.x + Math.cos(c.r) * 0.06, c.h * 0.55, c.z + Math.sin(c.r) * 0.06]} rotation={[0, -c.r, -0.35]} />)}
            </Instances>
            {/* tassels */}
            <Instances limit={corn.length}>
              <coneGeometry args={[0.05, 0.45, 5]} />
              <meshStandardMaterial color={tint(hover, '#a88a48', '#d8b870')} roughness={0.9} />
              {corn.map((c, i) => <Instance key={i} position={[c.x, c.h + 0.2, c.z]} rotation={[0, c.r, 0]} />)}
            </Instances>
          </>
        )}
      </Clickable>

      <Clickable id="beans" label="Beans" onSelect={onSelect}>
        {(hover) => (
          // vine spirals around every stalk, a bit wider than the stalk so it can be clicked on its own
          <Instances limit={corn.length}>
            <tubeGeometry args={[helix, 120, 0.009, 4]} />
            <meshStandardMaterial color={tint(hover, '#56702c', '#94c060')} emissive={hover ? '#1e4010' : '#000'} />
            {corn.map((c, i) => (
              <Instance key={i} position={[c.x, 0, c.z]} rotation={[0, c.r, 0]} scale={[1, c.h * 0.9, 1]} />
            ))}
          </Instances>
        )}
      </Clickable>

      <Clickable id="squash" label="Squash" onSelect={onSelect}>
        {(hover) => (
          <>
            <Instances limit={squash.length * 3} receiveShadow castShadow>
              <sphereGeometry args={[0.55, 16, 6, 0, Math.PI * 2, 0, 0.7]} />
              <meshStandardMaterial color={tint(hover, '#4a6a2a', '#86b55a')} emissive={hover ? '#1e4010' : '#000'} side={2} />
              {squash.flatMap((s, i) => [0, 1, 2].map((k) => (
                <Instance key={`${i}-${k}`} position={[s.x + Math.cos(s.r + k * 2) * 0.4, -0.1 + k * 0.03, s.z + Math.sin(s.r + k * 2) * 0.4]}
                  rotation={[0.25, s.r + k, 0]} scale={[1, 0.35, 1]} />
              )))}
            </Instances>
            <Instances limit={squash.length} castShadow>
              <sphereGeometry args={[0.17, 16, 12]} />
              <meshStandardMaterial color={tint(hover, '#b85a1a', '#e88a44')} roughness={0.55} emissive={hover ? '#5a2a00' : '#000'} />
              {squash.map((s, i) => <Instance key={i} position={[s.x + 0.25, 0.12, s.z]} scale={[1, 0.75, 1]} />)}
            </Instances>
          </>
        )}
      </Clickable>
    </>
  )
}
