import * as THREE from "three";

export type PbrSurfaceKind = "bone" | "organ" | "muscle";

interface CachedMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const mapCache = new Map<string, CachedMaps>();

function buildTexturePair(kind: PbrSurfaceKind, size: number): CachedMaps {
  const nCanvas = document.createElement("canvas");
  const rCanvas = document.createElement("canvas");
  nCanvas.width = rCanvas.width = size;
  nCanvas.height = rCanvas.height = size;

  const nCtx = nCanvas.getContext("2d")!;
  const rCtx = rCanvas.getContext("2d")!;

  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const nData = nImg.data;
  const rData = rImg.data;

  // Deterministic multi-octave height field for organic PBR surface relief
  const heights = new Float32Array(size * size);
  const freq1 = kind === "muscle" ? 18 : kind === "bone" ? 28 : 14;
  const freq2 = kind === "muscle" ? 64 : 42;

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      let h = 0;
      if (kind === "muscle") {
        // Longitudinal striated muscle fibers
        h =
          0.55 * Math.sin(nx * freq1 + Math.sin(ny * 3) * 0.6) +
          0.30 * Math.sin(nx * freq2 + ny * 4) +
          0.15 * Math.cos(ny * 12);
      } else if (kind === "bone") {
        // Fine cortical Haversian grain + subtle porosity
        h =
          0.45 * Math.sin(nx * freq1) * Math.cos(ny * 8) +
          0.35 * Math.sin((nx + ny) * freq2) +
          0.20 * Math.cos(nx * 53 - ny * 47);
      } else {
        // Organic lobular/mucosal cellular micro-relief
        h =
          0.50 * Math.sin(nx * freq1 + Math.cos(ny * freq1)) +
          0.32 * Math.cos(ny * freq2 - nx * 11) +
          0.18 * Math.sin((nx - ny) * 29);
      }
      heights[y * size + x] = h;
    }
  }

  const strength = kind === "organ" ? 2.4 : kind === "muscle" ? 2.1 : 1.7;
  for (let y = 0; y < size; y++) {
    const yPrev = (y - 1 + size) % size;
    const yNext = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xPrev = (x - 1 + size) % size;
      const xNext = (x + 1) % size;
      const dx = (heights[y * size + xNext] - heights[y * size + xPrev]) * strength;
      const dy = (heights[yNext * size + x] - heights[yPrev * size + x]) * strength;
      const len = Math.hypot(-dx, -dy, 1.0);
      const idx = (y * size + x) * 4;

      nData[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      nData[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      nData[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
      nData[idx + 3] = 255;

      const baseR = kind === "organ" ? 95 : kind === "muscle" ? 115 : 148;
      const roughByte = Math.max(
        35,
        Math.min(230, Math.round(baseR + heights[y * size + x] * 28)),
      );
      rData[idx] = roughByte;
      rData[idx + 1] = roughByte;
      rData[idx + 2] = roughByte;
      rData[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  for (const tex of [normalMap, roughnessMap]) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(kind === "organ" ? 3 : 2, kind === "organ" ? 3 : 2);
    tex.needsUpdate = true;
  }
  return { normalMap, roughnessMap };
}

/**
 * Return cached adaptive-resolution procedural normal + roughness maps
 * (512px on mobile/low-end, 1024px–2048px on desktop/4K screens).
 */
export function getAdaptivePbrMaps(kind: PbrSurfaceKind): CachedMaps {
  const isDesktopHigh =
    typeof window !== "undefined" &&
    window.innerWidth >= 1024 &&
    (window.devicePixelRatio ?? 1) >= 1;
  const size = isDesktopHigh ? 1024 : 512;
  const key = `${kind}:${size}`;
  let cached = mapCache.get(key);
  if (!cached) {
    cached = buildTexturePair(kind, size);
    mapCache.set(key, cached);
  }
  return cached;
}

export function applyPbrMapsToMaterial(
  mat: THREE.MeshStandardMaterial,
  kind: PbrSurfaceKind,
): void {
  const { normalMap, roughnessMap } = getAdaptivePbrMaps(kind);
  mat.normalMap = normalMap;
  mat.roughnessMap = roughnessMap;
  mat.normalScale = new THREE.Vector2(
    kind === "organ" ? 0.35 : 0.28,
    kind === "organ" ? 0.35 : 0.28,
  );
  mat.needsUpdate = true;
}

