import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Environment, MeshTransmissionMaterial } from "@react-three/drei";
import * as THREE from "three";

function Capsule({ position, color, rotation = [0, 0, 0] }: { position: [number, number, number]; color: string; rotation?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.4;
  });
  return (
    <Float speed={2} rotationIntensity={0.6} floatIntensity={1.2}>
      <group ref={ref} position={position} rotation={rotation}>
        <mesh position={[0, 0.35, 0]}>
          <capsuleGeometry args={[0.45, 0.7, 16, 32]} />
          <meshStandardMaterial color={color} roughness={0.25} metalness={0.1} />
        </mesh>
        <mesh position={[0, -0.35, 0]}>
          <capsuleGeometry args={[0.451, 0.7, 16, 32]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} metalness={0.05} />
        </mesh>
      </group>
    </Float>
  );
}

function Pill({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={1.6} rotationIntensity={1} floatIntensity={1.5}>
      <mesh position={position} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 0.22, 48]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} />
      </mesh>
    </Float>
  );
}

function Molecule({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.3; });
  const nodes: [number, number, number][] = [
    [0, 0, 0], [1, 0.6, 0], [-1, 0.6, 0], [0, -0.9, 0.4], [0.6, 0.2, 1],
  ];
  return (
    <Float speed={1} rotationIntensity={0.4} floatIntensity={0.8}>
      <group ref={ref} position={position}>
        {nodes.map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.22, 32, 32]} />
            <meshStandardMaterial color={i % 2 ? "#3BB6A8" : "#4A9BE8"} roughness={0.2} metalness={0.4} />
          </mesh>
        ))}
        {nodes.slice(1).map((p, i) => {
          const start = new THREE.Vector3(0, 0, 0);
          const end = new THREE.Vector3(...p);
          const mid = start.clone().add(end).multiplyScalar(0.5);
          const len = start.distanceTo(end);
          const dir = end.clone().sub(start).normalize();
          const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          return (
            <mesh key={`b${i}`} position={mid.toArray()} quaternion={quat}>
              <cylinderGeometry args={[0.05, 0.05, len, 12]} />
              <meshStandardMaterial color="#cfd8e3" />
            </mesh>
          );
        })}
      </group>
    </Float>
  );
}

function GlassSphere({ position }: { position: [number, number, number] }) {
  return (
    <Float speed={1.2} floatIntensity={1.4}>
      <mesh position={position}>
        <sphereGeometry args={[0.7, 64, 64]} />
        <MeshTransmissionMaterial thickness={0.6} roughness={0.05} transmission={1} ior={1.3} chromaticAberration={0.05} backside />
      </mesh>
    </Float>
  );
}

export function Scene3D() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="absolute inset-0" aria-hidden />;
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]} className="!absolute inset-0">
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={1.1} />
      <directionalLight position={[-5, -2, -3]} intensity={0.4} color="#7dd3c0" />
      <Capsule position={[-2.4, 0.6, 0]} color="#3BB6A8" />
      <Capsule position={[2.6, -0.4, -1]} color="#4A9BE8" rotation={[0, 0, Math.PI / 4]} />
      <Pill position={[1.4, 1.3, 0.5]} />
      <Pill position={[-1.6, -1.2, 0.8]} />
      <Molecule position={[0, 0.2, -0.5]} />
      <GlassSphere position={[2.2, 1.4, -0.5]} />
      <Environment preset="city" />
    </Canvas>
  );
}

export default Scene3D;
