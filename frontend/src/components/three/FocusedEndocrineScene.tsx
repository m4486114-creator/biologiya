"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  resolveEndocrineGland,
  type EndocrineGlandInfo,
} from "@/data/endocrine";

interface FocusedEndocrineSceneProps {
  selectedGland: EndocrineGlandInfo | null;
  onSelectGland: (gland: EndocrineGlandInfo | null) => void;
  isPlaying: boolean;
}

const ENDOCRINE_MODEL_URL = "/assets/models/organs/endocrine_system.glb";

// Approximate gland source positions in Three.js Y-up local space (matching Blender Z-up rotated -90° X)
const GLAND_SOURCES: Array<{ id: string; pos: [number, number, number]; targetY: number }> = [
  { id: "endocrine-pituitary", pos: [0, 0.28, 0.02], targetY: 0.04 },
  { id: "endocrine-pineal", pos: [0, 0.31, -0.02], targetY: 0.06 },
  { id: "endocrine-thyroid", pos: [0, 0.11, 0.02], targetY: -0.08 },
  { id: "endocrine-parathyroid", pos: [0.02, 0.11, 0.0], targetY: -0.08 },
  { id: "endocrine-thymus", pos: [0, -0.02, 0.03], targetY: -0.18 },
  { id: "endocrine-adrenal", pos: [0.056, -0.236, -0.016], targetY: -0.34 },
  { id: "endocrine-pancreas-islets", pos: [0.02, -0.24, 0.015], targetY: -0.34 },
];

export function FocusedEndocrineScene({
  selectedGland,
  onSelectGland,
  isPlaying,
}: FocusedEndocrineSceneProps) {
  const gltf = useGLTF(ENDOCRINE_MODEL_URL);
  const groupRef = useRef<THREE.Group>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const hormoneParticleRefs = useRef<(THREE.Mesh | null)[]>([]);

  const { clonedScene, baseScale, offset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const meshes: THREE.Mesh[] = [];

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        meshes.push(mesh);
        const rawMat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
        const clonedMat = Array.isArray(rawMat)
          ? rawMat.map((m) => m.clone())
          : rawMat.clone();
        mesh.material = clonedMat;

        const firstMat = Array.isArray(clonedMat) ? clonedMat[0] : clonedMat;
        if (firstMat) {
          mesh.userData.baseColor = firstMat.color.clone();
          mesh.userData.baseEmissive = firstMat.emissive.clone();
          mesh.userData.baseEmissiveIntensity = firstMat.emissiveIntensity;
        }
      }
    });

    // Compute bounds after -90 deg X rotation
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 1.62 / maxDim;

    return {
      clonedScene: clone,
      baseScale: scale,
      offset: [-center.x * scale, -center.y * scale, -center.z * scale] as [
        number,
        number,
        number,
      ],
      meshes,
    };
  }, [gltf.scene]);

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!mat || !(mat instanceof THREE.MeshStandardMaterial)) return;

      if (mesh.name.startsWith("Ref_")) {
        mat.transparent = true;
        mat.depthWrite = false;
        return;
      }

      const baseColor = mesh.userData.baseColor as THREE.Color | undefined;
      const baseEmissive = mesh.userData.baseEmissive as THREE.Color | undefined;
      const baseEmissiveInt = (mesh.userData.baseEmissiveIntensity as number) ?? 0;

      const gland = resolveEndocrineGland(mesh.name);
      const isSelected = Boolean(selectedGland && gland && gland.id === selectedGland.id);

      if (baseColor) {
        if (isSelected) {
          // Subtle darker natural shade + soft highlight on selected gland
          mat.color.copy(baseColor).multiplyScalar(0.68);
        } else {
          mat.color.copy(baseColor);
        }
      }
      if (baseEmissive) {
        if (isSelected) {
          mat.emissive.set("#fbbf24");
          mat.emissiveIntensity = 0.28;
        } else {
          mat.emissive.copy(baseEmissive);
          mat.emissiveIntensity = baseEmissiveInt;
        }
      }
      mat.needsUpdate = true;
    });
  }, [clonedScene, selectedGland]);

  useFrame((state) => {
    if (!isPlaying) return;
    const t = state.clock.getElapsedTime();
    hormoneParticleRefs.current.forEach((p, idx) => {
      if (!p) return;
      const src = GLAND_SOURCES[idx % GLAND_SOURCES.length];
      const phase = ((t * 0.42 + idx * 0.14) % 1 + 1) % 1;
      const active =
        !selectedGland || selectedGland.id === src.id;
      p.visible = active;
      if (!active) return;

      const x = THREE.MathUtils.lerp(src.pos[0], 0.0, phase * 0.75);
      const y = THREE.MathUtils.lerp(src.pos[1], src.targetY, phase);
      const z = THREE.MathUtils.lerp(src.pos[2], 0.0, phase * 0.6);
      p.position.set(x, y, z);
      const s = 0.75 + 0.35 * Math.sin(phase * Math.PI);
      p.scale.setScalar(s);
    });
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (pointerDownPos.current) {
      const dx = e.clientX - pointerDownPos.current.x;
      const dy = e.clientY - pointerDownPos.current.y;
      if (Math.hypot(dx, dy) > 5) return;
    }
    const obj = e.object;
    if (!obj || obj.name.startsWith("Ref_")) return;
    const gland = resolveEndocrineGland(obj.name);
    if (gland) {
      onSelectGland(gland);
    }
  };

  return (
    <group ref={groupRef}>
      <group position={offset} scale={baseScale}>
        <primitive
          object={clonedScene}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
        />
      </group>

      {GLAND_SOURCES.map((src, idx) => (
        <mesh
          key={src.id}
          ref={(el) => {
            hormoneParticleRefs.current[idx] = el;
          }}
          position={src.pos}
        >
          <sphereGeometry args={[0.012, 10, 10]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.85}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

useGLTF.preload(ENDOCRINE_MODEL_URL);

