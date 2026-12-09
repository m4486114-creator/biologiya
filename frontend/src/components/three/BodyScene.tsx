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
      const name = curr.name;
      const side = name.includes("_L")
        ? "chap"
        : name.includes("_R")
          ? "o‘ng"
          : null;

      // Exact slug/alias mapping for sculpted skeleton meshes
      const aliasSlug =
        name.startsWith("Skeleton_Scapula_L")
          ? "scapula-left"
          : name.startsWith("Skeleton_Scapula_R")
            ? "scapula-right"
            : name.startsWith("Skeleton_Patella_L")
              ? "patella-left"
              : name.startsWith("Skeleton_Patella_R")
                ? "patella-right"
                : name.startsWith("Skeleton_Hand_L")
                  ? "metacarpal-1-left"
                  : name.startsWith("Skeleton_Hand_R")
                    ? "metacarpal-1-right"
                    : name.startsWith("Skeleton_Foot_L")
                      ? "metatarsal-1-left"
                      : name.startsWith("Skeleton_Foot_R")
                        ? "metatarsal-1-right"
                        : name === "Skeleton_Sacrum"
                          ? "sacrum"
                          : name === "Skeleton_Teeth"
                            ? "maxilla-left"
                            : null;
      if (aliasSlug) {
        const aliased = bones.find((b) => b.slug === aliasSlug);
        if (aliased) return aliased;
      }

      // Rib side + number matching: Skeleton_Rib_L_5 -> rib-5-left / Skeleton_Rib_5
      const ribMatch = name.match(/^Skeleton_Rib_([LR])_(\d+)$/);
      if (ribMatch) {
        const ribNum = ribMatch[2];
        const ribSide = ribMatch[1] === "L" ? "left" : "right";
        const ribBone =
          bones.find((b) => b.slug === `rib-${ribNum}-${ribSide}`) ??
          bones.find((b) => b.meshId === `Skeleton_Rib_${ribNum}`);
        if (ribBone) return ribBone;
      }

      const exact = bones.find(
        (b) =>
          name.startsWith(b.meshId) &&
          (!side || b.side.toLowerCase().includes(side)),
      );
      if (exact) return exact;

      const anyExact = bones.find((b) => name.startsWith(b.meshId));
      if (anyExact) return anyExact;

      const prefix = name.split("_").slice(0, 2).join("_");
      const byPrefix = bones.find(
        (b) =>
          b.meshId.startsWith(prefix) &&
          (!side || b.side.toLowerCase().includes(side)),
      );
      if (byPrefix) return byPrefix;
      const anyPrefix = bones.find((b) => b.meshId.startsWith(prefix));
      if (anyPrefix) return anyPrefix;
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
  const bloodFlowRefs = useRef<(THREE.Mesh | null)[]>([]);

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
              applyPbrMapsToMaterial(cloned, "bone");
            } else if (child.name.startsWith("Muscle_")) {
              cloned.roughness = 0.48;
              cloned.metalness = 0.02;
              applyPbrMapsToMaterial(cloned, "muscle");
            } else if (classifyLayer(child.name) === "organs") {
              cloned.roughness = 0.36;
              cloned.metalness = 0.03;
              applyPbrMapsToMaterial(cloned, "organ");
            }
          }
          snapshotMaterialOriginals(cloned);
          return cloned;
        };

        if (Array.isArray(child.material)) {
          child.material = child.material.map(cloneMat);
        } else if (child.material) {
          child.material = cloneMat(child.material);
        }
        child.castShadow = false;
        child.receiveShadow = false;
        child.frustumCulled = false;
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
        if (child.name.startsWith("Skin_")) return;
        const ownerOrgan = resolveOrganFromObject(child, organsByMeshId);
        if (ownerOrgan && selectedOrgan?.slug === ownerOrgan.slug) {
          applyNaturalSelectionState(child, "selected");
        } else if (selectedBone && child.name.startsWith(selectedBone.meshId)) {
          applyNaturalSelectionState(child, "selected");
        } else if (ownerOrgan && hoveredName === ownerOrgan.slug) {
          applyNaturalSelectionState(child, "hovered");
        } else if (hoveredName && child.name === hoveredName) {
          applyNaturalSelectionState(child, "hovered");
        } else {
          applyNaturalSelectionState(child, "normal");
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

  // Subtle biological animations on full body (heartbeat, breathing, blood flow)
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
    if (layers.vessels) {
      // Arterial (0-3: heart -> carotid/aorta/legs) & Venous (4-7: legs/head -> heart)
      bloodFlowRefs.current.forEach((mesh, idx) => {
        if (!mesh) return;
        const phase = (t * 0.42 + idx * 0.23) % 1;
        if (idx < 2) {
          // Ascending carotid arteries (left/right)
          const sideX = idx === 0 ? -0.028 : 0.028;
          mesh.position.set(sideX, 1.27 + phase * 0.25, 0.015);
        } else if (idx < 4) {
          // Descending aorta -> iliac/femoral arteries
          const sideX = idx === 2 ? -0.045 * phase : 0.045 * phase;
          mesh.position.set(sideX, 1.24 - phase * 0.72, 0.012);
        } else if (idx < 6) {
          // Venous return from lower body -> inferior vena cava -> heart
          const sideX = idx === 4 ? -0.055 * (1 - phase) : 0.055 * (1 - phase);
          mesh.position.set(sideX + 0.015, 0.52 + phase * 0.72, 0.008);
        } else {
          // Venous return from head -> jugular -> heart
          const sideX = idx === 6 ? -0.036 : 0.036;
          mesh.position.set(sideX, 1.52 - phase * 0.25, 0.01);
        }
        const pulse = 0.85 + 0.25 * Math.sin(t * 4.2 + idx);
        mesh.scale.setScalar(pulse);
      });
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    // Prevent accidental selection when dragging to rotate/zoom on touchscreens & boards
    if (e.delta > 6) return;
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
      <group visible={layers.vessels}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const isArterial = idx < 4;
          return (
            <mesh
              key={idx}
              ref={(el) => {
                bloodFlowRefs.current[idx] = el;
              }}
              position={[0, 1.24, 0.015]}
            >
              <sphereGeometry args={[0.0085, 10, 10]} />
              <meshStandardMaterial
                color={isArterial ? "#ef4444" : "#38bdf8"}
                emissive={isArterial ? "#dc2626" : "#0284c7"}
                emissiveIntensity={1.15}
                roughness={0.25}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

useGLTF.preload("/assets/models/human_body.glb");
