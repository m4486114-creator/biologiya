"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  applyNaturalSelectionState,
  snapshotMaterialOriginals,
} from "@/lib/selectionHighlight";
import {
  MICRO_SPECIMENS,
  resolveMicroPart,
  type MicroPartInfo,
  type MicroSpecimenId,
} from "@/data/microLab";

interface FocusedMicroLabSceneProps {
  specimen: MicroSpecimenId;
  selectedPart: MicroPartInfo | null;
  onSelectPart: (part: MicroPartInfo | null) => void;
  isPlaying?: boolean;
}

export function FocusedMicroLabScene({
  specimen,
  selectedPart,
  onSelectPart,
  isPlaying = true,
}: FocusedMicroLabSceneProps) {
  const meta = useMemo(
    () => MICRO_SPECIMENS.find((s) => s.id === specimen) ?? MICRO_SPECIMENS[0],
    [specimen],
  );
  const gltf = useGLTF(meta.modelUrl);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const rootRef = useRef<THREE.Group | null>(null);

  const { sceneClone, normalizedScale, centerOffset } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => {
            const c = m.clone() as THREE.MeshStandardMaterial;
            c.side = THREE.FrontSide;
            snapshotMaterialOriginals(c);
            return c;
          });
        } else if (child.material) {
          const c = child.material.clone() as THREE.MeshStandardMaterial;
          c.side = THREE.FrontSide;
          child.material = c;
          snapshotMaterialOriginals(c);
        }
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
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
  }, [gltf.scene]);

  useEffect(() => {
    sceneClone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const isSelected = Boolean(
        selectedPart && child.name.startsWith(selectedPart.meshPrefix),
      );
      const isHovered = hoveredName === child.name;
      if (isSelected) {
        applyNaturalSelectionState(child, "selected");
      } else if (isHovered) {
        applyNaturalSelectionState(child, "hovered");
      } else {
        applyNaturalSelectionState(child, "normal");
      }
    });
  }, [sceneClone, selectedPart, hoveredName]);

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

  useFrame((state, delta) => {
    if (!isPlaying || !rootRef.current) return;
    const t = state.clock.getElapsedTime();
    if (specimen === "dna") {
      rootRef.current.rotation.y += delta * 0.35;
    } else if (specimen === "cell") {
      sceneClone.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (child.name.startsWith("Cell_Mitochondria")) {
          const s = 1 + Math.sin(t * 2.4) * 0.028;
          child.scale.set(s, s, s);
        } else if (child.name === "Cell_Nucleolus") {
          const s = 1 + Math.sin(t * 1.8) * 0.035;
          child.scale.set(s, s, s);
        }
      });
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const part = resolveMicroPart(specimen, e.object.name);
    if (part) {
      onSelectPart(part);
    }
  };

  return (
    <group ref={rootRef}>
      <group
        position={[centerOffset.x, centerOffset.y, centerOffset.z]}
        scale={[normalizedScale, normalizedScale, normalizedScale]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredName(e.object.name);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHoveredName(null);
          document.body.style.cursor = "auto";
        }}
      >
        <primitive object={sceneClone} />
      </group>
    </group>
  );
}

