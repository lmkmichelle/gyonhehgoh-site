import { useState, type ReactNode } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Instances, Instance } from '@react-three/drei'
import { CatmullRomCurve3, Vector3 } from 'three'

// Deterministic jitter so the field looks the same on every load.
const rand = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

// Bean vine: a helix 1 m tall, scaled per stalk.
const helix = new CatmullRomCurve3(
  Array.from({ length: 81 }, (_, i) => new Vector3(Math.cos(i * 0.4) * 0.09, i / 80, Math.sin(i * 0.4) * 0.09)),
)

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
              <cylinderGeometry args={[0.05, 0.07, 1, 6]} />
              <meshStandardMaterial color={tint(hover, '#8fae4a', '#c8e07a')} emissive={hover ? '#3a4a10' : '#000'} />
              {corn.map((c, i) => <Instance key={i} position={[c.x, c.h / 2, c.z]} scale={[1, c.h, 1]} />)}
            </Instances>
            {/* leaves: flattened cones angled off the stalk */}
            <Instances limit={corn.length * 3} castShadow>
              <coneGeometry args={[0.12, 0.9, 4]} />
              <meshStandardMaterial color={tint(hover, '#6f9a3a', '#b6d86a')} emissive={hover ? '#3a4a10' : '#000'} />
              {corn.flatMap((c, i) => [0, 1, 2].map((k) => (
                <Instance key={`${i}-${k}`} position={[c.x, 0.6 + k * 0.45, c.z]}
                  rotation={[0, c.r + k * 2.1, 1.1]} scale={[1, 1, 0.25]} />
              )))}
            </Instances>
            {/* ears with husks */}
            <Instances limit={corn.length}>
              <capsuleGeometry args={[0.06, 0.2, 2, 6]} />
              <meshStandardMaterial color={tint(hover, '#d9c27a', '#f3e2a0')} />
              {corn.map((c, i) => <Instance key={i} position={[c.x + 0.08, c.h * 0.55, c.z]} rotation={[0, 0, -0.4]} />)}
            </Instances>
          </>
        )}
      </Clickable>

      <Clickable id="beans" label="Beans" onSelect={onSelect}>
        {(hover) => (
          // vine spirals around every stalk, a bit wider than the stalk so it can be clicked on its own
          <Instances limit={corn.length}>
            <tubeGeometry args={[helix, 120, 0.02, 4]} />
            <meshStandardMaterial color={tint(hover, '#3f6b2a', '#8bd05a')} emissive={hover ? '#1e4010' : '#000'} />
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
              <circleGeometry args={[0.45, 7]} />
              <meshStandardMaterial color={tint(hover, '#4f7f34', '#94c866')} emissive={hover ? '#1e4010' : '#000'} side={2} />
              {squash.flatMap((s, i) => [0, 1, 2].map((k) => (
                <Instance key={`${i}-${k}`} position={[s.x + Math.cos(s.r + k * 2) * 0.4, 0.12 + k * 0.03, s.z + Math.sin(s.r + k * 2) * 0.4]}
                  rotation={[-Math.PI / 2 + 0.25, 0, s.r + k]} />
              )))}
            </Instances>
            <Instances limit={squash.length} castShadow>
              <sphereGeometry args={[0.22, 10, 8]} />
              <meshStandardMaterial color={tint(hover, '#d9822b', '#ffb060')} emissive={hover ? '#5a2a00' : '#000'} />
              {squash.map((s, i) => <Instance key={i} position={[s.x, 0.17, s.z]} scale={[1, 0.8, 1]} />)}
            </Instances>
          </>
        )}
      </Clickable>
    </>
  )
}
