"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  applyNaturalSelectionState,
  snapshotMaterialOriginals,
} from "@/lib/selectionHighlight";
import { matchesBoneMesh, resolveSkullMeshSlug } from "@/lib/boneMatching";
import { applyPbrMapsToMaterial } from "@/lib/proceduralPbr";
import {
  matchesMuscleMesh,
  resolveMuscleFromObjectName,
  type MuscleAnimationMode,
  type MuscleInfo,
} from "@/data/muscles";
import { resolveNervousPart, type NervousPartInfo } from "@/data/nervous";
import { resolveVessel, type VesselInfo } from "@/data/circulatory";
import type { Bone, LayerVisibility, Organ } from "@/types/anatomy";

export type VesselFilter = "all" | "arteries" | "veins";

interface BodySceneProps {
  organs: Organ[];
  bones: Bone[];
  layers: LayerVisibility;
  selectedOrgan: Organ | null;
  selectedBone: Bone | null;
  selectedMuscle: MuscleInfo | null;
  selectedNervous?: NervousPartInfo | null;
  selectedVessel?: VesselInfo | null;
  vesselFilter?: VesselFilter;
  muscleGroupFilter?: string;
  isolateSelectedMuscle?: boolean;
  muscleAnimMode?: MuscleAnimationMode;
  onSelectOrgan: (organ: Organ) => void;
  onSelectBone: (bone: Bone) => void;
  onSelectMuscle: (muscle: MuscleInfo) => void;
  onSelectNervous?: (part: NervousPartInfo) => void;
  onSelectVessel?: (vessel: VesselInfo) => void;
  onBoneFocusBox?: (target: [number, number, number], distance: number) => void;
  onMuscleFocusBox?: (target: [number, number, number], distance: number) => void;
  onNervousFocusBox?: (target: [number, number, number], distance: number) => void;
  onVesselFocusBox?: (target: [number, number, number], distance: number) => void;
  isAnimationPlaying: boolean;
  skinSolid?: boolean;
}

function resolveOrganFromObject(
  obj: THREE.Object3D | null,
  organsByMeshId: Map<string, Organ>,
): Organ | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.name) {
      if (organsByMeshId.has(curr.name)) {
        return organsByMeshId.get(curr.name) ?? null;
      }
      if (curr.name.startsWith("Heart_")) {
        return organsByMeshId.get("Organ_Heart") ?? null;
      }
      if (curr.name.startsWith("Lungs_") || curr.name.startsWith("Resp_")) {
        return organsByMeshId.get("Organ_Lungs") ?? null;
      }
      if (curr.name.startsWith("Brain_")) {
        return organsByMeshId.get("Organ_Brain") ?? null;
      }
      if (curr.name.startsWith("Esophagus_")) {
        return organsByMeshId.get("Organ_Esophagus") ?? null;
      }
      if (curr.name.startsWith("Stomach_")) {
        return organsByMeshId.get("Organ_Stomach") ?? null;
      }
      if (curr.name.startsWith("Liver_")) {
        return organsByMeshId.get("Organ_Liver") ?? null;
      }
      if (curr.name.startsWith("Pancreas_")) {
        return organsByMeshId.get("Organ_Pancreas") ?? null;
      }
      if (curr.name.startsWith("SmallIntestine_")) {
        return organsByMeshId.get("Organ_SmallIntestine") ?? null;
      }
      if (curr.name.startsWith("LargeIntestine_")) {
        return organsByMeshId.get("Organ_LargeIntestine") ?? null;
      }
      if (curr.name.startsWith("Kidney_") || curr.name.startsWith("Urinary_")) {
        return organsByMeshId.get("Organ_Kidneys") ?? null;
      }
      if (curr.name.startsWith("Bladder_")) {
        return organsByMeshId.get("Organ_Bladder") ?? null;
      }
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
      const skullSlug = resolveSkullMeshSlug(name);
      if (skullSlug) {
        const foundSkull = bones.find((b) => b.slug === skullSlug);
        if (foundSkull) return foundSkull;
      }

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
                          : name.startsWith("Skeleton_Teeth_Upper")
                            ? "maxilla-left"
                            : name.startsWith("Skeleton_Teeth_Lower")
                              ? "mandible"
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
  selectedMuscle,
  selectedNervous = null,
  selectedVessel = null,
  vesselFilter = "all",
  muscleGroupFilter = "all",
  isolateSelectedMuscle = false,
  muscleAnimMode = "idle",
  onSelectOrgan,
  onSelectBone,
  onSelectMuscle,
  onSelectNervous,
  onSelectVessel,
  onBoneFocusBox,
  onMuscleFocusBox,
  onNervousFocusBox,
  onVesselFocusBox,
  isAnimationPlaying,
  skinSolid = false,
}: BodySceneProps) {
  const gltf = useGLTF("/assets/models/human_body.glb");
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const animRefs = useRef<{
    heart: THREE.Object3D | null;
    lungs: THREE.Object3D | null;
    diaphragm: THREE.Mesh | null;
    diaphragmRestY: number;
    nerves: THREE.Mesh[];
  }>({ heart: null, lungs: null, diaphragm: null, diaphragmRestY: 0, nerves: [] });
  const bloodFlowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const nervePulseRefs = useRef<(THREE.Mesh | null)[]>([]);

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
            if (child.name.startsWith("Skeleton_Teeth")) {
              cloned.roughness = 0.28;
              cloned.metalness = 0.02;
            } else if (child.name.startsWith("Skeleton_")) {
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
    let diaphragmObj: THREE.Mesh | null = null;
    let diaphragmRestY = 0;
    const nerveMeshes: THREE.Mesh[] = [];
    sceneClone.traverse((child) => {
      if (child.name === "Organ_Heart") heartObj = child;
      if (child.name === "Organ_Lungs") lungsObj = child;
      if (child instanceof THREE.Mesh && child.name === "Resp_Diaphragm") {
        diaphragmObj = child;
        diaphragmRestY = child.position.y;
      }
      if (child instanceof THREE.Mesh && child.name.startsWith("Nerve_")) {
        nerveMeshes.push(child);
      }
    });
    animRefs.current = {
      heart: heartObj,
      lungs: lungsObj,
      diaphragm: diaphragmObj,
      diaphragmRestY,
      nerves: nerveMeshes,
    };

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
    const boneBox = new THREE.Box3();
    let hasBoneBox = false;
    const muscleBox = new THREE.Box3();
    let hasMuscleBox = false;
    const nerveBox = new THREE.Box3();
    let hasNerveBox = false;
    const vesselBox = new THREE.Box3();
    let hasVesselBox = false;
    sceneClone.updateMatrixWorld(true);

    sceneClone.traverse((child) => {
      const layer = classifyLayer(child.name);
      if (layer) {
        let vis = layers[layer];
        if (vis && layer === "muscles" && child.name.startsWith("Muscle_")) {
          if (isolateSelectedMuscle && selectedMuscle) {
            vis = matchesMuscleMesh(child.name, selectedMuscle);
          } else if (muscleGroupFilter && muscleGroupFilter !== "all") {
            const mInfo = resolveMuscleFromObjectName(child.name);
            vis = mInfo ? mInfo.groupSlug === muscleGroupFilter : true;
          }
        } else if (vis && layer === "vessels" && child.name.startsWith("Vessel_")) {
          if (vesselFilter === "arteries") {
            vis = child.name.startsWith("Vessel_Art_");
          } else if (vesselFilter === "veins") {
            vis = child.name.startsWith("Vessel_Vein_");
          }
        }
        child.visible = vis;
      }

      if (child instanceof THREE.Mesh) {
        if (child.name.startsWith("Skin_")) return;
        const ownerOrgan = resolveOrganFromObject(child, organsByMeshId);
        if (ownerOrgan && selectedOrgan?.slug === ownerOrgan.slug) {
          applyNaturalSelectionState(child, "selected");
        } else if (selectedBone && matchesBoneMesh(child.name, selectedBone)) {
          applyNaturalSelectionState(child, "selected");
          boneBox.expandByObject(child);
          hasBoneBox = true;
        } else if (selectedMuscle && matchesMuscleMesh(child.name, selectedMuscle)) {
          applyNaturalSelectionState(child, "selected");
          muscleBox.expandByObject(child);
          hasMuscleBox = true;
        } else if (
          selectedNervous &&
          (child.name === selectedNervous.meshPrefix ||
            child.name.startsWith(selectedNervous.meshPrefix))
        ) {
          applyNaturalSelectionState(child, "selected");
          nerveBox.expandByObject(child);
          hasNerveBox = true;
        } else if (
          selectedVessel &&
          (child.name === selectedVessel.meshPrefix ||
            child.name.startsWith(selectedVessel.meshPrefix))
        ) {
          applyNaturalSelectionState(child, "selected");
          vesselBox.expandByObject(child);
          hasVesselBox = true;
        } else if (ownerOrgan && hoveredName === ownerOrgan.slug) {
          applyNaturalSelectionState(child, "hovered");
        } else if (hoveredName && child.name === hoveredName) {
          applyNaturalSelectionState(child, "hovered");
        } else {
          applyNaturalSelectionState(child, "normal");
        }
      }
    });

    if (selectedBone && hasBoneBox && onBoneFocusBox) {
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      boneBox.getCenter(center);
      boneBox.getSize(size);
      // BodyScene root group has position [0, -0.88, 0]
      center.y -= 0.88;
      const radius = Math.max(size.x, size.y, size.z, 0.06);
      const distance = THREE.MathUtils.clamp(radius * 2.8, 0.42, 1.35);
      onBoneFocusBox([center.x, center.y, center.z], distance);
    }

    if (selectedMuscle && hasMuscleBox && onMuscleFocusBox) {
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      muscleBox.getCenter(center);
      muscleBox.getSize(size);
      center.y -= 0.88;
      const radius = Math.max(size.x, size.y, size.z, 0.08);
      const distance = THREE.MathUtils.clamp(radius * 2.8, 0.45, 1.4);
      onMuscleFocusBox([center.x, center.y, center.z], distance);
    }

    if (selectedNervous && hasNerveBox && onNervousFocusBox) {
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      nerveBox.getCenter(center);
      nerveBox.getSize(size);
      center.y -= 0.88;
      const radius = Math.max(size.x, size.y, size.z, 0.08);
      const distance = THREE.MathUtils.clamp(radius * 2.8, 0.45, 1.45);
      onNervousFocusBox([center.x, center.y, center.z], distance);
    }

    if (selectedVessel && hasVesselBox && onVesselFocusBox) {
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      vesselBox.getCenter(center);
      vesselBox.getSize(size);
      center.y -= 0.88;
      const radius = Math.max(size.x, size.y, size.z, 0.08);
      const distance = THREE.MathUtils.clamp(radius * 2.8, 0.45, 1.45);
      onVesselFocusBox([center.x, center.y, center.z], distance);
    }
  }, [
    sceneClone,
    layers,
    hoveredName,
    selectedOrgan,
    selectedBone,
    selectedMuscle,
    selectedNervous,
    selectedVessel,
    vesselFilter,
    muscleGroupFilter,
    isolateSelectedMuscle,
    organsByMeshId,
    onBoneFocusBox,
    onMuscleFocusBox,
    onNervousFocusBox,
    onVesselFocusBox,
  ]);

  useEffect(() => {
    document.body.style.cursor = hoveredName ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredName]);

  // Cache only meshes that participate in joint animations + reset cleanly on idle
  const movableMeshes = useMemo(() => {
    const list: THREE.Mesh[] = [];
    sceneClone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.userData.__restPos = child.position.clone();
      child.userData.__restQuat = child.quaternion.clone();
      child.userData.__restScale = child.scale.clone();
      const n = child.name;
      if (
        n.startsWith("Skeleton_") ||
        n.startsWith("Muscle_")
      ) {
        list.push(child);
      }
    });
    return list;
  }, [sceneClone]);

  useEffect(() => {
    if (muscleAnimMode === "idle" || !isAnimationPlaying) {
      for (const child of movableMeshes) {
        if (child.userData.__restPos) {
          child.position.copy(child.userData.__restPos as THREE.Vector3);
          child.quaternion.copy(child.userData.__restQuat as THREE.Quaternion);
          child.scale.copy(child.userData.__restScale as THREE.Vector3);
        }
      }
    }
  }, [movableMeshes, muscleAnimMode, isAnimationPlaying]);

  const tmpAnim = useMemo(
    () => ({
      quat: new THREE.Quaternion(),
      axis: new THREE.Vector3(),
      pivot: new THREE.Vector3(),
    }),
    [],
  );

  // Subtle biological & educational joint movement animations
  useFrame(({ clock }) => {
    if (!isAnimationPlaying) return;
    const t = clock.getElapsedTime();

    if (muscleAnimMode !== "idle") {
      const phase = 0.5 - 0.5 * Math.cos(t * 2.2);
      const altPhase = Math.sin(t * 2.0);
      const { quat: tmpQuat, axis: tmpAxis, pivot: tmpPivot } = tmpAnim;

      for (const child of movableMeshes) {
        const restPos = child.userData.__restPos as THREE.Vector3;
        const restQuat = child.userData.__restQuat as THREE.Quaternion;
        const restScale = child.userData.__restScale as THREE.Vector3;
        child.position.copy(restPos);
        child.quaternion.copy(restQuat);
        child.scale.copy(restScale);

        const name = child.name;
        const applyPivot = (
          px: number,
          py: number,
          pz: number,
          ax: number,
          ay: number,
          az: number,
          angle: number,
        ) => {
          tmpPivot.set(px, py, pz);
          tmpAxis.set(ax, ay, az).normalize();
          tmpQuat.setFromAxisAngle(tmpAxis, angle);
          child.position
            .copy(restPos)
            .sub(tmpPivot)
            .applyQuaternion(tmpQuat)
            .add(tmpPivot);
          child.quaternion.copy(tmpQuat).multiply(restQuat);
        };

        if (muscleAnimMode === "arm-flex") {
          if (
            name.includes("Forearm_L") ||
            name.includes("Hand_L") ||
            (name.startsWith("Muscle_Forearm_") && name.endsWith("_L")) ||
            (name.startsWith("Muscle_Hand_") && name.endsWith("_L"))
          ) {
            applyPivot(0.238, 1.11, 0, 1, 0, 0, -phase * 0.95);
          } else if (
            name.includes("Forearm_R") ||
            name.includes("Hand_R") ||
            (name.startsWith("Muscle_Forearm_") && name.endsWith("_R")) ||
            (name.startsWith("Muscle_Hand_") && name.endsWith("_R"))
          ) {
            applyPivot(-0.238, 1.11, 0, 1, 0, 0, -phase * 0.95);
          } else if (name.startsWith("Muscle_Arm_Biceps")) {
            child.scale.set(
              1 + phase * 0.14,
              1 - phase * 0.04,
              1 + phase * 0.14,
            );
          }
        } else if (muscleAnimMode === "shoulder-abduct") {
          const isLeftArm =
            name.endsWith("_L") &&
            (name.includes("Humerus") ||
              name.includes("Forearm") ||
              name.includes("Hand") ||
              name.startsWith("Muscle_Arm_") ||
              name.startsWith("Muscle_Forearm_") ||
              name.startsWith("Muscle_Hand_"));
          const isRightArm =
            name.endsWith("_R") &&
            (name.includes("Humerus") ||
              name.includes("Forearm") ||
              name.includes("Hand") ||
              name.startsWith("Muscle_Arm_") ||
              name.startsWith("Muscle_Forearm_") ||
              name.startsWith("Muscle_Hand_"));
          if (isLeftArm) {
            applyPivot(0.205, 1.39, 0, 0, 0, 1, phase * 0.65);
          } else if (isRightArm) {
            applyPivot(-0.205, 1.39, 0, 0, 0, 1, -phase * 0.65);
          } else if (name.startsWith("Muscle_Shoulder_Deltoid")) {
            child.scale.set(1 + phase * 0.1, 1, 1 + phase * 0.1);
          }
        } else if (muscleAnimMode === "knee-flex") {
          if (
            name.endsWith("_L") &&
            (name.includes("Tibia") ||
              name.includes("Patella") ||
              name.includes("Foot") ||
              name.startsWith("Muscle_Calf_") ||
              name.startsWith("Muscle_Foot_") ||
              name.includes("Achilles") ||
              name.includes("Patellar"))
          ) {
            applyPivot(0.095, 0.45, 0, 1, 0, 0, phase * 0.85);
          } else if (
            name === "Muscle_Thigh_Hamstrings_L" ||
            name === "Muscle_Thigh_Quadriceps_L"
          ) {
            child.scale.set(1 + phase * 0.08, 1, 1 + phase * 0.08);
          }
        } else if (muscleAnimMode === "leg-step") {
          if (
            name.endsWith("_L") &&
            (name.includes("Femur") ||
              name.includes("Tibia") ||
              name.includes("Patella") ||
              name.includes("Foot") ||
              name.startsWith("Muscle_Thigh_") ||
              name.startsWith("Muscle_Calf_") ||
              name.startsWith("Muscle_Foot_") ||
              name.startsWith("Muscle_Tendon_"))
          ) {
            applyPivot(0.1, 0.84, 0, 1, 0, 0, altPhase * 0.28);
          } else if (
            name.endsWith("_R") &&
            (name.includes("Femur") ||
              name.includes("Tibia") ||
              name.includes("Patella") ||
              name.includes("Foot") ||
              name.startsWith("Muscle_Thigh_") ||
              name.startsWith("Muscle_Calf_") ||
              name.startsWith("Muscle_Foot_") ||
              name.startsWith("Muscle_Tendon_"))
          ) {
            applyPivot(-0.1, 0.84, 0, 1, 0, 0, -altPhase * 0.28);
          }
        } else if (muscleAnimMode === "neck-turn") {
          if (
            name.startsWith("Skeleton_Skull") ||
            name === "Skeleton_Jaw" ||
            name.startsWith("Skeleton_Teeth") ||
            name.startsWith("Muscle_Head_")
          ) {
            applyPivot(0, 1.56, -0.02, 0, 1, 0, altPhase * 0.35);
          }
        }
      }
    }
    if (animRefs.current.heart) {
      const beat = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 4);
      animRefs.current.heart.scale.setScalar(beat);
    }
    if (animRefs.current.lungs) {
      const breath = 1 + 0.035 * Math.sin(t * 1.6);
      animRefs.current.lungs.scale.set(breath, 1 + 0.02 * Math.sin(t * 1.6), breath);
    }
    if (animRefs.current.diaphragm) {
      const inhale = 0.5 - 0.5 * Math.cos(t * 1.6);
      animRefs.current.diaphragm.position.y =
        animRefs.current.diaphragmRestY - 0.014 * inhale;
      animRefs.current.diaphragm.scale.set(
        1 + 0.03 * inhale,
        1 - 0.12 * inhale,
        1,
      );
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
    if (layers.nerves) {
      // Sensory ascending (0-2: cyan) & Motor descending (3-5: gold) nerve impulse pulses
      nervePulseRefs.current.forEach((mesh, idx) => {
        if (!mesh) return;
        const p = (t * 0.55 + idx * 0.31) % 1;
        if (idx === 0) {
          // Ascending spinal sensory -> brain
          mesh.position.set(0, 0.84 + p * 0.76, -0.056);
        } else if (idx === 1) {
          // Ascending arm sensory -> spinal cord -> brain
          mesh.position.set(0.24 * (1 - p), 0.88 + p * 0.56, 0.0);
        } else if (idx === 2) {
          // Ascending leg sensory -> spinal cord
          mesh.position.set(-0.095 * (1 - p), 0.16 + p * 0.72, -0.025);
        } else if (idx === 3) {
          // Descending brain -> motor spinal cord
          mesh.position.set(0, 1.60 - p * 0.72, -0.056);
        } else if (idx === 4) {
          // Descending motor -> left brachial -> arm muscle
          mesh.position.set(-0.24 * p, 1.42 - p * 0.45, -0.006);
        } else {
          // Descending motor -> right sciatic -> leg muscle
          mesh.position.set(0.095 * p, 0.88 - p * 0.72, -0.025);
        }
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
    if (e.object.name.startsWith("Nerve_") && onSelectNervous) {
      const nerv = resolveNervousPart(e.object.name);
      if (nerv) {
        e.stopPropagation();
        onSelectNervous(nerv);
        return;
      }
    }
    if (e.object.name.startsWith("Vessel_") && onSelectVessel) {
      const vessel = resolveVessel(e.object.name);
      if (vessel) {
        e.stopPropagation();
        onSelectVessel(vessel);
        return;
      }
    }
    const muscle = resolveMuscleFromObjectName(e.object.name);
    if (muscle) {
      e.stopPropagation();
      onSelectMuscle(muscle);
      return;
    }
    const bone = resolveBoneFromObject(e.object, bones);
    if (bone) {
      e.stopPropagation();
      onSelectBone(bone);
    }
  };

  useEffect(() => {
    return () => {
      sceneClone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else if (mat) {
            mat.dispose();
          }
        }
      });
    };
  }, [sceneClone]);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "touch") return;
    const organ = resolveOrganFromObject(e.object, organsByMeshId);
    if (organ) {
      e.stopPropagation();
      if (hoveredName !== organ.slug) setHoveredName(organ.slug);
      return;
    }
    if (
      e.object.name.startsWith("Skeleton_") ||
      e.object.name.startsWith("Muscle_") ||
      e.object.name.startsWith("Nerve_") ||
      e.object.name.startsWith("Vessel_")
    ) {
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
        <group visible={layers.nerves}>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const isSensory = idx < 3;
          return (
            <mesh
              key={`nerve-pulse-${idx}`}
              ref={(el) => {
                nervePulseRefs.current[idx] = el;
              }}
              position={[0, 1.2, -0.05]}
            >
              <sphereGeometry args={[0.008, 10, 10]} />
              <meshStandardMaterial
                color={isSensory ? "#22d3ee" : "#facc15"}
                emissive={isSensory ? "#06b6d4" : "#eab308"}
                emissiveIntensity={1.25}
                roughness={0.2}
              />
            </mesh>
          );
        })}
      </group>
    </group>
      <group visible={layers.nerves}>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const isSensory = idx < 3;
          return (
            <mesh
              key={`nerve-pulse-${idx}`}
              ref={(el) => {
                nervePulseRefs.current[idx] = el;
              }}
              position={[0, 1.2, -0.05]}
            >
              <sphereGeometry args={[0.008, 10, 10]} />
              <meshStandardMaterial
                color={isSensory ? "#22d3ee" : "#facc15"}
                emissive={isSensory ? "#06b6d4" : "#eab308"}
                emissiveIntensity={1.25}
                roughness={0.2}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

useGLTF.preload("/assets/models/human_body.glb");
