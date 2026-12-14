import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { wet } from './Stream'
import { STORAGE } from './Field'
import { tubs } from './Treeline'

// Trodden spots where the grass stays short so low objects show: the storage area and each sap tub.
const CLEARINGS = [STORAGE, ...tubs.map((t) => ({ x: t.x, z: t.z, r: 0.9 }))]
import { Color, Float32BufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry } from 'three'

// Instanced grass blades around the field, swaying in the wind (vertex shader patch on a standard material).
export function Grass({ count, tint }: { count: number; tint: string }) {
  const ref = useRef<InstancedMesh>(null)

  const geometry = useMemo(() => {
    const g = new PlaneGeometry(0.05, 0.3, 1, 4).translate(0, 0.15, 0)
    const pos = g.attributes.position
    const colors: number[] = []
    const base = new Color('#3d4a1c'), tip = new Color('#9a9a48')
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) / 0.3
      pos.setX(i, pos.getX(i) * (1 - t)) // taper to a point
      const c = base.clone().lerp(tip, t)
      colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return g
  }, [])

  const material = useMemo(() => {
    const m = new MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.9 })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 }
      m.userData.shader = shader
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 w = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sway = sin(uTime * 1.6 + w.x * 0.7 + w.z * 0.5) * 0.08 * position.y / 0.3;
          transformed.x += sway; transformed.z += sway * 0.5;`,
        )
    }
    return m
  }, [])

  useLayoutEffect(() => {
    const o = new Object3D()
    for (let i = 0; i < count; i++) {
      // ring outside the soil; denser near the field, thinning toward the trees
      const a = Math.random() * Math.PI * 2
      const r = 6.2 + Math.pow(Math.random(), 1.6) * 22
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      o.position.set(x, wet(x, z) ? -1 : 0, z) // blades in the stream are sunk out of sight
      o.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, 0)
      const edge = Math.random() * 0.6 // ragged edge
      const trodden = CLEARINGS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + edge)
      o.scale.setScalar(trodden ? 0.2 + Math.random() * 0.25 : 0.6 + Math.random() * 0.9)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [count])

  useLayoutEffect(() => void material.color.set(tint), [material, tint])

  useFrame(({ clock }) => {
    if (material.userData.shader) material.userData.shader.uniforms.uTime.value = clock.elapsedTime
  })

  return <instancedMesh ref={ref} args={[geometry, material, count]} receiveShadow />
}
