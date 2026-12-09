"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ThreeEvent } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  applyNaturalSelectionState,
  snapshotMaterialOriginals,
} from "@/lib/selectionHighlight";
import { applyPbrMapsToMaterial, type PbrSurfaceKind } from "@/lib/proceduralPbr";
import type {
  AnatomyRegion,
  RegionLayerKey,
  RegionPart,
} from "@/data/regions";

interface FocusedRegionSceneProps {
  region: AnatomyRegion;
  selectedPart: RegionPart | null;
  onSelectPart: (part: RegionPart) => void;
  regionLayers: Record<RegionLayerKey, boolean>;
  isolatePart: boolean;
}

function classifyMeshLayer(name: string): RegionLayerKey {
  if (
    name.startsWith("Head_Bone_") ||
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
  if (name.startsWith("Head_Eye_") || name.startsWith("Head_Nose_")) {
    return "sensory";
  }
  if (name.startsWith("Head_Tooth_") || name.startsWith("Head_Mouth_")) {
    return "teeth";
  }
  if (name.startsWith("Head_Brain_")) {
    return "brain";
  }
  if (name.includes("Muscle") || name.includes("Tendon")) {
    return "muscles";
  }
  if (name.includes("Nerve")) {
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
}: FocusedRegionSceneProps) {
  const gltf = useGLTF(region.modelUrl);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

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
            snapshotMaterialOriginals(c);
            return c;
          });
        } else if (child.material) {
          const c = child.material.clone() as THREE.MeshStandardMaterial;
          applyPbrMapsToMaterial(c, pbrKind);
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
      } else {
        child.visible = layerOn || isSelected;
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
        if (isSelected || isHovered) {
          mat.opacity = 1.0;
          mat.transparent = false;
          mat.depthWrite = true;
          child.renderOrder = 0;
        } else if (selectedPart && !isolatePart) {
          mat.opacity = 0.26;
          mat.transparent = true;
          mat.depthWrite = false;
          child.renderOrder = 5;
        } else {
          const isOverlay =
            child.name.includes("Meninges") ||
            child.name.includes("Sinus") ||
            child.name.includes("Muscles");
          if (isOverlay) {
            mat.opacity = child.name.includes("Meninges")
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
    region.meshPrefixes,
    regionLayers,
    selectedPart,
    hoveredName,
    isolatePart,
  ]);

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

