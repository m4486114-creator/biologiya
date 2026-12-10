"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  applyNaturalSelectionState,
  snapshotMaterialOriginals,
} from "@/lib/selectionHighlight";
import { applyPbrMapsToMaterial } from "@/lib/proceduralPbr";
import {
  resolveSkinPart,
  type SkinLayerGroup,
  type SkinPartInfo,
} from "@/data/skin";

export type SkinThicknessPreset = "normal" | "thick" | "thin";

interface FocusedSkinSceneProps {
  skinLayers: Record<SkinLayerGroup, boolean>;
  thicknessPreset: SkinThicknessPreset;
  selectedSkinPart: SkinPartInfo | null;
  onSelectSkinPart: (part: SkinPartInfo | null) => void;
  isPlaying: boolean;
}

export function FocusedSkinScene({
  skinLayers,
  thicknessPreset,
  selectedSkinPart,
  onSelectSkinPart,
  isPlaying,
}: FocusedSkinSceneProps) {
  const gltf = useGLTF("/assets/models/organs/skin_cross_section.glb");
  const groupRef = useRef<THREE.Group>(null);
  const simTimeRef = useRef(0);
  const sweatRefs = useRef<(THREE.Mesh | null)[]>([]);
  const bloodRefs = useRef<(THREE.Mesh | null)[]>([]);
  const nerveRefs = useRef<(THREE.Mesh | null)[]>([]);
  const hairMeshRef = useRef<THREE.Mesh | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { sceneClone, normalizedScale, centerOffset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const cloneMat = (m: THREE.Material) => {
          const cloned = m.clone() as THREE.MeshStandardMaterial;
          if (child.name === "Skin_Dermis") {
            cloned.transparent = true;
            cloned.opacity = 0.72;
            cloned.depthWrite = false;
          } else {
            cloned.transparent = false;
            cloned.opacity = 1.0;
            cloned.depthWrite = true;
          }
          cloned.depthTest = true;
          cloned.side = THREE.FrontSide;
          applyPbrMapsToMaterial(cloned, "organ");
          snapshotMaterialOriginals(cloned);
          return cloned;
        };
        if (Array.isArray(child.material)) {
          child.material = child.material.map(cloneMat);
        } else if (child.material) {
          child.material = cloneMat(child.material);
        }
      }
    });

    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const scale = 1.45 / maxDim;

    return {
      sceneClone: clone,
      normalizedScale: scale,
      centerOffset: new THREE.Vector3(
        -center.x * scale,
        -center.y * scale,
        -center.z * scale,
      ),
    };
  }, [gltf.scene]);

  useEffect(() => {
    let hairObj: THREE.Mesh | null = null;
    sceneClone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.name === "Skin_Hair_Shaft_Root") {
        hairObj = child;
      }
    });
    hairMeshRef.current = hairObj;
  }, [sceneClone]);

  useEffect(() => {
    return () => {
      sceneClone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
      useGLTF.clear("/assets/models/organs/skin_cross_section.glb");
    };
  }, [sceneClone]);

  // Apply layer visibility, thickness preset & highlight state
  useEffect(() => {
    sceneClone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const part = resolveSkinPart(child.name);
      if (part) {
        let vis = skinLayers[part.layerGroup];
        if (part.id === "skin-lucidum" && thicknessPreset === "thin") {
          vis = false;
        }
        child.visible = vis;
      }

      if (part && selectedSkinPart?.id === part.id) {
        applyNaturalSelectionState(child, "selected");
      } else if (part && hoveredId === part.id) {
        applyNaturalSelectionState(child, "hovered");
      } else {
        applyNaturalSelectionState(child, "normal");
      }

      if (child.name === "Skin_Dermis") {
        const mat = child.material as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.opacity = 0.72;
        mat.depthWrite = false;
        mat.needsUpdate = true;
      }

      if (child.name.startsWith("Skin_Epidermis_")) {
        const zScale =
          thicknessPreset === "thick"
            ? 1.35
            : thicknessPreset === "thin"
              ? 0.72
              : 1.0;
        child.scale.set(1, zScale, 1);
      }
    });
  }, [sceneClone, skinLayers, thicknessPreset, selectedSkinPart, hoveredId]);

  useEffect(() => {
    document.body.style.cursor = hoveredId ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredId]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    simTimeRef.current += Math.min(delta, 0.05);
    const t = simTimeRef.current;

    // 1. Hair gentle growth cycle
    if (hairMeshRef.current) {
      const growth = 1 + 0.045 * (0.5 - 0.5 * Math.cos(t * 0.9));
      hairMeshRef.current.scale.set(1, growth, 1);
    }

    // 2. Sweat secretion rising through eccrine duct to skin pore
    sweatRefs.current.forEach((p, idx) => {
      if (!p) return;
      const u = ((t * 0.5 + idx * 0.25) % 1 + 1) % 1;
      p.position.set(0.038, -0.025 + u * 0.125, -0.038);
    });

    // 3. Dermal capillary blood flow
    bloodRefs.current.forEach((p, idx) => {
      if (!p) return;
      const u = ((t * 0.6 + idx * 0.25) % 1 + 1) % 1;
      p.position.set(-0.13 + u * 0.26, -0.052 + Math.sin(u * Math.PI) * 0.095, -0.052);
    });

    // 4. Sensory nerve impulse propagation
    nerveRefs.current.forEach((p, idx) => {
      if (!p) return;
      const u = ((t * 0.7 + idx * 0.33) % 1 + 1) % 1;
      p.position.set(-0.095, 0.055 - u * 0.12, 0.015);
    });
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const part = resolveSkinPart(e.object.name);
    onSelectSkinPart(part);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const part = resolveSkinPart(e.object.name);
    setHoveredId(part ? part.id : null);
  };

  return (
    <group
      ref={groupRef}
      position={[centerOffset.x, centerOffset.y, centerOffset.z]}
      scale={[normalizedScale, normalizedScale, normalizedScale]}
    >
      <primitive
        object={sceneClone}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredId(null)}
      />

      {skinLayers.appendages &&
        [0, 1, 2, 3].map((idx) => (
          <mesh
            key={`sweat-p-${idx}`}
            ref={(el) => {
              sweatRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.0038, 10, 10]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.8}
            />
          </mesh>
        ))}

      {skinLayers.neurovascular &&
        [0, 1, 2, 3].map((idx) => (
          <mesh
            key={`skin-blood-${idx}`}
            ref={(el) => {
              bloodRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial
              color={idx < 2 ? "#ef4444" : "#3b82f6"}
              emissive={idx < 2 ? "#dc2626" : "#2563eb"}
              emissiveIntensity={0.85}
            />
          </mesh>
        ))}

      {skinLayers.neurovascular &&
        [0, 1, 2].map((idx) => (
          <mesh
            key={`skin-nerve-${idx}`}
            ref={(el) => {
              nerveRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#eab308"
              emissiveIntensity={0.95}
            />
          </mesh>
        ))}
    </group>
  );
}

