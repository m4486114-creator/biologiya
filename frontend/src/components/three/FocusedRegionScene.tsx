"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  applyNaturalSelectionState,
  snapshotMaterialOriginals,
} from "@/lib/selectionHighlight";
import { applyPbrMapsToMaterial, type PbrSurfaceKind } from "@/lib/proceduralPbr";
import {
  applySkinTransparencyState,
  snapshotSkinOriginals,
} from "@/lib/transparentSkinShader";
import type {
  AnatomyRegion,
  RegionLayerKey,
  RegionPart,
} from "@/data/regions";

export type HeadViewMode =
  | "external"
  | "skull"
  | "face"
  | "brain"
  | "eye"
  | "nose"
  | "mouth"
  | "teeth_jaw"
  | "ear"
  | "muscles"
  | "nerves"
  | "vessels";

export type HeadAnimMode =
  | "auto"
  | "blink"
  | "gaze"
  | "mouth"
  | "head_turn"
  | "jaw";

interface FocusedRegionSceneProps {
  region: AnatomyRegion;
  selectedPart: RegionPart | null;
  onSelectPart: (part: RegionPart) => void;
  regionLayers: Record<RegionLayerKey, boolean>;
  isolatePart: boolean;
  headViewMode?: HeadViewMode;
  headAnimMode?: HeadAnimMode;
  headAnimSpeed?: number;
  headSkinOpacity?: number;
  headSkinOn?: boolean;
  isPlaying?: boolean;
}

function isMeshVisibleInHeadMode(
  name: string,
  mode: HeadViewMode,
  skinOpacity = 1,
  headSkinOn = true,
  layers?: Record<RegionLayerKey, boolean>,
): boolean {
  if (mode === "external") {
    const isSkinEnvelope =
      name.startsWith("Head_Ext_") || name === "Head_Ear_Auricle";
    const isEyeBall =
      name === "Head_Eye_Sclera" ||
      name === "Head_Eye_Cornea" ||
      name === "Head_Eye_Iris" ||
      name === "Head_Eye_Pupil";
    if (isEyeBall) return true;
    if (isSkinEnvelope) {
      if (!headSkinOn || skinOpacity <= 0.02) return false;
      if (name === "Head_Ext_Eyebrows" && skinOpacity <= 0.45) return false;
      return true;
    }
    if (!headSkinOn || skinOpacity < 0.98) {
      const musclesOn = layers?.muscles ?? true;
      const bonesOn = layers?.bones ?? true;
      const brainOn = layers?.brain ?? true;
      const vesselsOn = layers?.vessels ?? true;
      const nervesOn = layers?.nerves ?? true;
      if (name.startsWith("Head_Muscle_")) return musclesOn;
      if (
        name.startsWith("Head_Bone_") ||
        name.startsWith("Head_Tooth_") ||
        name === "Head_Neck_CervicalSpine"
      ) {
        return bonesOn;
      }
      if (name.startsWith("Head_Brain_")) return brainOn;
      if (name.startsWith("Head_Vessel_")) return vesselsOn;
      if (name.startsWith("Head_Nerve_")) return nervesOn;
      if (name.startsWith("Head_Nose_")) return bonesOn;
    }
    return false;
  }
  if (mode === "skull") {
    return (
      name.startsWith("Head_Bone_") ||
      name === "Head_Neck_CervicalSpine" ||
      name === "Head_Tooth_Incisors" ||
      name === "Head_Tooth_Canines" ||
      name === "Head_Tooth_Premolars" ||
      name === "Head_Tooth_Molars"
    );
  }
  if (mode === "face") {
    return (
      name === "Head_Bone_Frontal" ||
      name === "Head_Bone_Nasal" ||
      name.startsWith("Head_Bone_Zygomatic") ||
      name === "Head_Bone_Maxilla" ||
      name === "Head_Bone_Mandible" ||
      name === "Head_Bone_Palatine" ||
      name === "Head_Bone_Vomer" ||
      name === "Head_Bone_InferiorConcha" ||
      name === "Head_Bone_OrbitWall" ||
      name === "Head_Tooth_Incisors" ||
      name === "Head_Tooth_Canines" ||
      name === "Head_Tooth_Premolars" ||
      name === "Head_Tooth_Molars"
    );
  }
  if (mode === "brain") {
    return (
      name.startsWith("Head_Brain_") ||
      name === "Head_Neck_SpinalCord" ||
      name === "Head_Bone_Frontal" ||
      name.startsWith("Head_Bone_Parietal") ||
      name === "Head_Bone_Occipital" ||
      name.startsWith("Head_Bone_Temporal")
    );
  }
  if (mode === "eye") {
    return (
      name.startsWith("Head_Eye_") ||
      name === "Head_Bone_OrbitWall" ||
      name === "Head_Bone_Frontal" ||
      name.startsWith("Head_Bone_Zygomatic") ||
      name === "Head_Bone_Maxilla"
    );
  }
  if (mode === "nose") {
    return (
      name.startsWith("Head_Nose_") ||
      name === "Head_Bone_Nasal" ||
      name === "Head_Bone_Vomer" ||
      name === "Head_Bone_InferiorConcha" ||
      name === "Head_Bone_Ethmoid"
    );
  }
  if (mode === "mouth") {
    return (
      name.startsWith("Head_Mouth_") ||
      name === "Head_Bone_Palatine" ||
      name === "Head_Bone_Maxilla" ||
      name === "Head_Bone_Mandible" ||
      name === "Head_Neck_PharynxLarynx" ||
      name === "Head_Tooth_Incisors" ||
      name === "Head_Tooth_Canines" ||
      name === "Head_Tooth_Premolars" ||
      name === "Head_Tooth_Molars"
    );
  }
  if (mode === "teeth_jaw") {
    return (
      name === "Head_Bone_Maxilla" ||
      name === "Head_Bone_Mandible" ||
      name.startsWith("Head_Tooth_") ||
      name === "Head_Mouth_Gums"
    );
  }
  if (mode === "ear") {
    return (
      name.startsWith("Head_Ear_") ||
      name.startsWith("Head_Bone_Temporal")
    );
  }
  if (mode === "muscles") {
    return (
      name.startsWith("Head_Muscle_") ||
      name.startsWith("Head_Bone_") ||
      name === "Head_Neck_CervicalSpine"
    );
  }
  if (mode === "nerves") {
    return (
      name.startsWith("Head_Nerve_") ||
      name === "Head_Eye_OpticNerve" ||
      name === "Head_Ear_VestibulocochlearNerve" ||
      name === "Head_Nose_Olfactory" ||
      name === "Head_Neck_SpinalCord" ||
      name.startsWith("Head_Bone_") ||
      name === "Head_Neck_CervicalSpine"
    );
  }
  // vessels
  return (
    name.startsWith("Head_Vessel_") ||
    name.startsWith("Head_Bone_") ||
    name === "Head_Neck_CervicalSpine"
  );
}

function classifyMeshLayer(name: string): RegionLayerKey {
  if (
    name.startsWith("Head_Bone_") ||
    name === "Head_Neck_CervicalSpine" ||
    name.startsWith("Skeleton_") ||
    (name.startsWith("Arm_") &&
      !name.includes("Muscle") &&
      !name.includes("Tendon") &&
      !name.includes("Nerve") &&
      !name.includes("Vessel")) ||
    (name.startsWith("Leg_") &&
      !name.includes("Muscle") &&
      !name.includes("Tendon") &&
      !name.includes("Nerve") &&
      !name.includes("Vessel"))
  ) {
    return "bones";
  }
  if (
    name.startsWith("Head_Eye_") ||
    name.startsWith("Head_Nose_") ||
    name.startsWith("Head_Ear_") ||
    name.startsWith("Head_Ext_") ||
    name.startsWith("Head_Skin_")
  ) {
    return "sensory";
  }
  if (
    name.startsWith("Head_Tooth_") ||
    name.startsWith("Head_Mouth_") ||
    name === "Head_Neck_PharynxLarynx"
  ) {
    return "teeth";
  }
  if (name.startsWith("Head_Brain_")) {
    return "brain";
  }
  if (name.includes("Muscle") || name.includes("Tendon")) {
    return "muscles";
  }
  if (name.includes("Nerve") || name === "Head_Neck_SpinalCord") {
    return "nerves";
  }
  if (name.includes("Vessel") || name.includes("Artery") || name.includes("Vein")) {
    return "vessels";
  }
  return "sensory";
}

function findMatchingPart(
  meshName: string,
  parts: RegionPart[],
): RegionPart | null {
  return (
    parts.find((p) => meshName.startsWith(p.meshPrefix)) ??
    parts.find((p) => meshName.toLowerCase().includes(p.id.toLowerCase())) ??
    null
  );
}

export function FocusedRegionScene({
  region,
  selectedPart,
  onSelectPart,
  regionLayers,
  isolatePart,
  headViewMode = "skull",
  headAnimMode = "auto",
  headAnimSpeed = 1,
  headSkinOpacity = 1,
  headSkinOn = true,
  isPlaying = true,
}: FocusedRegionSceneProps) {
  const gltf = useGLTF(region.modelUrl);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const rigRefs = useRef<{
    mandible: THREE.Mesh | null;
    mandibleRest: THREE.Vector3 | null;
    upperLip: THREE.Mesh | null;
    upperLipRest: THREE.Vector3 | null;
    lowerLip: THREE.Mesh | null;
    lowerLipRest: THREE.Vector3 | null;
    eyelidsUpper: THREE.Mesh[];
    eyelidsLower: THREE.Mesh[];
    eyeParts: THREE.Mesh[];
  }>({
    mandible: null,
    mandibleRest: null,
    upperLip: null,
    upperLipRest: null,
    lowerLip: null,
    lowerLipRest: null,
    eyelidsUpper: [],
    eyelidsLower: [],
    eyeParts: [],
  });

  const { sceneClone, normalizedScale, centerOffset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3();
    let hasBox = false;

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const included =
          !region.meshPrefixes ||
          region.meshPrefixes.some((pfx) => child.name.startsWith(pfx));
        child.visible = included;
        const meshLayer = classifyMeshLayer(child.name);
        const pbrKind: PbrSurfaceKind =
          meshLayer === "bones" || meshLayer === "teeth"
            ? "bone"
            : meshLayer === "muscles"
              ? "muscle"
              : "organ";
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => {
            const c = m.clone() as THREE.MeshStandardMaterial;
            applyPbrMapsToMaterial(c, pbrKind);
            if (
              child.name.startsWith("Head_Ext_") ||
              child.name === "Head_Ear_Auricle"
            ) {
              snapshotSkinOriginals(c);
            }
            snapshotMaterialOriginals(c);
            return c;
          });
        } else if (child.material) {
          const c = child.material.clone() as THREE.MeshStandardMaterial;
          applyPbrMapsToMaterial(c, pbrKind);
          if (
            child.name.startsWith("Head_Ext_") ||
            child.name === "Head_Ear_Auricle"
          ) {
            snapshotSkinOriginals(c);
          }
          child.material = c;
          snapshotMaterialOriginals(c);
        }
        if (included) {
          child.updateWorldMatrix(true, false);
          box.expandByObject(child);
          hasBox = true;
        }
      }
    });

    if (!hasBox) {
      clone.updateMatrixWorld(true);
      box.setFromObject(clone);
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const scale = 1.48 / maxDim;

    return {
      sceneClone: clone,
      normalizedScale: scale,
      centerOffset: new THREE.Vector3(
        -center.x * scale,
        -center.y * scale,
        -center.z * scale,
      ),
    };
  }, [gltf.scene, region.meshPrefixes]);

  useEffect(() => {
    rigRefs.current.eyelidsUpper = [];
    rigRefs.current.eyelidsLower = [];
    rigRefs.current.eyeParts = [];
    sceneClone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const inRegion =
        !region.meshPrefixes ||
        region.meshPrefixes.some((pfx) => child.name.startsWith(pfx));
      if (!inRegion) {
        child.visible = false;
        return;
      }

      const layer = classifyMeshLayer(child.name);
      const layerOn = regionLayers[layer] ?? true;
      const isSelected = Boolean(
        selectedPart && child.name.startsWith(selectedPart.meshPrefix),
      );
      const isHovered = hoveredName === child.name;

      if (isolatePart && selectedPart) {
        child.visible = isSelected;
      } else if (region.slug === "head") {
        child.visible =
          isMeshVisibleInHeadMode(
            child.name,
            headViewMode,
            headSkinOpacity,
            headSkinOn,
            regionLayers,
          ) ||
          isSelected;
      } else {
        child.visible = layerOn || isSelected;
      }
      if (child.name === "Head_Bone_Mandible") {
        rigRefs.current.mandible = child;
        if (!rigRefs.current.mandibleRest) {
          rigRefs.current.mandibleRest = child.position.clone();
        }
      } else if (child.name === "Head_Ext_UpperLip") {
        rigRefs.current.upperLip = child;
        if (!rigRefs.current.upperLipRest) {
          rigRefs.current.upperLipRest = child.position.clone();
        }
      } else if (child.name === "Head_Ext_LowerLip") {
        rigRefs.current.lowerLip = child;
        if (!rigRefs.current.lowerLipRest) {
          rigRefs.current.lowerLipRest = child.position.clone();
        }
      } else if (child.name.startsWith("Head_Ext_Eyelid_Upper")) {
        rigRefs.current.eyelidsUpper.push(child);
      } else if (child.name.startsWith("Head_Ext_Eyelid_Lower")) {
        rigRefs.current.eyelidsLower.push(child);
      } else if (
        child.name === "Head_Eye_Iris" ||
        child.name === "Head_Eye_Pupil" ||
        child.name === "Head_Eye_Cornea"
      ) {
        rigRefs.current.eyeParts.push(child);
      }

      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];

      if (isSelected) {
        applyNaturalSelectionState(child, "selected");
      } else if (isHovered) {
        applyNaturalSelectionState(child, "hovered");
      } else {
        applyNaturalSelectionState(child, "normal");
      }

      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial | undefined;
        if (!mat) continue;
        mat.depthTest = true;
        mat.side = THREE.FrontSide;
        if (child.name === "Head_Eye_Cornea") {
          mat.transparent = true;
          mat.opacity = 0.14;
          mat.depthWrite = false;
          mat.roughness = 0.04;
          child.renderOrder = 7;
        } else if (isSelected || isHovered) {
          mat.opacity = 1.0;
          mat.transparent = false;
          mat.depthWrite = true;
          child.renderOrder = 0;
        } else if (selectedPart && !isolatePart) {
          mat.opacity = 0.26;
          mat.transparent = true;
          mat.depthWrite = false;
          child.renderOrder = 5;
        } else if (
          region.slug === "head" &&
          headViewMode === "external" &&
          (child.name.startsWith("Head_Ext_") ||
            child.name === "Head_Ear_Auricle")
        ) {
          applySkinTransparencyState(
            child,
            mat,
            headSkinOn ? headSkinOpacity : 0,
            8,
          );
          continue;
        } else {
          const isTranslucentBoneInHead =
            region.slug === "head" &&
            (headViewMode === "brain" ||
              headViewMode === "nerves" ||
              headViewMode === "vessels") &&
            child.name.startsWith("Head_Bone_");
          const isOverlay =
            isTranslucentBoneInHead ||
            child.name.includes("Meninges") ||
            child.name.includes("Sinus") ||
            child.name.includes("Muscles");
          if (isOverlay) {
            mat.opacity = isTranslucentBoneInHead
              ? 0.22
              : child.name.includes("Meninges")
                ? 0.24
                : child.name.includes("Sinus")
                  ? 0.55
                  : 0.85;
            mat.transparent = true;
            mat.depthWrite = false;
            child.renderOrder = 6;
          } else {
            mat.opacity = 1.0;
            mat.transparent = false;
            mat.depthWrite = true;
            child.renderOrder = 0;
          }
        }
        mat.needsUpdate = true;
      }
    });
  }, [
    sceneClone,
    region.slug,
    region.meshPrefixes,
    regionLayers,
    headViewMode,
    headSkinOpacity,
    headSkinOn,
    selectedPart,
    hoveredName,
    isolatePart,
  ]);

  // Dispose cloned materials on unmount to free GPU memory on mobile
  useEffect(() => {
    return () => {
      sceneClone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material)
            ? child.material
            : [child.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [sceneClone]);

  // Head animations: Skull ONLY gets TMJ jaw movement; External head gets blink, gaze, mouth/lip, and head turn
  useFrame((state) => {
    const t = state.clock.getElapsedTime() * headAnimSpeed;
    const {
      mandible,
      mandibleRest,
      upperLip,
      upperLipRest,
      lowerLip,
      lowerLipRest,
      eyelidsUpper,
      eyelidsLower,
      eyeParts,
    } = rigRefs.current;

    if (region.slug !== "head" || !isPlaying) {
      if (mandible && mandibleRest) {
        mandible.rotation.x = 0;
        mandible.position.copy(mandibleRest);
      }
      if (rootGroupRef.current) {
        rootGroupRef.current.rotation.set(0, 0, 0);
      }
      if (upperLip && upperLipRest) upperLip.position.copy(upperLipRest);
      if (lowerLip && lowerLipRest) lowerLip.position.copy(lowerLipRest);
      eyelidsUpper.forEach((el) => el.scale.set(1, 1, 1));
      eyelidsLower.forEach((el) => el.scale.set(1, 1, 1));
      eyeParts.forEach((ep) => ep.position.set(0, 0, 0));
      return;
    }

    // Skull & Teeth/Jaw modes: ONLY TMJ jaw movement (NO blinking or skin animations!)
    if (headViewMode === "skull" || headViewMode === "teeth_jaw") {
      if (rootGroupRef.current) rootGroupRef.current.rotation.set(0, 0, 0);
      if (mandible && mandibleRest) {
        const shouldJaw = headAnimMode === "jaw" || headViewMode === "teeth_jaw";
        const openAmt = shouldJaw ? 0.5 - 0.5 * Math.cos(t * 1.6) : 0;
        mandible.rotation.x = openAmt * 0.14;
        mandible.position.set(
          mandibleRest.x,
          mandibleRest.y - openAmt * 0.004,
          mandibleRest.z + openAmt * 0.002,
        );
      }
      return;
    }

    // External head & Eye modes
    if (headViewMode === "external") {
      // Blinking (blink or auto)
      const blinkActive = headAnimMode === "blink" || headAnimMode === "auto";
      const blinkCycle = (t * 0.45) % 1;
      const blinkAmt =
        blinkActive && blinkCycle > 0.86
          ? Math.sin(((blinkCycle - 0.86) / 0.14) * Math.PI)
          : 0;
      eyelidsUpper.forEach((el) => el.scale.set(1, 1, 1 + blinkAmt * 1.15));
      eyelidsLower.forEach((el) => el.scale.set(1, 1, 1 + blinkAmt * 0.65));

      // Mouth / lip motion (mouth or auto)
      const mouthActive = headAnimMode === "mouth" || headAnimMode === "auto";
      const mouthAmt = mouthActive ? 0.5 - 0.5 * Math.cos(t * 2.1) : 0;
      if (upperLip && upperLipRest) {
        upperLip.position.set(
          upperLipRest.x,
          upperLipRest.y + mouthAmt * 0.0012,
          upperLipRest.z,
        );
      }
      if (lowerLip && lowerLipRest) {
        lowerLip.position.set(
          lowerLipRest.x,
          lowerLipRest.y - mouthAmt * 0.0045,
          lowerLipRest.z + mouthAmt * 0.0015,
        );
      }

      // Head turn & gentle nod (head_turn or auto)
      if (rootGroupRef.current) {
        if (headAnimMode === "head_turn") {
          rootGroupRef.current.rotation.y = Math.sin(t * 0.9) * 0.28;
          rootGroupRef.current.rotation.x = Math.sin(t * 0.6) * 0.10;
        } else if (headAnimMode === "auto") {
          rootGroupRef.current.rotation.y = Math.sin(t * 0.45) * 0.08;
          rootGroupRef.current.rotation.x = Math.sin(t * 0.35) * 0.03;
        } else {
          rootGroupRef.current.rotation.set(0, 0, 0);
        }
      }
    } else if (rootGroupRef.current) {
      rootGroupRef.current.rotation.set(0, 0, 0);
    }

    // Eye gaze (gaze or auto in external/eye modes)
    if (headViewMode === "external" || headViewMode === "eye") {
      const gazeActive = headAnimMode === "gaze" || headAnimMode === "auto";
      const gx = gazeActive ? Math.sin(t * 1.1) * 0.0022 : 0;
      const gz = gazeActive ? Math.sin(t * 0.7) * 0.0012 : 0;
      eyeParts.forEach((ep) => ep.position.set(gx, 0, gz));
    }
  });

  useEffect(() => {
    document.body.style.cursor = hoveredName ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredName]);

  useEffect(() => {
    const url = region.modelUrl;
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
      useGLTF.clear(url);
    };
  }, [sceneClone, region.modelUrl]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const obj = e.object;
    const part = findMatchingPart(obj.name, region.parts);
    if (part) {
      onSelectPart(part);
    }
  };

  return (
    <group
      ref={rootGroupRef}
      position={[centerOffset.x, centerOffset.y, centerOffset.z]}
      scale={[normalizedScale, normalizedScale, normalizedScale]}
    >
      <primitive
        object={sceneClone}
        onClick={handleClick}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHoveredName(e.object.name);
        }}
        onPointerOut={() => setHoveredName(null)}
      />
    </group>
  );
}

