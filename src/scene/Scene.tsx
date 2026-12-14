import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Html, OrbitControls, Sky, useGLTF, useProgress } from '@react-three/drei'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { NoToneMapping } from 'three'
import { Field, type Select } from './Field'
import { Grass } from './Grass'
import { Stream } from './Stream'
import { Treeline } from './Treeline'

// Low golden-hour sun to the right and slightly behind the default view: plants get warm side light and long shadows, like the reference image.
const SUN: [number, number, number] = [30, 8, -6]
const HAZE = '#c99a62'
// Every model, loaded together: plants appear in one go, and nothing re-suspends after the markers mount.
const MODELS = ['corn', 'corn-bean', 'squash', 'tobacco', 'strawberry', 'drying-rack', 'basket', 'maple', 'nut-tree'].map((m) => `/models/${m}.glb`)
MODELS.forEach((url) => useGLTF.preload(url))

function Garden({ onSelect }: { onSelect: Select }) {
  useGLTF(MODELS)
  return (
    <>
      <Treeline onSelect={onSelect} />
      <Field onSelect={onSelect} />
      <Stream onSelect={onSelect} />
    </>
  )
}

function Loading() {
  const { progress } = useProgress()
  return <Html center className="loading-models">Loading the garden… {Math.round(progress)}%</Html>
}

const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches

export default function Scene({ onSelect, onMiss }: { onSelect: Select; onMiss: () => void }) {
  return (
    <Canvas
      shadows="soft"
      onPointerMissed={onMiss}
      dpr={[1, phone ? 1.5 : 2]}
      camera={{ position: [7, 3.2, 9], fov: 40 }}
      // tone mapping happens once, in the post-processing stack below
      gl={{ antialias: false, toneMapping: NoToneMapping }}
    >
      <Sky sunPosition={SUN} turbidity={4} rayleigh={3.5} mieCoefficient={0.01} mieDirectionalG={0.95} />
      <Environment resolution={128} environmentIntensity={0.55}>
        <Sky sunPosition={SUN} turbidity={9} rayleigh={2.5} />
      </Environment>
      <fog attach="fog" args={[HAZE, 22, 75]} />

      <hemisphereLight args={['#ffd9a0', '#3a2a14', 0.25]} />
      <directionalLight
        position={SUN}
        color="#ffb25c"
        intensity={4.2}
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

      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color="#5f6a30" roughness={1} />
      </mesh>
      {/* tilled soil under the field, slightly oval so it doesn't read as a tile */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} scale={[1, 0.9, 1]} receiveShadow>
        <circleGeometry args={[6.4, 40]} />
        <meshStandardMaterial color="#5a4029" roughness={1} />
      </mesh>

      <Grass count={phone ? 9000 : 28000} />
      <Suspense fallback={<Loading />}>
        <Garden onSelect={onSelect} />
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
  )
}
