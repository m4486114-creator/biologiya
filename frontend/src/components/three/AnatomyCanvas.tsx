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
import { BodyScene, type VesselFilter } from "./BodyScene";
import { CanvasErrorBoundary } from "./CanvasErrorBoundary";
import {
  FocusedOrganScene,
  type BrainSubModel,
  type BrainViewMode,
  type DigestiveSubModel,
  type DigestiveViewMode,
  type HeartSubModel,
  type HeartViewMode,
  type OrganAnimPhase,
  type UrinarySubModel,
  type UrinaryViewMode,
} from "./FocusedOrganScene";
import {
  FocusedRegionScene,
  type HeadAnimMode,
  type HeadViewMode,
} from "./FocusedRegionScene";
import { FocusedSkinScene, type SkinThicknessPreset } from "./FocusedSkinScene";
import { FocusedEndocrineScene } from "./FocusedEndocrineScene";
import { FocusedMicroLabScene } from "./FocusedMicroLabScene";
import type { MicroPartInfo, MicroSpecimenId } from "@/data/microLab";
import type {
  AnatomyRegion,
  RegionLayerKey,
  RegionPart,
} from "@/data/regions";
import type { MuscleAnimationMode, MuscleInfo } from "@/data/muscles";
import type { NervousPartInfo } from "@/data/nervous";
import type { SkinLayerGroup, SkinPartInfo } from "@/data/skin";
import type { EndocrineGlandInfo } from "@/data/endocrine";
import type { VesselInfo } from "@/data/circulatory";

interface AnatomyCanvasProps {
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
  selectedRegion: AnatomyRegion | null;
  selectedRegionPart: RegionPart | null;
  regionLayers: Record<RegionLayerKey, boolean>;
  isolateRegionPart: boolean;
  onSelectRegionPart: (part: RegionPart) => void;
  selectedPartId: string | null;
  onSelectOrgan: (organ: Organ) => void;
  onSelectBone: (bone: Bone) => void;
  onSelectMuscle: (muscle: MuscleInfo) => void;
  onSelectNervous?: (part: NervousPartInfo) => void;
  onSelectVessel?: (vessel: VesselInfo) => void;
  onSelectPart: (part: InternalPart | null) => void;
  autoRotate: boolean;
  onUserInteractionPauseAutoRotate: () => void;
  isAnimationPlaying: boolean;
  replayToken: number;
  heartViewMode?: HeartViewMode;
  heartSubModel?: HeartSubModel;
  brainViewMode?: BrainViewMode;
  brainSubModel?: BrainSubModel;
  digestiveViewMode?: DigestiveViewMode;
  digestiveSubModel?: DigestiveSubModel;
  urinaryViewMode?: UrinaryViewMode;
  urinarySubModel?: UrinarySubModel;
  alveoliZoom?: boolean;
  organAnimSpeed?: number;
  organAnimPhase?: OrganAnimPhase;
  zoomCommand: { dir: "in" | "out"; tick: number } | null;
  resetTick: number;
  cameraPreset: { preset: CameraPreset; tick: number } | null;
  onFpsChange?: (fps: number, lowQuality: boolean) => void;
  skinSolid?: boolean;
  skinCrossSectionMode?: boolean;
  skinSectionLayers?: Record<SkinLayerGroup, boolean>;
  skinThicknessPreset?: SkinThicknessPreset;
  selectedSkinPart?: SkinPartInfo | null;
  onSelectSkinPart?: (part: SkinPartInfo | null) => void;
  endocrineMode?: boolean;
  selectedEndocrineGland?: EndocrineGlandInfo | null;
  onSelectEndocrineGland?: (gland: EndocrineGlandInfo | null) => void;
  headViewMode?: HeadViewMode;
  headAnimMode?: HeadAnimMode;
  headAnimSpeed?: number;
  headSkinOpacity?: number;
  headSkinOn?: boolean;
  microLabMode?: boolean;
  microSpecimen?: MicroSpecimenId;
  selectedMicroPart?: MicroPartInfo | null;
  onSelectMicroPart?: (part: MicroPartInfo | null) => void;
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
  boneFocus,
  autoRotate,
  onUserInteractionPauseAutoRotate,
  zoomCommand,
  resetTick,
  cameraPreset,
  onFpsChange,
}: {
  focusKey: string | null;
  hasFocusTarget: boolean;
  boneFocus: { target: [number, number, number]; distance: number } | null;
  autoRotate: boolean;
  onUserInteractionPauseAutoRotate: () => void;
  zoomCommand: { dir: "in" | "out"; tick: number } | null;
  resetTick: number;
  cameraPreset: { preset: CameraPreset; tick: number } | null;
  onFpsChange?: (fps: number, lowQuality: boolean) => void;
  skinSolid?: boolean;
  skinCrossSectionMode?: boolean;
  skinSectionLayers?: Record<SkinLayerGroup, boolean>;
  skinThicknessPreset?: SkinThicknessPreset;
  selectedSkinPart?: SkinPartInfo | null;
  onSelectSkinPart?: (part: SkinPartInfo | null) => void;
  endocrineMode?: boolean;
  selectedEndocrineGland?: EndocrineGlandInfo | null;
  onSelectEndocrineGland?: (gland: EndocrineGlandInfo | null) => void;
  headViewMode?: HeadViewMode;
  headAnimMode?: HeadAnimMode;
  headAnimSpeed?: number;
  headSkinOpacity?: number;
  headSkinOn?: boolean;
  microLabMode?: boolean;
  microSpecimen?: MicroSpecimenId;
  selectedMicroPart?: MicroPartInfo | null;
  onSelectMicroPart?: (part: MicroPartInfo | null) => void;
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
    if (
      boneFocus &&
      (focusKey?.startsWith("bone:") || focusKey?.startsWith("muscle:"))
    ) {
      const [tx, ty, tz] = boneFocus.target;
      desiredTargetRef.current = new THREE.Vector3(tx, ty, tz);
      desiredPosRef.current = new THREE.Vector3(
        tx + boneFocus.distance * 0.18,
        ty + boneFocus.distance * 0.08,
        tz + boneFocus.distance * portraitScale,
      );
      return;
    }
    if (focusKey) {
      desiredPosRef.current = new THREE.Vector3(0, 0.15, 2.1 * portraitScale);
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
    } else {
      desiredPosRef.current = new THREE.Vector3(0, 0.12, 2.45 * portraitScale);
      desiredTargetRef.current = new THREE.Vector3(0, 0, 0);
    }
  }, [focusKey, boneFocus, portraitScale]);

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
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 0.28, 5.2);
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
      minDistance={0.28}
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
  const [lowQuality, setLowQuality] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [boneFocus, setBoneFocus] = useState<{
    target: [number, number, number];
    distance: number;
  } | null>(null);
  const [isMobileDevice] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );

  const focusKey = props.selectedOrgan
    ? `organ:${props.selectedOrgan.slug}:${props.heartSubModel ?? "heart"}:${props.brainSubModel ?? "brain"}:${props.digestiveSubModel ?? "organ"}:${props.urinarySubModel ?? "organ"}`
    : props.selectedBone
      ? `bone:${props.selectedBone.slug}`
      : props.selectedMuscle
        ? `muscle:${props.selectedMuscle.id}`
        : props.selectedNervous
          ? `nervous:${props.selectedNervous.id}`
          : props.selectedVessel
            ? `vessel:${props.selectedVessel.id}`
            : props.selectedRegion
              ? `region:${props.selectedRegion.slug}`
              : props.skinCrossSectionMode
                ? "skin:cross-section"
                : props.endocrineMode
                  ? "endocrine:system"
                  : props.microLabMode
                    ? `microlab:${props.microSpecimen ?? "cell"}`
                    : null;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
      }}
      className="absolute inset-0 z-0 select-none"
    >
      <CanvasErrorBoundary onReset={() => setCanvasKey((k) => k + 1)}>
        <Canvas
          key={canvasKey}
          dpr={
            isMobileDevice
              ? lowQuality
                ? 1
                : [1, 1.35]
              : lowQuality
                ? [1, 1.25]
                : [1, 2.2]
          }
          camera={{ position: [0, 0.12, 2.45], fov: 42, near: 0.05, far: 40 }}
          gl={{
            antialias: !isMobileDevice,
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
                key={`${props.selectedOrgan.slug}-${props.heartSubModel ?? "heart"}-${props.brainSubModel ?? "brain"}-${props.digestiveSubModel ?? "organ"}-${props.urinarySubModel ?? "organ"}`}
                organ={props.selectedOrgan}
                selectedPartId={props.selectedPartId}
                onSelectPart={props.onSelectPart}
                isPlaying={props.isAnimationPlaying}
                replayToken={props.replayToken}
                heartViewMode={props.heartViewMode}
                heartSubModel={props.heartSubModel}
                brainViewMode={props.brainViewMode}
                brainSubModel={props.brainSubModel}
                digestiveViewMode={props.digestiveViewMode}
                digestiveSubModel={props.digestiveSubModel}
                urinaryViewMode={props.urinaryViewMode}
                urinarySubModel={props.urinarySubModel}
                alveoliZoom={props.alveoliZoom}
                animSpeed={props.organAnimSpeed}
                animPhase={props.organAnimPhase}
              />
            ) : props.selectedRegion ? (
              <FocusedRegionScene
                key={props.selectedRegion.slug}
                region={props.selectedRegion}
                selectedPart={props.selectedRegionPart}
                onSelectPart={props.onSelectRegionPart}
                regionLayers={props.regionLayers}
                isolatePart={props.isolateRegionPart}
                headViewMode={props.headViewMode}
                headAnimMode={props.headAnimMode}
                headAnimSpeed={props.headAnimSpeed}
                headSkinOpacity={props.headSkinOpacity}
                headSkinOn={props.headSkinOn}
                isPlaying={props.isAnimationPlaying}
              />
            ) : props.skinCrossSectionMode ? (
              <FocusedSkinScene
                skinLayers={
                  props.skinSectionLayers ?? {
                    epidermis: true,
                    dermis: true,
                    hypodermis: true,
                    appendages: true,
                    neurovascular: true,
                  }
                }
                thicknessPreset={props.skinThicknessPreset ?? "normal"}
                selectedSkinPart={props.selectedSkinPart ?? null}
                onSelectSkinPart={props.onSelectSkinPart ?? (() => {})}
                isPlaying={props.isAnimationPlaying}
              />
            ) : props.endocrineMode ? (
              <FocusedEndocrineScene
                selectedGland={props.selectedEndocrineGland ?? null}
                onSelectGland={props.onSelectEndocrineGland ?? (() => {})}
                isPlaying={props.isAnimationPlaying}
              />
            ) : props.microLabMode ? (
              <FocusedMicroLabScene
                specimen={props.microSpecimen ?? "cell"}
                selectedPart={props.selectedMicroPart ?? null}
                onSelectPart={props.onSelectMicroPart ?? (() => {})}
                isPlaying={props.isAnimationPlaying}
              />
            ) : (
              <BodyScene
                organs={props.organs}
                bones={props.bones}
                layers={props.layers}
                selectedOrgan={props.selectedOrgan}
                selectedBone={props.selectedBone}
                selectedMuscle={props.selectedMuscle}
                selectedNervous={props.selectedNervous}
                selectedVessel={props.selectedVessel}
                vesselFilter={props.vesselFilter}
                muscleGroupFilter={props.muscleGroupFilter}
                isolateSelectedMuscle={props.isolateSelectedMuscle}
                muscleAnimMode={props.muscleAnimMode}
                onSelectOrgan={props.onSelectOrgan}
                onSelectBone={props.onSelectBone}
                onSelectMuscle={props.onSelectMuscle}
                onSelectNervous={props.onSelectNervous}
                onSelectVessel={props.onSelectVessel}
                onBoneFocusBox={(target, distance) =>
                  setBoneFocus({ target, distance })
                }
                onMuscleFocusBox={(target, distance) =>
                  setBoneFocus({ target, distance })
                }
                onNervousFocusBox={(target, distance) =>
                  setBoneFocus({ target, distance })
                }
                onVesselFocusBox={(target, distance) =>
                  setBoneFocus({ target, distance })
                }
                isAnimationPlaying={props.isAnimationPlaying}
                skinSolid={props.skinSolid}
              />
            )}
          </Suspense>

          <CameraController
            focusKey={focusKey}
            hasFocusTarget={Boolean(
              props.selectedOrgan ||
                props.selectedBone ||
                props.selectedMuscle ||
                props.selectedNervous ||
                props.selectedVessel ||
                props.selectedRegion ||
                props.skinCrossSectionMode ||
                props.endocrineMode,
            )}
            boneFocus={
              props.selectedBone ||
              props.selectedMuscle ||
              props.selectedNervous ||
              props.selectedVessel
                ? boneFocus
                : null
            }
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
