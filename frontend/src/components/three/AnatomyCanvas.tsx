"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type {
  Bone,
  CameraPreset,
  InternalPart,
  LayerVisibility,
  Organ,
} from "@/types/anatomy";
import { BodyScene } from "./BodyScene";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import { FocusedBoneScene } from "./FocusedBoneScene";
import { FocusedOrganScene } from "./FocusedOrganScene";
import { FocusedRegionScene } from "./FocusedRegionScene";
import type {
  AnatomyRegion,
  RegionLayerKey,
  RegionPart,
} from "@/data/regions";

interface AnatomyCanvasProps {
  organs: Organ[];
  bones: Bone[];
  layers: LayerVisibility;
  selectedOrgan: Organ | null;
  selectedBone: Bone | null;
  selectedRegion: AnatomyRegion | null;
  selectedRegionPart: RegionPart | null;
  regionLayers: Record<RegionLayerKey, boolean>;
  isolateRegionPart: boolean;
  onSelectRegionPart: (part: RegionPart) => void;
  selectedPartId: string | null;
  onSelectOrgan: (organ: Organ) => void;
  onSelectBone: (bone: Bone) => void;
  onSelectPart: (part: InternalPart | null) => void;
  autoRotate: boolean;
  onUserInteractionPauseAutoRotate: () => void;
  isAnimationPlaying: boolean;
  replayToken: number;
  zoomCommand: { dir: "in" | "out"; tick: number } | null;
  resetTick: number;
  cameraPreset: { preset: CameraPreset; tick: number } | null;
  onFpsChange?: (fps: number, lowQuality: boolean) => void;
  skinSolid?: boolean;
}

const PRESET_VECTORS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 0.08, 2.25],
  back: [0, 0.08, -2.25],
  left: [-2.25, 0.08, 0],
  right: [2.25, 0.08, 0],
  top: [0, 2.35, 0.12],
  bottom: [0, -2.35, 0.12],
};

function CameraController({
  focusKey,
  hasFocusTarget,
  autoRotate,
  onUserInteractionPauseAutoRotate,
  zoomCommand,
  resetTick,
  cameraPreset,
  onFpsChange,
}: {
  focusKey: string | null;
  hasFocusTarget: boolean;
  autoRotate: boolean;
  onUserInteractionPauseAutoRotate: () => void;
  zoomCommand: { dir: "in" | "out"; tick: number } | null;
  resetTick: number;
  cameraPreset: { preset: CameraPreset; tick: number } | null;
  onFpsChange?: (fps: number, lowQuality: boolean) => void;
  skinSolid?: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const desiredPosRef = useRef<THREE.Vector3 | null>(null);
  const desiredTargetRef = useRef<THREE.Vector3 | null>(null);

  const aspect = size.width / Math.max(size.height, 1);
  const portraitScale =
    aspect < 0.9 ? Math.min(1.5, Math.max(1.05, 0.92 / aspect)) : 1.0;

  const frameCountRef = useRef(0);
  const elapsedRef = useRef(0);
  const lowQualityRef = useRef(false);

  useEffect(() => {
    if (focusKey) {
      desiredPosRef.current = new THREE.Vector3(0, 0.15, 2.1 * portraitScale);
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
    } else {
      desiredPosRef.current = new THREE.Vector3(0, 0.12, 2.45 * portraitScale);
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
    }
  }, [focusKey, portraitScale]);

  useEffect(() => {
    if (resetTick === 0) return;
    desiredPosRef.current = hasFocusTarget
      ? new THREE.Vector3(0, 0.15, 2.1 * portraitScale)
      : new THREE.Vector3(0, 0.12, 2.45 * portraitScale);
    desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
  }, [resetTick, hasFocusTarget, portraitScale]);

  useEffect(() => {
    if (!cameraPreset) return;
    const vec = PRESET_VECTORS[cameraPreset.preset];
    const scale = (hasFocusTarget ? 0.92 : 1.08) * portraitScale;
    desiredPosRef.current = new THREE.Vector3(
      vec[0] * scale,
      vec[1] * scale,
      vec[2] * scale,
    );
    desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
  }, [cameraPreset, hasFocusTarget, portraitScale]);

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return;
    const target = controlsRef.current.target;
    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.dir === "in" ? 0.78 : 1.28;
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 0.85, 5.2);
    offset.setLength(nextLen);
    desiredPosRef.current = target.clone().add(offset);
  }, [zoomCommand, camera]);

  useFrame((_, delta) => {
    if (desiredPosRef.current && controlsRef.current) {
      camera.position.lerp(desiredPosRef.current, Math.min(1, delta * 6.5));
      if (desiredTargetRef.current) {
        controlsRef.current.target.lerp(
          desiredTargetRef.current,
          Math.min(1, delta * 6.5),
        );
      }
      controlsRef.current.update();
      if (camera.position.distanceTo(desiredPosRef.current) < 0.015) {
        desiredPosRef.current = null;
        desiredTargetRef.current = null;
      }
    }

    frameCountRef.current += 1;
    elapsedRef.current += delta;
    if (elapsedRef.current >= 1.2) {
      const fps = Math.round(frameCountRef.current / elapsedRef.current);
      const nextLow = fps < 26;
      if (nextLow !== lowQualityRef.current) {
        lowQualityRef.current = nextLow;
      }
      onFpsChange?.(fps, lowQualityRef.current);
      frameCountRef.current = 0;
      elapsedRef.current = 0;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.85}
      zoomSpeed={1.1}
      enablePan={false}
      minDistance={0.85}
      maxDistance={5.2}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={1.45}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        desiredPosRef.current = null;
        desiredTargetRef.current = null;
        if (autoRotate) {
          onUserInteractionPauseAutoRotate();
        }
      }}
    />
  );
}

export function AnatomyCanvas(props: AnatomyCanvasProps) {
  const [, setLowQuality] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [isMobileDevice] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );

  const focusKey = props.selectedOrgan
    ? `organ:${props.selectedOrgan.slug}`
    : props.selectedBone
      ? `bone:${props.selectedBone.slug}`
      : props.selectedRegion
        ? `region:${props.selectedRegion.slug}`
        : null;

  return (
    <div
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      className="absolute inset-0 select-none"
    >
      <CanvasErrorBoundary onReset={() => setCanvasKey((k) => k + 1)}>
        <Canvas
          key={canvasKey}
          dpr={isMobileDevice ? [1, 2] : [1, 2.5]}
          camera={{ position: [0, 0.12, 2.45], fov: 42, near: 0.05, far: 40 }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
            canvas.addEventListener("webglcontextrestored", () => {
              setCanvasKey((k) => k + 1);
            });
          }}
          style={{ width: "100%", height: "100%" }}
          className="block h-full w-full touch-none"
        >
          <color attach="background" args={["#050a14"]} />
          <hemisphereLight args={["#cffafe", "#0f172a", 0.72]} />
          <ambientLight intensity={0.42} />
          <directionalLight position={[3, 4, 4]} intensity={1.25} color="#fff7ed" />
          <directionalLight position={[-3, 2, -3]} intensity={0.95} color="#22d3ee" />
          <directionalLight position={[0, -3, 2]} intensity={0.5} color="#fda4af" />

          <Suspense fallback={null}>
            {props.selectedOrgan ? (
              <FocusedOrganScene
                key={props.selectedOrgan.slug}
                organ={props.selectedOrgan}
                selectedPartId={props.selectedPartId}
                onSelectPart={props.onSelectPart}
                isPlaying={props.isAnimationPlaying}
                replayToken={props.replayToken}
              />
            ) : props.selectedBone ? (
              <FocusedBoneScene
                key={props.selectedBone.slug}
                bone={props.selectedBone}
              />
            ) : props.selectedRegion ? (
              <FocusedRegionScene
                key={props.selectedRegion.slug}
                region={props.selectedRegion}
                selectedPart={props.selectedRegionPart}
                onSelectPart={props.onSelectRegionPart}
                regionLayers={props.regionLayers}
                isolatePart={props.isolateRegionPart}
              />
            ) : (
              <BodyScene
                organs={props.organs}
                bones={props.bones}
                layers={props.layers}
                selectedOrgan={props.selectedOrgan}
                selectedBone={props.selectedBone}
                onSelectOrgan={props.onSelectOrgan}
                onSelectBone={props.onSelectBone}
                isAnimationPlaying={props.isAnimationPlaying}
                skinSolid={props.skinSolid}
              />
            )}
          </Suspense>

          <CameraController
            focusKey={focusKey}
            hasFocusTarget={Boolean(
              props.selectedOrgan || props.selectedBone || props.selectedRegion,
            )}
            autoRotate={props.autoRotate}
            onUserInteractionPauseAutoRotate={
              props.onUserInteractionPauseAutoRotate
            }
            zoomCommand={props.zoomCommand}
            resetTick={props.resetTick}
            cameraPreset={props.cameraPreset}
            onFpsChange={(fps, isLow) => {
              setLowQuality(isLow);
              props.onFpsChange?.(fps, isLow);
            }}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
