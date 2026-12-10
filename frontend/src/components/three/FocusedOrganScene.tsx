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
import {
  resolveCardioRespPart,
  type CardioRespPartInfo,
} from "@/data/cardiorespiratory";
import {
  resolveNervousPart,
  type NervousPartInfo,
} from "@/data/nervous";
import {
  resolveDigestivePart,
  type DigestivePartInfo,
} from "@/data/digestive";
import {
  resolveUrinaryPart,
  type UrinaryPartInfo,
} from "@/data/urinary";
import {
  resolveVessel,
  type VesselInfo,
} from "@/data/circulatory";
import type { InternalPart, Organ } from "@/types/anatomy";

export type HeartViewMode = "external" | "cutaway" | "transparent";
export type HeartSubModel = "heart" | "capillaries";
export type DigestiveViewMode = "external" | "cutaway" | "transparent";
export type DigestiveSubModel = "organ" | "micro";
export type UrinaryViewMode = "external" | "cutaway" | "transparent";
export type UrinarySubModel = "organ" | "nephron";
export type BrainViewMode =
  | "external"
  | "sagittal"
  | "coronal"
  | "horizontal"
  | "transparent"
  | "internal";
export type BrainSubModel = "brain" | "neuron" | "spinal_cord";
export type OrganAnimPhase =
  | "auto"
  | "atrial-systole"
  | "ventricular-systole"
  | "inhale"
  | "exhale"
  | "dendrite-soma"
  | "saltatory-axon"
  | "synapse-transfer";

interface FocusedOrganSceneProps {
  organ: Organ;
  selectedPartId: string | null;
  onSelectPart: (part: InternalPart | null) => void;
  isPlaying: boolean;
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
  animSpeed?: number;
  animPhase?: OrganAnimPhase;
}

function cardioPartToInternalPart(c: CardioRespPartInfo): InternalPart {
  return {
    id: c.id,
    meshName: c.meshName,
    nameUz: c.nameUz,
    nameLatin: c.nameLatin,
    descriptionUz: c.structureUz,
    functionUz: c.functionUz,
  };
}

function nervousPartToInternalPart(n: NervousPartInfo): InternalPart {
  return {
    id: n.id,
    meshName: n.meshPrefix,
    nameUz: n.nameUz,
    nameLatin: n.nameLatin,
    descriptionUz: n.structureUz,
    functionUz: n.functionUz,
  };
}

function digestivePartToInternalPart(d: DigestivePartInfo): InternalPart {
  return {
    id: d.id,
    meshName: d.meshName,
    nameUz: d.nameUz,
    nameLatin: d.nameLatin,
    descriptionUz: d.structureUz,
    functionUz: d.functionUz,
  };
}

function urinaryPartToInternalPart(u: UrinaryPartInfo): InternalPart {
  return {
    id: u.id,
    meshName: u.meshPrefix,
    nameUz: u.nameUz,
    nameLatin: u.nameLatin,
    descriptionUz: u.structureUz,
    functionUz: u.functionUz,
  };
}

function vesselPartToInternalPart(v: VesselInfo): InternalPart {
  return {
    id: v.id,
    meshName: v.meshPrefix,
    nameUz: v.nameUz,
    nameLatin: v.nameLatin,
    descriptionUz: `${v.originUz} → ${v.destinationUz}`,
    functionUz: v.functionUz,
  };
}

const DIGESTIVE_SLUGS = new Set([
  "esophagus",
  "stomach",
  "liver",
  "pancreas",
  "small-intestine",
  "large-intestine",
]);

function resolveOrganPart(
  meshName: string,
  organ: Organ,
): InternalPart | null {
  if (!meshName) return null;
  if (organ.slug === "heart" || organ.slug === "lungs") {
    if (organ.slug === "heart" && meshName.startsWith("Capillary_")) {
      const cap = resolveVessel(meshName);
      if (cap) return vesselPartToInternalPart(cap);
    }
    const cardio = resolveCardioRespPart(meshName, organ.slug);
    if (cardio) return cardioPartToInternalPart(cardio);
  }
  if (organ.slug === "brain") {
    const nerv = resolveNervousPart(meshName);
    if (nerv) return nervousPartToInternalPart(nerv);
  }
  if (DIGESTIVE_SLUGS.has(organ.slug)) {
    const dig = resolveDigestivePart(meshName, organ.slug);
    if (dig) return digestivePartToInternalPart(dig);
  }
  if (organ.slug === "kidneys" || organ.slug === "bladder") {
    const urin = resolveUrinaryPart(meshName, organ.slug);
    if (urin) return urinaryPartToInternalPart(urin);
  }
  return matchInternalPart(meshName, organ.internalParts);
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
  heartViewMode = "cutaway",
  heartSubModel = "heart",
  brainViewMode = "sagittal",
  brainSubModel = "brain",
  digestiveViewMode = "cutaway",
  digestiveSubModel = "organ",
  urinaryViewMode = "cutaway",
  urinarySubModel = "organ",
  alveoliZoom = false,
  animSpeed = 1,
  animPhase = "auto",
}: FocusedOrganSceneProps) {
  const activeModelUrl =
    organ.slug === "heart" && heartSubModel === "capillaries"
      ? "/assets/models/organs/capillaries.glb"
      : organ.slug === "brain" && brainSubModel === "neuron"
      ? "/assets/models/organs/neuron.glb"
      : organ.slug === "brain" && brainSubModel === "spinal_cord"
        ? "/assets/models/organs/spinal_cord.glb"
        : organ.slug === "liver" && digestiveSubModel === "micro"
          ? "/assets/models/organs/liver_lobule.glb"
          : organ.slug === "small-intestine" && digestiveSubModel === "micro"
            ? "/assets/models/organs/intestinal_villi.glb"
            : organ.slug === "kidneys" && urinarySubModel === "nephron"
              ? "/assets/models/organs/nephron.glb"
              : organ.modelUrl;
  const gltf = useGLTF(activeModelUrl);
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const simTimeRef = useRef(0);
  const bloodParticleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const airParticleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const nerveParticleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const digestiveParticleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const urinaryParticleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const heartRefsRef = useRef<{
    myoFront: THREE.Mesh | null;
    rightAtrium: THREE.Mesh | null;
    leftAtrium: THREE.Mesh | null;
    rightVentricle: THREE.Mesh | null;
    leftVentricle: THREE.Mesh | null;
    tricuspid: THREE.Mesh | null;
    mitral: THREE.Mesh | null;
    pulmonaryValve: THREE.Mesh | null;
    aorticValve: THREE.Mesh | null;
  }>({
    myoFront: null,
    rightAtrium: null,
    leftAtrium: null,
    rightVentricle: null,
    leftVentricle: null,
    tricuspid: null,
    mitral: null,
    pulmonaryValve: null,
    aorticValve: null,
  });
  const lungRefsRef = useRef<{
    lobes: THREE.Mesh[];
    diaphragm: THREE.Mesh | null;
    alveoli: THREE.Mesh | null;
    diaphragmRestY: number;
  }>({ lobes: [], diaphragm: null, alveoli: null, diaphragmRestY: 0 });
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);

  // Clone scene & normalize scale/center so every organ fills the focus stage cleanly
  const {
    sceneClone,
    normalizedScale,
    centerOffset,
    alveoliScale,
    alveoliOffset,
  } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    let alveoliMesh: THREE.Mesh | null = null;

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

        if (child.name === "Lungs_Alveoli_Cluster") {
          alveoliMesh = child;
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

    let aScale = scale;
    let aOffset = new THREE.Vector3(
      -center.x * scale,
      -center.y * scale,
      -center.z * scale,
    );
    if (alveoliMesh) {
      const aBox = new THREE.Box3().setFromObject(alveoliMesh);
      const aSize = new THREE.Vector3();
      const aCenter = new THREE.Vector3();
      aBox.getSize(aSize);
      aBox.getCenter(aCenter);
      const aMax = Math.max(aSize.x, aSize.y, aSize.z, 0.01);
      aScale = 1.15 / aMax;
      aOffset = new THREE.Vector3(
        -aCenter.x * aScale,
        -aCenter.y * aScale,
        -aCenter.z * aScale,
      );
    }

    return {
      sceneClone: clone,
      normalizedScale: scale,
      centerOffset: new THREE.Vector3(
        -center.x * scale,
        -center.y * scale,
        -center.z * scale,
      ),
      alveoliScale: aScale,
      alveoliOffset: aOffset,
    };
  }, [gltf.scene]);

  useEffect(() => {
    const hRefs = {
      myoFront: null as THREE.Mesh | null,
      rightAtrium: null as THREE.Mesh | null,
      leftAtrium: null as THREE.Mesh | null,
      rightVentricle: null as THREE.Mesh | null,
      leftVentricle: null as THREE.Mesh | null,
      tricuspid: null as THREE.Mesh | null,
      mitral: null as THREE.Mesh | null,
      pulmonaryValve: null as THREE.Mesh | null,
      aorticValve: null as THREE.Mesh | null,
    };
    const lRefs = {
      lobes: [] as THREE.Mesh[],
      diaphragm: null as THREE.Mesh | null,
      alveoli: null as THREE.Mesh | null,
      diaphragmRestY: 0,
    };

    sceneClone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const n = child.name;
        if (n === "Heart_Myocardium_Front") hRefs.myoFront = child;
        else if (n === "Heart_RightAtrium") hRefs.rightAtrium = child;
        else if (n === "Heart_LeftAtrium") hRefs.leftAtrium = child;
        else if (n === "Heart_RightVentricle") hRefs.rightVentricle = child;
        else if (n === "Heart_LeftVentricle") hRefs.leftVentricle = child;
        else if (n === "Heart_Valve_Tricuspid") hRefs.tricuspid = child;
        else if (n === "Heart_Valve_Mitral") hRefs.mitral = child;
        else if (n === "Heart_Valve_Pulmonary") hRefs.pulmonaryValve = child;
        else if (n === "Heart_Valve_Aortic") hRefs.aorticValve = child;
        else if (n.includes("Lobe") && n.startsWith("Lungs_")) {
          lRefs.lobes.push(child);
        } else if (n === "Resp_Diaphragm") {
          lRefs.diaphragm = child;
          lRefs.diaphragmRestY = child.position.y;
        } else if (n === "Lungs_Alveoli_Cluster") {
          lRefs.alveoli = child;
        }
      }
    });

    heartRefsRef.current = hRefs;
    lungRefsRef.current = lRefs;
  }, [sceneClone]);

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

  // Dispose cloned materials & free previous organ GLTF cache when organ/submodel changes
  useEffect(() => {
    const url = activeModelUrl;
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
  }, [sceneClone, activeModelUrl]);

  // Reset simulation time on replay
  useEffect(() => {
    simTimeRef.current = 0;
  }, [replayToken, organ.slug]);

  // Highlight selected/hovered internal part + apply heart cutaway/transparent & alveoli zoom
  useEffect(() => {
    sceneClone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const part = resolveOrganPart(child.name, organ);
        if (part && selectedPartId === part.id) {
          applyNaturalSelectionState(child, "selected");
        } else if (part && hoveredPartId === part.id) {
          applyNaturalSelectionState(child, "hovered");
        } else {
          applyNaturalSelectionState(child, "normal");
        }

        if (organ.slug === "heart" && child.name === "Heart_Myocardium_Front") {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (heartViewMode === "cutaway") {
            child.visible = false;
          } else if (heartViewMode === "transparent") {
            child.visible = true;
            mat.transparent = true;
            mat.opacity = 0.28;
            mat.depthWrite = false;
            mat.needsUpdate = true;
          } else {
            child.visible = true;
            mat.transparent = false;
            mat.opacity = 1.0;
            mat.depthWrite = true;
            mat.needsUpdate = true;
          }
        } else if (organ.slug === "lungs") {
          if (alveoliZoom) {
            child.visible = child.name === "Lungs_Alveoli_Cluster";
          } else {
            child.visible = true;
          }
        } else if (organ.slug === "brain" && brainSubModel === "brain") {
          const mat = child.material as THREE.MeshStandardMaterial;
          const n = child.name;
          const isCortex =
            n.startsWith("Brain_FrontalLobe") ||
            n.startsWith("Brain_ParietalLobe") ||
            n.startsWith("Brain_TemporalLobe") ||
            n.startsWith("Brain_OccipitalLobe");
          if (n === "Brain_Meninges") {
            child.visible =
              brainViewMode === "external" || brainViewMode === "transparent";
            mat.transparent = true;
            mat.opacity = 0.16;
            mat.depthWrite = false;
            mat.needsUpdate = true;
          } else if (n === "Brain_Ventricles") {
            child.visible = true;
            mat.transparent = true;
            mat.opacity = 0.65;
            mat.depthWrite = false;
            mat.needsUpdate = true;
          } else if (isCortex) {
            if (brainViewMode === "sagittal") {
              child.visible = !n.endsWith("_R");
              mat.transparent = false;
              mat.opacity = 1.0;
              mat.depthWrite = true;
            } else if (brainViewMode === "coronal") {
              child.visible = !n.startsWith("Brain_FrontalLobe");
              mat.transparent = false;
              mat.opacity = 1.0;
              mat.depthWrite = true;
            } else if (brainViewMode === "horizontal") {
              child.visible =
                !n.startsWith("Brain_ParietalLobe") &&
                !n.startsWith("Brain_FrontalLobe");
              mat.transparent = false;
              mat.opacity = 1.0;
              mat.depthWrite = true;
            } else if (brainViewMode === "transparent") {
              child.visible = true;
              mat.transparent = true;
              mat.opacity = 0.24;
              mat.depthWrite = false;
            } else if (brainViewMode === "internal") {
              child.visible = false;
            } else {
              child.visible = true;
              mat.transparent = false;
              mat.opacity = 1.0;
              mat.depthWrite = true;
            }
            mat.needsUpdate = true;
          } else {
            child.visible = true;
          }
        } else if (organ.slug === "brain" && brainSubModel === "neuron") {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (child.name === "Neuron_Soma" || child.name === "Neuron_Synapse") {
            mat.transparent = true;
            mat.opacity = child.name === "Neuron_Soma" ? 0.48 : 0.82;
            mat.depthWrite = false;
            mat.needsUpdate = true;
          }
        } else if (
          (organ.slug === "stomach" && child.name === "Stomach_Serosa_Front") ||
          (organ.slug === "esophagus" && child.name === "Esophagus_Muscularis")
        ) {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (digestiveViewMode === "cutaway") {
            child.visible = false;
          } else if (digestiveViewMode === "transparent") {
            child.visible = true;
            mat.transparent = true;
            mat.opacity = 0.28;
            mat.depthWrite = false;
            mat.needsUpdate = true;
          } else {
            child.visible = true;
            mat.transparent = false;
            mat.opacity = 1.0;
            mat.depthWrite = true;
            mat.needsUpdate = true;
          }
        } else if (
          organ.slug === "small-intestine" &&
          digestiveSubModel === "micro" &&
          child.name === "Villi_Epithelium"
        ) {
          const mat = child.material as THREE.MeshStandardMaterial;
          mat.transparent = true;
          mat.opacity = 0.62;
          mat.depthWrite = false;
          mat.needsUpdate = true;
        } else if (
          (organ.slug === "kidneys" &&
            urinarySubModel === "organ" &&
            child.name.startsWith("Kidney_Capsule")) ||
          (organ.slug === "bladder" && child.name === "Bladder_Wall_Front")
        ) {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (urinaryViewMode === "cutaway") {
            child.visible = false;
          } else if (urinaryViewMode === "transparent") {
            child.visible = true;
            mat.transparent = true;
            mat.opacity = 0.28;
            mat.depthWrite = false;
            mat.needsUpdate = true;
          } else {
            child.visible = true;
            mat.transparent = false;
            mat.opacity = 1.0;
            mat.depthWrite = true;
            mat.needsUpdate = true;
          }
        } else if (
          organ.slug === "heart" &&
          heartSubModel === "capillaries" &&
          (child.name === "Capillary_Wall" ||
            child.name === "Capillary_TissueExchange")
        ) {
          const mat = child.material as THREE.MeshStandardMaterial;
          mat.transparent = true;
          mat.opacity = child.name === "Capillary_Wall" ? 0.45 : 0.22;
          mat.depthWrite = false;
          mat.needsUpdate = true;
        } else if (
          organ.slug === "kidneys" &&
          urinarySubModel === "nephron" &&
          child.name === "Nephron_Corpuscle"
        ) {
          const mat = child.material as THREE.MeshStandardMaterial;
          mat.transparent = true;
          mat.opacity = 0.42;
          mat.depthWrite = false;
          mat.needsUpdate = true;
        }
      }
    });
  }, [
    sceneClone,
    organ,
    selectedPartId,
    hoveredPartId,
    heartViewMode,
    heartSubModel,
    brainViewMode,
    brainSubModel,
    digestiveViewMode,
    digestiveSubModel,
    urinaryViewMode,
    urinarySubModel,
    alveoliZoom,
  ]);

  useEffect(() => {
    document.body.style.cursor = hoveredPartId ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredPartId]);

  const activeScale =
    organ.slug === "lungs" && alveoliZoom ? alveoliScale : normalizedScale;
  const activeOffset =
    organ.slug === "lungs" && alveoliZoom ? alveoliOffset : centerOffset;

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05) * animSpeed;
    if (isPlaying && animPhase === "auto") {
      simTimeRef.current += dt;
    }

    if (
      organ.slug !== "heart" &&
      organ.slug !== "lungs" &&
      mixerRef.current &&
      gltf.animations.length > 0
    ) {
      if (isPlaying) mixerRef.current.update(dt);
      return;
    }

    const t = simTimeRef.current;

    if (organ.slug === "heart") {
      if (heartSubModel === "capillaries") {
        // Arteriole (-0.28) -> Capillary exchange -> Venule (+0.28)
        bloodParticleRefs.current.forEach((p, idx) => {
          if (!p) return;
          const u = ((t * 0.45 + idx * 0.125) % 1 + 1) % 1;
          const x = -0.26 + u * 0.52;
          const z = ((idx % 5) - 2) * 0.032 * Math.sin(u * Math.PI);
          p.position.set(x, 0.0, z);
        });
        return;
      }
      let c = (t * 0.85) % 1.0;
      if (animPhase === "atrial-systole") c = 0.18;
      else if (animPhase === "ventricular-systole") c = 0.58;

      const atrialPulse =
        c < 0.35 ? Math.sin((c / 0.35) * Math.PI) : 0;
      const ventPulse =
        c >= 0.35 && c < 0.78 ? Math.sin(((c - 0.35) / 0.43) * Math.PI) : 0;

      const hRefs = heartRefsRef.current;
      const setChamberScale = (m: THREE.Mesh | null, pulse: number) => {
        if (!m) return;
        const s = 1 - 0.075 * pulse;
        m.scale.set(s, 1 - 0.05 * pulse, s);
      };
      setChamberScale(hRefs.rightAtrium, atrialPulse);
      setChamberScale(hRefs.leftAtrium, atrialPulse);
      setChamberScale(hRefs.rightVentricle, ventPulse);
      setChamberScale(hRefs.leftVentricle, ventPulse);
      setChamberScale(hRefs.myoFront, ventPulse * 0.85);

      const avScale = ventPulse > 0.15 ? 0.65 : 1 + 0.16 * atrialPulse;
      const semiScale = ventPulse > 0.15 ? 1 + 0.18 * ventPulse : 0.68;
      if (hRefs.tricuspid)
        hRefs.tricuspid.scale.set(avScale, 1, avScale);
      if (hRefs.mitral) hRefs.mitral.scale.set(avScale, 1, avScale);
      if (hRefs.pulmonaryValve)
        hRefs.pulmonaryValve.scale.set(semiScale, 1, semiScale);
      if (hRefs.aorticValve)
        hRefs.aorticValve.scale.set(semiScale, 1, semiScale);

      // Educational directional blood-flow spheres (deoxygenated 0..3, oxygenated 4..7)
      bloodParticleRefs.current.forEach((p, idx) => {
        if (!p) return;
        const isOxy = idx >= 4;
        const u = ((t * 0.65 + (idx % 4) * 0.25) % 1 + 1) % 1;
        if (!isOxy) {
          // SVC (-0.04, 0.11, 0) -> RA (-0.045, 0.04, 0.01) -> RV (-0.025, -0.04, 0.02) -> PA (0.01, 0.10, 0.01)
          const x =
            u < 0.5
              ? -0.045 + 0.02 * (u * 2)
              : -0.025 + 0.035 * ((u - 0.5) * 2);
          const y =
            u < 0.45
              ? 0.105 - 0.145 * (u / 0.45)
              : -0.04 + 0.145 * ((u - 0.45) / 0.55);
          p.position.set(x, y, 0.025);
        } else {
          // PV (0.05, 0.06, -0.01) -> LA (0.04, 0.04, 0) -> LV (0.028, -0.04, 0.01) -> Aorta (0.005, 0.12, 0)
          const x =
            u < 0.5
              ? 0.048 - 0.02 * (u * 2)
              : 0.028 - 0.024 * ((u - 0.5) * 2);
          const y =
            u < 0.45
              ? 0.075 - 0.115 * (u / 0.45)
              : -0.04 + 0.165 * ((u - 0.45) / 0.55);
          p.position.set(x, y, 0.02);
        }
      });
    } else if (organ.slug === "lungs") {
      let inhale = 0.5 - 0.5 * Math.cos(t * 1.6);
      if (animPhase === "inhale") inhale = 1;
      else if (animPhase === "exhale") inhale = 0;

      const lRefs = lungRefsRef.current;
      for (const lobe of lRefs.lobes) {
        lobe.scale.set(
          1 + 0.055 * inhale,
          1 + 0.035 * inhale,
          1 + 0.055 * inhale,
        );
      }
      if (lRefs.diaphragm) {
        lRefs.diaphragm.position.y = lRefs.diaphragmRestY - 0.025 * inhale;
        lRefs.diaphragm.scale.set(1 + 0.04 * inhale, 1 - 0.14 * inhale, 1);
      }

      // Airflow or O2/CO2 gas exchange particles
      airParticleRefs.current.forEach((p, idx) => {
        if (!p) return;
        const u = ((t * 0.55 + idx * 0.16) % 1 + 1) % 1;
        if (alveoliZoom) {
          const angle = t * 1.4 + idx * 1.05;
          const rad = 0.022 + 0.012 * Math.sin(t * 2 + idx);
          p.position.set(
            Math.cos(angle) * rad,
            0.02 + Math.sin(angle * 0.7) * 0.02,
            Math.sin(angle) * rad,
          );
        } else {
          const goingDown = animPhase === "inhale" || (animPhase === "auto" && Math.sin(t * 1.6) >= 0);
          const prog = goingDown ? u : 1 - u;
          const y = 0.24 - prog * 0.22;
          const spread = prog > 0.6 ? ((idx % 2 === 0 ? -1 : 1) * (prog - 0.6) * 0.18) : 0;
          p.position.set(spread, y, 0.02);
        }
      });
    } else if (organ.slug === "brain") {
      // Educational nerve impulse propagation (brain / neuron / spinal cord)
      nerveParticleRefs.current.forEach((p, idx) => {
        if (!p) return;
        let u = ((t * 0.6 + idx * 0.16) % 1 + 1) % 1;
        if (brainSubModel === "neuron") {
          if (animPhase === "dendrite-soma") u = 0.15 + (idx % 3) * 0.08;
          else if (animPhase === "saltatory-axon") u = 0.4 + (idx % 3) * 0.15;
          else if (animPhase === "synapse-transfer") u = 0.88 + (idx % 3) * 0.04;
          // Dendrites (-0.52 -> -0.35) -> Soma (-0.35) -> Axon + Nodes of Ranvier (-0.27 -> 0.34) -> Terminals/Synapse (0.34 -> 0.50)
          const x = -0.52 + u * 1.02;
          const y =
            u < 0.2
              ? ((idx % 2 === 0 ? 1 : -1) * (0.2 - u) * 0.45)
              : u > 0.82
                ? ((idx % 2 === 0 ? 1 : -1) * (u - 0.82) * 0.25)
                : Math.sin(u * 12) * 0.004;
          p.position.set(x, y, 0.015);
        } else if (brainSubModel === "spinal_cord") {
          // Sensory dorsal root -> gray matter -> ascending white matter
          const z = -0.055 + u * 0.11;
          const x = idx % 2 === 0 ? 0.018 : -0.018;
          p.position.set(x, idx < 3 ? 0.025 : -0.025, z);
        } else {
          // Brainstem -> Thalamus -> Cortex relay
          const prog = idx < 3 ? u : 1 - u;
          const y = 0.014 - prog * 0.025;
          const z = -0.052 + prog * 0.082;
          p.position.set(0.0, y, z);
        }
      });
    } else if (DIGESTIVE_SLUGS.has(organ.slug)) {
      if (isPlaying && groupRef.current && digestiveSubModel === "organ") {
        const wave = 1 + 0.015 * Math.sin(t * 2.1);
        groupRef.current.scale.set(
          activeScale * wave,
          activeScale * (2 - wave),
          activeScale * wave,
        );
      }
      digestiveParticleRefs.current.forEach((p, idx) => {
        if (!p) return;
        const u = ((t * 0.45 + idx * 0.2) % 1 + 1) % 1;
        if (organ.slug === "esophagus") {
          p.position.set(0.015 * u, -0.01 * u, 0.19 - u * 0.40);
        } else if (organ.slug === "stomach") {
          const ang = u * Math.PI * 0.9;
          p.position.set(
            0.018 * Math.sin(ang) - 0.045 * u * u,
            -0.01,
            0.04 - u * 0.075,
          );
        } else if (organ.slug === "liver") {
          if (digestiveSubModel === "micro") {
            const a = idx * (Math.PI / 2.5);
            p.position.set(Math.cos(a) * 0.09 * (1 - u), Math.sin(a) * 0.09 * (1 - u), (idx % 3 - 1) * 0.025);
          } else {
            p.position.set(-0.014 + u * 0.02, -0.028 + u * 0.02, -0.025 - u * 0.038);
          }
        } else if (organ.slug === "pancreas") {
          p.position.set(0.06 - u * 0.10, -0.004, 0.018 - u * 0.030);
        } else if (organ.slug === "small-intestine") {
          if (digestiveSubModel === "micro") {
            p.position.set(((idx % 3) - 1) * 0.055, ((idx % 2) - 0.5) * 0.05, 0.12 - u * 0.14);
          } else {
            p.position.set(0.04 * Math.sin(u * Math.PI * 4), -0.01, 0.12 - u * 0.16);
          }
        } else {
          // large-intestine: Cecum -> Ascending -> Transverse -> Descending -> Rectum
          if (u < 0.3) {
            p.position.set(-0.082, -0.008, -0.04 + (u / 0.3) * 0.155);
          } else if (u < 0.6) {
            const tu = (u - 0.3) / 0.3;
            p.position.set(-0.08 + tu * 0.162, -0.025, 0.11);
          } else {
            const du = (u - 0.6) / 0.4;
            p.position.set(0.082 * (1 - du), 0.02 * du, 0.12 - du * 0.27);
          }
        }
      });
    } else if (organ.slug === "kidneys" || organ.slug === "bladder") {
      if (isPlaying && groupRef.current && organ.slug === "bladder") {
        // Rhythmic filling & voiding contraction cycle
        const fill = 1 + 0.06 * Math.sin(t * 1.4);
        groupRef.current.scale.set(
          activeScale * fill,
          activeScale * fill,
          activeScale * fill,
        );
      }
      urinaryParticleRefs.current.forEach((p, idx) => {
        if (!p) return;
        const u = ((t * 0.5 + idx * 0.16) % 1 + 1) % 1;
        if (organ.slug === "kidneys" && urinarySubModel === "nephron") {
          // Glomerular filtration -> PCT -> Loop of Henle -> DCT -> Collecting Duct
          if (u < 0.25) {
            p.position.set(-0.26 + (u / 0.25) * 0.12, 0.0, 0.16);
          } else if (u < 0.55) {
            const lu = (u - 0.25) / 0.30;
            p.position.set(0.0 + lu * 0.055, 0.0, 0.07 - Math.sin(lu * Math.PI) * 0.25);
          } else if (u < 0.80) {
            const du = (u - 0.55) / 0.25;
            p.position.set(0.06 + du * 0.115, 0.0, 0.12);
          } else {
            const cu = (u - 0.80) / 0.20;
            p.position.set(0.175, 0.0, 0.16 - cu * 0.34);
          }
        } else if (organ.slug === "kidneys") {
          const s = idx % 2 === 0 ? 1 : -1;
          if (u < 0.45) {
            // Renal artery -> cortex filtration
            p.position.set(s * (0.01 + (u / 0.45) * 0.055), -0.004, 0.0);
          } else {
            // Pelvis -> ureter descent
            const uu = (u - 0.45) / 0.55;
            p.position.set(s * (0.044 - uu * 0.014), -0.005, -uu * 0.08);
          }
        } else {
          // Bladder: urine entering from ureters -> bladder -> urethra
          const s = idx % 2 === 0 ? 1 : -1;
          if (u < 0.5) {
            p.position.set(s * 0.016 * (1 - u * 2), 0.0, 0.028 - u * 0.05);
          } else {
            p.position.set(0.0, 0.0, -0.015 - (u - 0.5) * 0.11);
          }
        }
      });
    } else if (
      isPlaying &&
      groupRef.current &&
      (organ.slug === "stomach" ||
        organ.slug === "small-intestine" ||
        organ.slug === "large-intestine")
    ) {
      const elapsed = clock.getElapsedTime();
      const wave = 1 + 0.018 * Math.sin(elapsed * 2.0);
      groupRef.current.scale.set(
        activeScale * wave,
        activeScale * (2 - wave),
        activeScale * wave,
      );
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    const part = resolveOrganPart(e.object.name, organ);
    onSelectPart(part);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const part = resolveOrganPart(e.object.name, organ);
    setHoveredPartId(part ? part.id : null);
  };

  return (
    <group
      ref={groupRef}
      position={[activeOffset.x, activeOffset.y, activeOffset.z]}
      scale={[activeScale, activeScale, activeScale]}
    >
      <primitive
        object={sceneClone}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={() => setHoveredPartId(null)}
      />

      {organ.slug === "heart" &&
        (heartViewMode !== "external" || heartSubModel === "capillaries") &&
        [0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
          <mesh
            key={`blood-p-${idx}`}
            ref={(el) => {
              bloodParticleRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.0055, 10, 10]} />
            <meshStandardMaterial
              color={idx < 4 ? "#38bdf8" : "#ef4444"}
              emissive={idx < 4 ? "#0284c7" : "#b91c1c"}
              emissiveIntensity={0.7}
            />
          </mesh>
        ))}

      {organ.slug === "lungs" &&
        [0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh
            key={`air-p-${idx}`}
            ref={(el) => {
              airParticleRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[alveoliZoom ? 0.0035 : 0.006, 10, 10]} />
            <meshStandardMaterial
              color={
                alveoliZoom
                  ? idx % 2 === 0
                    ? "#ef4444"
                    : "#60a5fa"
                  : "#22d3ee"
              }
              emissive={
                alveoliZoom
                  ? idx % 2 === 0
                    ? "#dc2626"
                    : "#2563eb"
                  : "#0891b2"
              }
              emissiveIntensity={0.65}
            />
          </mesh>
        ))}

      {organ.slug === "brain" &&
        [0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh
            key={`nerve-p-${idx}`}
            ref={(el) => {
              nerveParticleRefs.current[idx] = el;
            }}
          >
            <sphereGeometry
              args={[
                brainSubModel === "neuron"
                  ? 0.014
                  : brainSubModel === "spinal_cord"
                    ? 0.004
                    : 0.0045,
                10,
                10,
              ]}
            />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#facc15" : "#22d3ee"}
              emissive={idx % 2 === 0 ? "#eab308" : "#06b6d4"}
              emissiveIntensity={0.9}
            />
          </mesh>
        ))}

      {DIGESTIVE_SLUGS.has(organ.slug) &&
        [0, 1, 2, 3, 4].map((idx) => (
          <mesh
            key={`dig-p-${idx}`}
            ref={(el) => {
              digestiveParticleRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.005, 10, 10]} />
            <meshStandardMaterial
              color={
                organ.slug === "liver"
                  ? "#4ade80"
                  : organ.slug === "pancreas"
                    ? "#facc15"
                    : "#fb923c"
              }
              emissive={
                organ.slug === "liver"
                  ? "#16a34a"
                  : organ.slug === "pancreas"
                    ? "#ca8a04"
                    : "#ea580c"
              }
              emissiveIntensity={0.85}
            />
          </mesh>
        ))}

      {(organ.slug === "kidneys" || organ.slug === "bladder") &&
        [0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh
            key={`urin-p-${idx}`}
            ref={(el) => {
              urinaryParticleRefs.current[idx] = el;
            }}
          >
            <sphereGeometry
              args={[
                urinarySubModel === "nephron" ? 0.007 : 0.0045,
                10,
                10,
              ]}
            />
            <meshStandardMaterial
              color={
                organ.slug === "kidneys" && idx < 2 ? "#ef4444" : "#fde047"
              }
              emissive={
                organ.slug === "kidneys" && idx < 2 ? "#dc2626" : "#eab308"
              }
              emissiveIntensity={0.85}
            />
          </mesh>
        ))}
    </group>
  );
}

