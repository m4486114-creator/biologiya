"use client";

import React, { useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  applyNaturalSelectionState,
  snapshotMaterialOriginals,
} from "@/lib/selectionHighlight";
import { applyPbrMapsToMaterial } from "@/lib/proceduralPbr";
import type { Bone } from "@/types/anatomy";

interface FocusedBoneSceneProps {
  bone: Bone;
}

export function FocusedBoneScene({ bone }: FocusedBoneSceneProps) {
  const gltf = useGLTF(bone.modelUrl);

  const { sceneClone, normalizedScale, centerOffset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => {
            const c = m.clone() as THREE.MeshStandardMaterial;
            applyPbrMapsToMaterial(c, "bone");
            snapshotMaterialOriginals(c);
            return c;
          });
        } else if (child.material) {
          const c = child.material.clone() as THREE.MeshStandardMaterial;
          applyPbrMapsToMaterial(c, "bone");
          child.material = c;
          snapshotMaterialOriginals(c);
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
    sceneClone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial | undefined;
        if (mat && "emissive" in mat) {
          const isMatch = child.name.startsWith(bone.meshId);
          if (isMatch) {
            applyNaturalSelectionState(child, "selected");
            mat.opacity = 1.0;
            mat.transparent = false;
            mat.depthWrite = true;
            mat.side = THREE.FrontSide;
            child.renderOrder = 0;
          } else {
            applyNaturalSelectionState(child, "normal");
            mat.opacity = 0.28;
            mat.transparent = true;
            mat.depthWrite = false;
            mat.side = THREE.FrontSide;
            child.renderOrder = 5;
          }
          mat.needsUpdate = true;
        }
      }
    });
  }, [sceneClone, bone.meshId]);

  useEffect(() => {
    const url = bone.modelUrl;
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
  }, [sceneClone, bone.modelUrl]);

  return (
    <group
      position={[centerOffset.x, centerOffset.y, centerOffset.z]}
      scale={[normalizedScale, normalizedScale, normalizedScale]}
    >
      <primitive object={sceneClone} />
    </group>
  );
}

