"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Bone, LayerVisibility, Organ } from "@/types/anatomy";

interface BodySceneProps {
  organs: Organ[];
  bones: Bone[];
  layers: LayerVisibility;
  selectedOrgan: Organ | null;
  selectedBone: Bone | null;
  onSelectOrgan: (organ: Organ) => void;
  onSelectBone: (bone: Bone) => void;
  isAnimationPlaying: boolean;
  skinSolid?: boolean;
}

function resolveOrganFromObject(
  obj: THREE.Object3D | null,
  organsByMeshId: Map<string, Organ>,
): Organ | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.name && organsByMeshId.has(curr.name)) {
      return organsByMeshId.get(curr.name) ?? null;
    }
    curr = curr.parent;
  }
  return null;
}

function resolveBoneFromObject(
  obj: THREE.Object3D | null,
  bones: Bone[],
): Bone | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.name && curr.name.startsWith("Skeleton_")) {
      const exact = bones.find((b) => curr!.name.startsWith(b.meshId));
      if (exact) return exact;
      const prefix = curr.name.split("_").slice(0, 2).join("_");
      const byPrefix = bones.find((b) => b.meshId.startsWith(prefix));
      if (byPrefix) return byPrefix;
    }
    curr = curr.parent;
  }
  return null;
}

function classifyLayer(name: string): keyof LayerVisibility | null {
  if (name.startsWith("Skin_")) return "skin";
  if (name.startsWith("Muscle_")) return "muscles";
  if (name.startsWith("Skeleton_")) return "skeleton";
  if (name.startsWith("Vessel_")) return "vessels";
  if (name.startsWith("Nerve_")) return "nerves";
  if (name.startsWith("Lymph_")) return "lymph";
  if (
    name.startsWith("Organ_") ||
    name.startsWith("Brain_") ||
    name.startsWith("Heart_") ||
    name.startsWith("Lungs_") ||
    name.startsWith("Liver_") ||
    name.startsWith("Stomach_") ||
    name.startsWith("Kidney_") ||
    name.startsWith("SmallIntestine_") ||
    name.startsWith("LargeIntestine_") ||
    name.startsWith("Pancreas_") ||
    name.startsWith("Spleen_") ||
    name.startsWith("Esophagus_") ||
    name.startsWith("Bladder_") ||
    name.startsWith("Thyroid_")
  ) {
    return "organs";
  }
  return null;
}

export function BodyScene({
  organs,
  bones,
  layers,
  selectedOrgan,
  selectedBone,
  onSelectOrgan,
  onSelectBone,
  isAnimationPlaying,
  skinSolid = false,
}: BodySceneProps) {
  const gltf = useGLTF("/assets/models/human_body.glb");
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const animRefs = useRef<{
    heart: THREE.Object3D | null;
    lungs: THREE.Object3D | null;
    nerves: THREE.Mesh[];
  }>({ heart: null, lungs: null, nerves: [] });

  const organsByMeshId = useMemo(() => {
    const map = new Map<string, Organ>();
    for (const o of organs) {
      map.set(o.meshId, o);
    }
    return map;
  }, [organs]);

  const sceneClone = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const cloneMat = (m: THREE.Material) => {
          const cloned = m.clone() as THREE.MeshStandardMaterial;
          if (child.name.startsWith("Skin_")) {
            cloned.color.setHex(0xe8b496);
            cloned.transparent = true;
            cloned.opacity = 0.36;
            cloned.depthWrite = false;
            cloned.depthTest = true;
            cloned.side = THREE.FrontSide;
            cloned.roughness = 0.56;
            cloned.metalness = 0.02;
            child.renderOrder = 10;
          } else {
            cloned.transparent = false;
            cloned.opacity = 1.0;
            cloned.depthWrite = true;
            cloned.depthTest = true;
            cloned.side = THREE.FrontSide;
            child.renderOrder = 0;
            if (child.name.startsWith("Skeleton_")) {
              cloned.roughness = 0.56;
              cloned.metalness = 0.03;
            } else if (
              child.name.startsWith("Organ_") ||
              child.name.startsWith("Heart_") ||
              child.name.startsWith("Liver_") ||
              child.name.startsWith("Stomach_")
            ) {
              cloned.roughness = 0.32;
              cloned.metalness = 0.05;
            }
          }
          return cloned;
        };

        if (Array.isArray(child.material)) {
          child.material = child.material.map(cloneMat);
        } else if (child.material) {
          child.material = cloneMat(child.material);
        }
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    return clone;
  }, [gltf.scene]);

  useEffect(() => {
    let heartObj: THREE.Object3D | null = null;
    let lungsObj: THREE.Object3D | null = null;
    const nerveMeshes: THREE.Mesh[] = [];
    sceneClone.traverse((child) => {
      if (child.name === "Organ_Heart") heartObj = child;
      if (child.name === "Organ_Lungs") lungsObj = child;
      if (child instanceof THREE.Mesh && child.name.startsWith("Nerve_")) {
        nerveMeshes.push(child);
      }
    });
    animRefs.current = { heart: heartObj, lungs: lungsObj, nerves: nerveMeshes };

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
    };
  }, [sceneClone]);

  // Update skin opacity/solid mode dynamically without re-cloning
  useEffect(() => {
    sceneClone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.name.startsWith("Skin_")) {
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const m of mats) {
          const mat = m as THREE.MeshStandardMaterial | undefined;
          if (mat) {
            mat.color.setHex(0xe8b496);
            mat.transparent = !skinSolid;
            mat.opacity = skinSolid ? 0.96 : 0.36;
            mat.depthWrite = skinSolid;
            mat.needsUpdate = true;
          }
        }
      }
    });
  }, [sceneClone, skinSolid]);

  // Apply layer visibility & hover/selection highlight
  useEffect(() => {
    sceneClone.traverse((child) => {
      const layer = classifyLayer(child.name);
      if (layer) {
        child.visible = layers[layer];
      }

      if (child instanceof THREE.Mesh) {
        const ownerOrgan = resolveOrganFromObject(child, organsByMeshId);
        const mat = child.material as THREE.MeshStandardMaterial | undefined;
        if (mat && "emissive" in mat) {
          if (ownerOrgan && selectedOrgan?.slug === ownerOrgan.slug) {
            mat.emissive.setHex(0x14f1d9);
            mat.emissiveIntensity = 0.55;
          } else if (
            selectedBone &&
            child.name.startsWith(selectedBone.meshId)
          ) {
            mat.emissive.setHex(0x14f1d9);
            mat.emissiveIntensity = 0.6;
          } else if (ownerOrgan && hoveredName === ownerOrgan.slug) {
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.45;
          } else if (hoveredName && child.name === hoveredName) {
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.4;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0.0;
          }
        }
      }
    });
  }, [
    sceneClone,
    layers,
    hoveredName,
    selectedOrgan,
    selectedBone,
    organsByMeshId,
  ]);

  useEffect(() => {
    document.body.style.cursor = hoveredName ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredName]);

  // Subtle biological animations on full body (heartbeat, breathing, nerve impulse)
  useFrame(({ clock }) => {
    if (!isAnimationPlaying) return;
    const t = clock.getElapsedTime();
    if (animRefs.current.heart) {
      const beat = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 4);
      animRefs.current.heart.scale.setScalar(beat);
    }
    if (animRefs.current.lungs) {
      const breath = 1 + 0.035 * Math.sin(t * 1.6);
      animRefs.current.lungs.scale.set(breath, 1 + 0.02 * Math.sin(t * 1.6), breath);
    }
    if (layers.nerves && animRefs.current.nerves.length > 0) {
      const lum = 0.20 + 0.05 * Math.sin(t * 2.0);
      for (const m of animRefs.current.nerves) {
        if (hoveredName !== m.name && !Array.isArray(m.material)) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if ("emissive" in mat) {
            mat.emissive.setHSL(0.13, 0.85, lum);
          }
        }
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    const organ = resolveOrganFromObject(e.object, organsByMeshId);
    if (organ) {
      e.stopPropagation();
      onSelectOrgan(organ);
      return;
    }
    const bone = resolveBoneFromObject(e.object, bones);
    if (bone) {
      e.stopPropagation();
      onSelectBone(bone);
    }
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const organ = resolveOrganFromObject(e.object, organsByMeshId);
    if (organ) {
      e.stopPropagation();
      if (hoveredName !== organ.slug) setHoveredName(organ.slug);
      return;
    }
    if (e.object.name.startsWith("Skeleton_")) {
      e.stopPropagation();
      if (hoveredName !== e.object.name) setHoveredName(e.object.name);
      return;
    }
    if (hoveredName !== null) setHoveredName(null);
  };

  return (
    <group position={[0, -0.88, 0]}>
      <primitive
        object={sceneClone}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredName(null)}
      />
    </group>
  );
}

useGLTF.preload("/assets/models/human_body.glb");
