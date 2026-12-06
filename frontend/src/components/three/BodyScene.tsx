"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { LayerVisibility, Organ } from "@/types/anatomy";

interface BodySceneProps {
  organs: Organ[];
  layers: LayerVisibility;
  selectedOrgan: Organ | null;
  onSelectOrgan: (organ: Organ) => void;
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

function classifyLayer(name: string): keyof LayerVisibility | null {
  if (name.startsWith("Skin_")) return "skin";
  if (name.startsWith("Muscle_")) return "muscles";
  if (name.startsWith("Skeleton_")) return "skeleton";
  if (name.startsWith("Vessel_")) return "vessels";
  if (name.startsWith("Nerve_")) return "nerves";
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
  layers,
  selectedOrgan,
  onSelectOrgan,
}: BodySceneProps) {
  const gltf = useGLTF("/assets/models/human_body.glb");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const organsByMeshId = useMemo(() => {
    const map = new Map<string, Organ>();
    for (const o of organs) {
      map.set(o.meshId, o);
    }
    return map;
  }, [organs]);

  // Clone scene with independent materials so highlights/layer opacity don't mutate shared cache
  const sceneClone = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => m.clone());
        } else if (child.material) {
          child.material = child.material.clone();
        }
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    return clone;
  }, [gltf.scene]);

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
    };
  }, [sceneClone]);

  // Apply layer visibility & organ hover/selected highlight
  useEffect(() => {
    sceneClone.traverse((child) => {
      const layer = classifyLayer(child.name);
      if (layer) {
        child.visible = layers[layer];
      }

      if (child instanceof THREE.Mesh) {
        const owner = resolveOrganFromObject(child, organsByMeshId);
        const mat = child.material as THREE.MeshStandardMaterial | undefined;
        if (mat && "emissive" in mat) {
          if (owner && selectedOrgan?.slug === owner.slug) {
            mat.emissive.setHex(0x38bdf8);
            mat.emissiveIntensity = 0.55;
          } else if (owner && hoveredSlug === owner.slug) {
            mat.emissive.setHex(0xfbbf24);
            mat.emissiveIntensity = 0.4;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0.0;
          }
        }
      }
    });
  }, [sceneClone, layers, hoveredSlug, selectedOrgan, organsByMeshId]);

  useEffect(() => {
    document.body.style.cursor = hoveredSlug ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredSlug]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    const organ = resolveOrganFromObject(e.object, organsByMeshId);
    if (organ) {
      e.stopPropagation();
      onSelectOrgan(organ);
    }
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const organ = resolveOrganFromObject(e.object, organsByMeshId);
    if (organ) {
      e.stopPropagation();
      if (hoveredSlug !== organ.slug) setHoveredSlug(organ.slug);
    } else if (hoveredSlug !== null) {
      setHoveredSlug(null);
    }
  };

  return (
    <group position={[0, -0.88, 0]}>
      <primitive
        object={sceneClone}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredSlug(null)}
      />
    </group>
  );
}

useGLTF.preload("/assets/models/human_body.glb");

