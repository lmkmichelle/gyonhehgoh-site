import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, OrbitControls, Sky, useGLTF, useProgress } from '@react-three/drei'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { NoToneMapping } from 'three'
import type { Season } from '../content'
import { Field, type Select } from './Field'
import { Grass } from './Grass'
import { Stream } from './Stream'
import { Terrain } from './Terrain'
import { Treeline } from './Treeline'

// Low golden-hour sun to the right and slightly behind the default view: plants get warm side light and long shadows, like the reference image.
const SUN: [number, number, number] = [30, 8, -6]
// Per-season light. haze matches the sky at the horizon, so distant ground and hills fade into it with no visible edge;
// ground tints the meadow and grass (dry and dull in the cold season).
const LOOK = {
  warming: { sun: '#ffb25c', sunI: 4.2, sky: '#ffd9a0', skyI: 0.25, haze: '#d9c3a0', ground: '#ffffff', soil: '#5a4029', turbidity: 4, rayleigh: 3.5 },
  cold: { sun: '#ffd6b0', sunI: 2.6, sky: '#c9d4e2', skyI: 0.45, haze: '#c9c8c3', ground: '#d9c49c', soil: '#5e4630', turbidity: 10, rayleigh: 1.2 },
}
// Every model, loaded together: plants appear in one go, and nothing re-suspends after the markers mount.
const MODELS = ['corn', 'corn-bean', 'squash', 'tobacco', 'strawberry', 'drying-rack', 'basket', 'maple', 'nut-tree', 'maple-bare', 'nut-tree-bare', 'squash-spirals', 'sap-tub', 'corn-stubble'].map((m) => `/models/${m}.glb`)
MODELS.forEach((url) => useGLTF.preload(url))

function Garden({ season, onSelect }: { season: Season; onSelect: Select }) {
  useGLTF(MODELS)
  return (
    <>
      <Treeline season={season} onSelect={onSelect} />
      <Field season={season} onSelect={onSelect} />
      <Stream onSelect={onSelect} />
    </>
  )
}

// Plain DOM outside the canvas: a drei <Html> fallback unmounts mid-render when loading ends, which React reports as an error.
function Loading() {
  const { active, progress } = useProgress()
  return active ? <p className="loading-models" role="status">Loading the garden… {Math.round(progress)}%</p> : null
}

const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches

export default function Scene({ season, onSelect, onMiss }: { season: Season; onSelect: Select; onMiss: () => void }) {
  const look = LOOK[season]
  return (
    <>
    <Canvas
      shadows="soft"
      onPointerMissed={onMiss}
      dpr={[1, phone ? 1.5 : 2]}
      camera={{ position: [7, 3.2, 9], fov: 40 }}
      // tone mapping happens once, in the post-processing stack below
      gl={{ antialias: false, toneMapping: NoToneMapping }}
    >
      <Sky sunPosition={SUN} turbidity={look.turbidity} rayleigh={look.rayleigh} mieCoefficient={0.01} mieDirectionalG={0.95} />
      <Environment resolution={128} environmentIntensity={0.55}>
        <Sky sunPosition={SUN} turbidity={9} rayleigh={2.5} />
      </Environment>
      <fogExp2 attach="fog" args={[look.haze, 0.011]} />

      <hemisphereLight args={[look.sky, '#3a2a14', look.skyI]} />
      <directionalLight
        position={SUN}
        color={look.sun}
        intensity={look.sunI}
        castShadow
        shadow-mapSize={phone ? [2048, 2048] : [4096, 4096]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-34}
        shadow-camera-right={34}
        shadow-camera-top={34}
        shadow-camera-bottom={-34}
        shadow-camera-far={90}
      />

      <Terrain tint={look.ground} />
      {/* tilled soil under the field, slightly oval so it doesn't read as a tile */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} scale={[1, 0.9, 1]} receiveShadow>
        <circleGeometry args={[6.4, 40]} />
        <meshStandardMaterial color={look.soil} roughness={1} />
      </mesh>

      <Grass count={phone ? 9000 : 28000} tint={look.ground} />
      <Suspense fallback={null}>
        <Garden season={season} onSelect={onSelect} />
      </Suspense>

      <OrbitControls makeDefault target={[0, 1, 0]} minDistance={4} maxDistance={24} maxPolarAngle={1.45} enableDamping />

      <EffectComposer multisampling={0} enableNormalPass={false}>
        <N8AO halfRes aoRadius={1.2} distanceFalloff={0.6} intensity={2.2} quality={phone ? 'performance' : 'medium'} />
        <Bloom mipmapBlur luminanceThreshold={0.75} intensity={0.6} />
        <HueSaturation saturation={0.05} />
        <BrightnessContrast contrast={0.12} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.3} darkness={0.55} />
        <SMAA />
      </EffectComposer>
    </Canvas>
    <Loading />
    </>
  )
}
