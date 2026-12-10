import type { Bone } from "@/types/anatomy";

const SKULL_MESH_TO_SLUG: Record<string, string> = {
  Skeleton_Skull_Frontal: "frontal",
  Skeleton_Skull_Parietal_L: "parietal-left",
  Skeleton_Skull_Parietal_R: "parietal-right",
  Skeleton_Skull_Temporal_L: "temporal-left",
  Skeleton_Skull_Temporal_R: "temporal-right",
  Skeleton_Skull_Occipital: "occipital",
  Skeleton_Skull_Sphenoid: "sphenoid",
  Skeleton_Skull_Ethmoid: "ethmoid",
  Skeleton_Skull_Nasal: "nasal-left",
  Skeleton_Skull_Zygomatic_L: "zygomatic-left",
  Skeleton_Skull_Zygomatic_R: "zygomatic-right",
  Skeleton_Skull_Maxilla: "maxilla-left",
  Skeleton_Jaw: "mandible",
};

export function resolveSkullMeshSlug(meshName: string): string | null {
  return SKULL_MESH_TO_SLUG[meshName] ?? null;
}

/**
 * Matches a single 3D mesh name to a Bone record without prefix collisions
 * (e.g. Rib 1 will NOT match Rib 10, Left Femur will NOT match Right Femur).
 */
export function matchesBoneMesh(meshName: string, bone: Bone): boolean {
  if (!meshName.startsWith("Skeleton_")) return false;

  const skullSlug = SKULL_MESH_TO_SLUG[meshName];
  if (skullSlug) {
    if (skullSlug === bone.slug) return true;
    if (
      meshName === "Skeleton_Skull_Nasal" &&
      (bone.slug === "nasal-left" || bone.slug === "nasal-right")
    ) {
      return true;
    }
    if (
      meshName === "Skeleton_Skull_Maxilla" &&
      (bone.slug === "maxilla-left" || bone.slug === "maxilla-right")
    ) {
      return true;
    }
    return false;
  }

  // Teeth belong to maxilla/mandible
  if (meshName.startsWith("Skeleton_Teeth_Upper")) {
    return bone.slug === "maxilla-left" || bone.slug === "maxilla-right";
  }
  if (meshName.startsWith("Skeleton_Teeth_Lower")) {
    return bone.slug === "mandible";
  }

  // Exact rib match: Skeleton_Rib_L_5 vs rib-5-left
  const ribMatch = meshName.match(/^Skeleton_Rib_([LR])_(\d+)$/);
  if (ribMatch) {
    const ribSide = ribMatch[1] === "L" ? "left" : "right";
    const ribNum = ribMatch[2];
    return bone.slug === `rib-${ribNum}-${ribSide}`;
  }

  // Side check when bone has left/right side
  const meshSide = meshName.includes("_L")
    ? "chap"
    : meshName.includes("_R")
      ? "o‘ng"
      : null;
  if (meshSide && bone.side !== "markaziy" && !bone.side.toLowerCase().includes(meshSide)) {
    return false;
  }

  if (meshName === bone.meshId) return true;
  if (meshName === `${bone.meshId}_L` && bone.side.toLowerCase().includes("chap")) {
    return true;
  }
  if (meshName === `${bone.meshId}_R` && bone.side.toLowerCase().includes("o‘ng")) {
    return true;
  }

  // Grouped meshes (hand/foot/clavicle/scapula/patella/pelvis/sacrum)
  if (meshName.startsWith("Skeleton_Hand_") && bone.groupSlug === "upper-limb") {
    return (
      bone.slug.startsWith("metacarpal-") ||
      bone.slug.startsWith("phalanx-hand") ||
      bone.slug.startsWith("carpal-")
    ) && meshName.endsWith(bone.side.includes("chap") ? "_L" : "_R");
  }
  if (meshName.startsWith("Skeleton_Foot_") && bone.groupSlug === "lower-limb") {
    return (
      bone.slug.startsWith("metatarsal-") ||
      bone.slug.startsWith("phalanx-foot") ||
      bone.slug.startsWith("tarsal-")
    ) && meshName.endsWith(bone.side.includes("chap") ? "_L" : "_R");
  }

  // Exact prefix followed by end or underscore (prevents Rib_1 matching Rib_10)
  return (
    meshName === bone.meshId ||
    meshName.startsWith(`${bone.meshId}_`)
  );
}

