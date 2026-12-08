import * as THREE from "three";

const OUTLINE_TAG = "__selectionOutline";

/**
 * Snapshot original material color and roughness once at clone time
 * so selection darkening and deselection restoration are exact and lossless.
 */
export function snapshotMaterialOriginals(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  if (std.color && !std.userData.origColor) {
    std.userData.origColor = std.color.clone();
  }
  if (typeof std.roughness === "number" && std.userData.origRoughness === undefined) {
    std.userData.origRoughness = std.roughness;
  }
}

/**
 * Apply natural selection shading:
 * - selected: keeps natural hue, slightly darkened (factor 0.68), subtle silhouette outline, zero neon glow
 * - hovered: slight natural darkening (factor 0.85), no outline
 * - normal: exact original color restored
 */
export function applyNaturalSelectionState(
  mesh: THREE.Mesh,
  state: "selected" | "hovered" | "normal",
): void {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    const std = m as THREE.MeshStandardMaterial | undefined;
    if (!std) continue;
    snapshotMaterialOriginals(std);
    const origColor = std.userData.origColor as THREE.Color | undefined;
    if (origColor) {
      if (state === "selected") {
        std.color.copy(origColor).multiplyScalar(0.68);
      } else if (state === "hovered") {
        std.color.copy(origColor).multiplyScalar(0.85);
      } else {
        std.color.copy(origColor);
      }
    }
    if ("emissive" in std) {
      std.emissive.setHex(0x000000);
      std.emissiveIntensity = 0.0;
    }
  }

  // Manage subtle silhouette outline child mesh on selected part
  let outline = mesh.children.find((c) => c.userData[OUTLINE_TAG]) as
    | THREE.Mesh
    | undefined;

  if (state === "selected") {
    if (!outline) {
      if (!mesh.geometry.boundingBox) {
        mesh.geometry.computeBoundingBox();
      }
      const center = new THREE.Vector3();
      mesh.geometry.boundingBox?.getCenter(center);

      const outlineScale = 1.022;
      const outlineMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 2,
      });
      outline = new THREE.Mesh(mesh.geometry, outlineMat);
      outline.userData[OUTLINE_TAG] = true;
      outline.scale.setScalar(outlineScale);
      outline.position.copy(center).multiplyScalar(1 - outlineScale);
      outline.renderOrder = 4;
      outline.frustumCulled = false;
      outline.raycast = () => {};
      mesh.add(outline);
    }
    outline.visible = true;
  } else if (outline) {
    outline.visible = false;
  }
}

