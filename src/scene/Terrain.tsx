import { useMemo } from 'react'
import { Color, Float32BufferAttribute, PlaneGeometry } from 'three'
import { fbm, smoothstep } from './noise'
import { distToStream } from './Stream'

// Ground out to the haze: flat meadow where the garden is (everything there sits at y = 0), rolling into
// low wooded hills from ~45 m out, with a valley for the stream. Colour is patchy so it never reads as one flat sheet.
const SIZE = 900
const meadow = [new Color('#55612a'), new Color('#6f7434'), new Color('#867c42')] // green → yellow-green → dry
const woods = new Color('#34422a')

export function Terrain({ tint }: { tint: string }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(SIZE, SIZE, 220, 220).rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const colors: number[] = []
    const c = new Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z)
      const rise = smoothstep(45, 150, r)
      const valley = smoothstep(4, 16, distToStream(x, z))
      pos.setY(i, rise * valley * (4 + fbm(x / 70, z / 70) * 34))

      const patch = fbm(x / 14 + 50, z / 14)
      c.copy(meadow[0]).lerp(meadow[1], smoothstep(0.35, 0.55, patch)).lerp(meadow[2], smoothstep(0.6, 0.75, patch))
      c.lerp(woods, smoothstep(0.15, 0.6, rise) * (0.6 + fbm(x / 25, z / 25 + 9) * 0.4))
      colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors color={tint} roughness={1} />
    </mesh>
  )
}
