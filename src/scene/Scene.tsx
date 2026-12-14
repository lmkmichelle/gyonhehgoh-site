import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Field } from './Field'

export default function Scene({ onSelect }: { onSelect: (id: string) => void }) {
  return (
    <Canvas shadows camera={{ position: [9, 7, 11], fov: 45 }}>
      <color attach="background" args={['#e9dcbc']} />
      <fog attach="fog" args={['#e9dcbc', 25, 60]} />
      <hemisphereLight args={['#fff4d6', '#6b5a3a', 0.9]} />
      <directionalLight position={[8, 12, 5]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#8a9a52" />
      </mesh>
      {/* tilled soil under the field */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#7a5a3a" />
      </mesh>
      <Field onSelect={onSelect} />
      <OrbitControls makeDefault target={[0, 1, 0]} minDistance={5} maxDistance={30} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  )
}
