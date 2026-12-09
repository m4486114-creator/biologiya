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
import type { InternalPart, Organ } from "@/types/anatomy";

interface FocusedOrganSceneProps {
  organ: Organ;
  selectedPartId: string | null;
  onSelectPart: (part: InternalPart | null) => void;
  isPlaying: boolean;
  replayToken: number;
}

function matchInternalPart(
  meshName: string,
  parts: InternalPart[],
): InternalPart | null {
  if (!meshName) return null;
  const exact = parts.find((p) => p.meshName === meshName);
  if (exact) return exact;
  return (
    parts.find(
      (p) =>
        meshName.startsWith(p.meshName) ||
        p.meshName.startsWith(meshName.split("_")[0] + "_" + (meshName.split("_")[1] ?? "")),
    ) ?? null
  );
}

export function FocusedOrganScene({
  organ,
  selectedPartId,
  onSelectPart,
  isPlaying,
  replayToken,
}: FocusedOrganSceneProps) {
  const gltf = useGLTF(organ.modelUrl);
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);

  // Clone scene & normalize scale/center so every organ fills the focus stage cleanly
  const { sceneClone, normalizedScale, centerOffset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const cloneMat = (m: THREE.Material) => {
          const cloned = m.clone() as THREE.MeshStandardMaterial;
          cloned.depthTest = true;
          cloned.depthWrite = true;
          cloned.transparent = false;
          cloned.opacity = 1.0;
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

  // Setup AnimationMixer for Blender-exported keyframe animations
  useEffect(() => {
    const mixer = new THREE.AnimationMixer(sceneClone);
    mixerRef.current = mixer;

    const actions: THREE.AnimationAction[] = [];
    for (const clip of gltf.animations) {
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.play();
      actions.push(action);
    }

    return () => {
      actions.forEach((a) => a.stop());
      mixer.stopAllAction();
      mixerRef.current = null;
    };
  }, [sceneClone, gltf.animations, replayToken]);

  // Dispose cloned materials & free previous organ GLTF cache when organ changes
  useEffect(() => {
    const url = organ.modelUrl;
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
  }, [sceneClone, organ.modelUrl]);

  // Highlight selected or hovered internal part with natural darkening + subtle outline
  useEffect(() => {
    sceneClone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const part = matchInternalPart(child.name, organ.internalParts);
        if (part && selectedPartId === part.id) {
          applyNaturalSelectionState(child, "selected");
        } else if (part && hoveredPartId === part.id) {
          applyNaturalSelectionState(child, "hovered");
        } else {
          applyNaturalSelectionState(child, "normal");
        }
      }
    });
  }, [sceneClone, organ.internalParts, selectedPartId, hoveredPartId]);

  useEffect(() => {
    document.body.style.cursor = hoveredPartId ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredPartId]);

  useFrame(({ clock }, delta) => {
    if (!isPlaying) return;
    if (mixerRef.current && gltf.animations.length > 0) {
      mixerRef.current.update(Math.min(delta, 0.05));
    } else if (groupRef.current) {
      const t = clock.getElapsedTime();
      if (organ.slug === "heart") {
        const beat = 1 + 0.045 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 4);
        groupRef.current.scale.setScalar(normalizedScale * beat);
      } else if (organ.slug === "lungs") {
        const breath = 1 + 0.03 * Math.sin(t * 1.6);
        groupRef.current.scale.set(
          normalizedScale * breath,
          normalizedScale * (1 + 0.018 * Math.sin(t * 1.6)),
          normalizedScale * breath,
        );
      } else if (
        organ.slug === "stomach" ||
        organ.slug === "small-intestine" ||
        organ.slug === "large-intestine"
      ) {
        const wave = 1 + 0.018 * Math.sin(t * 2.0);
        groupRef.current.scale.set(
          normalizedScale * wave,
          normalizedScale * (2 - wave),
          normalizedScale * wave,
        );
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const part = matchInternalPart(e.object.name, organ.internalParts);
    onSelectPart(part);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const part = matchInternalPart(e.object.name, organ.internalParts);
    setHoveredPartId(part ? part.id : null);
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
        onPointerOut={() => setHoveredPartId(null)}
      />
    </group>
  );
}

