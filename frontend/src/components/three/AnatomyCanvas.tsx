"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type {
  CameraPreset,
  InternalPart,
  LayerVisibility,
  Organ,
} from "@/types/anatomy";
import { BodyScene } from "./BodyScene";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import { FocusedOrganScene } from "./FocusedOrganScene";

interface AnatomyCanvasProps {
  organs: Organ[];
  layers: LayerVisibility;
  selectedOrgan: Organ | null;
  selectedPartId: string | null;
  onSelectOrgan: (organ: Organ) => void;
  onSelectPart: (part: InternalPart | null) => void;
  autoRotate: boolean;
  onUserInteractionPauseAutoRotate: () => void;
  isAnimationPlaying: boolean;
  replayToken: number;
  zoomCommand: { dir: "in" | "out"; tick: number } | null;
  resetTick: number;
  cameraPreset: { preset: CameraPreset; tick: number } | null;
  onFpsChange?: (fps: number, lowQuality: boolean) => void;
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
  selectedOrgan,
  autoRotate,
  onUserInteractionPauseAutoRotate,
  zoomCommand,
  resetTick,
  cameraPreset,
  onFpsChange,
}: {
  selectedOrgan: Organ | null;
  autoRotate: boolean;
  onUserInteractionPauseAutoRotate: () => void;
  zoomCommand: { dir: "in" | "out"; tick: number } | null;
  resetTick: number;
  cameraPreset: { preset: CameraPreset; tick: number } | null;
  onFpsChange?: (fps: number, lowQuality: boolean) => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const desiredPosRef = useRef<THREE.Vector3 | null>(null);
  const desiredTargetRef = useRef<THREE.Vector3 | null>(null);

  // Compute responsive camera distance so full body / organ fits cleanly on 320px portrait & wide monitors
  const aspect = size.width / Math.max(size.height, 1);
  const portraitScale = aspect < 0.9 ? Math.min(1.5, Math.max(1.05, 0.92 / aspect)) : 1.0;

  // FPS sampling
  const frameCountRef = useRef(0);
  const elapsedRef = useRef(0);
  const lowQualityRef = useRef(false);

  const selectedOrganSlug = selectedOrgan?.slug ?? null;

  // Smooth transition when switching between body and organ
  useEffect(() => {
    if (selectedOrganSlug) {
      desiredPosRef.current = new THREE.Vector3(0, 0.15, 2.1 * portraitScale);
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
    } else {
      desiredPosRef.current = new THREE.Vector3(0, 0.12, 2.45 * portraitScale);
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
    }
  }, [selectedOrganSlug, portraitScale]);

  // Reset View
  useEffect(() => {
    if (resetTick === 0) return;
    desiredPosRef.current = selectedOrgan
      ? new THREE.Vector3(0, 0.15, 2.1 * portraitScale)
      : new THREE.Vector3(0, 0.12, 2.45 * portraitScale);
    desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
  }, [resetTick, selectedOrgan, portraitScale]);

  // Camera Preset (Front, Back, Left, Right, Top, Bottom)
  useEffect(() => {
    if (!cameraPreset) return;
    const vec = PRESET_VECTORS[cameraPreset.preset];
    const scale = (selectedOrgan ? 0.92 : 1.08) * portraitScale;
    desiredPosRef.current = new THREE.Vector3(
      vec[0] * scale,
      vec[1] * scale,
      vec[2] * scale,
    );
    desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
  }, [cameraPreset, selectedOrgan, portraitScale]);

  // Zoom In / Out buttons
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
    // Camera smooth lerp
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

    // FPS monitor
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
      enablePan={false}
      minDistance={0.85}
      maxDistance={5.2}
      minPolarAngle={0.08}
      maxPolarAngle={Math.PI - 0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={1.6}
      touches={{
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        // Cancel programmatic camera flight & pause auto-rotate when user drags manually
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
  const [lowQuality, setLowQuality] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [isMobileDevice] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );

  return (
    <div
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      className="absolute inset-0 select-none"
    >
      <CanvasErrorBoundary onReset={() => setCanvasKey((k) => k + 1)}>
        <Canvas
          key={canvasKey}
          dpr={lowQuality ? [1, 1] : isMobileDevice ? [1, 1.25] : [1, 1.75]}
          camera={{ position: [0, 0.12, 2.45], fov: 42, near: 0.05, far: 40 }}
          gl={{ antialias: !lowQuality, powerPreference: "high-performance" }}
          style={{ width: "100%", height: "100%" }}
          className="block h-full w-full touch-none"
        >
          <color attach="background" args={["#070b14"]} />
          <hemisphereLight args={["#e0f2fe", "#1e293b", 0.9]} />
          <ambientLight intensity={0.65} />
          <directionalLight position={[3, 4, 4]} intensity={1.6} color="#ffffff" />
          <directionalLight position={[-3, 2, -3]} intensity={0.85} color="#7dd3fc" />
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
            ) : (
              <BodyScene
                organs={props.organs}
                layers={props.layers}
                selectedOrgan={props.selectedOrgan}
                onSelectOrgan={props.onSelectOrgan}
              />
            )}
          </Suspense>

          <CameraController
            selectedOrgan={props.selectedOrgan}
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

