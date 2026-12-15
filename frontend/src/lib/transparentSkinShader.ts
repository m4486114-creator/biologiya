import * as THREE from "three";

interface SkinOriginals {
  colorHex: number;
  roughness: number;
  metalness: number;
  vertexColors: boolean;
  envMapIntensity: number;
}

interface SkinGlassUniforms {
  uSkinGlassMode: { value: number };
  uSkinOpacity: { value: number };
}

/**
 * Snapshots original PBR skin properties once so switching between opaque
 * natural skin (100%) and crystal-clear Fresnel glass shell (< 98%) is lossless.
 */
export function snapshotSkinOriginals(mat: THREE.MeshStandardMaterial): void {
  if (mat.userData.__origSkin) return;
  const orig: SkinOriginals = {
    colorHex: mat.color.getHex(),
    roughness: mat.roughness,
    metalness: mat.metalness,
    vertexColors: mat.vertexColors,
    envMapIntensity: mat.envMapIntensity ?? 1.0,
  };
  mat.userData.__origSkin = orig;
}

function ensureSkinGlassShader(
  mat: THREE.MeshStandardMaterial,
): SkinGlassUniforms {
  if (mat.userData.__skinGlassUniforms) {
    return mat.userData.__skinGlassUniforms as SkinGlassUniforms;
  }

  const uniforms: SkinGlassUniforms = {
    uSkinGlassMode: { value: 0.0 },
    uSkinOpacity: { value: 1.0 },
  };
  mat.userData.__skinGlassUniforms = uniforms;

  const prevOnBeforeCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => "skin-fresnel-glass-v1";
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevOnBeforeCompile) {
      prevOnBeforeCompile.call(mat, shader, renderer);
    }
    shader.uniforms.uSkinGlassMode = uniforms.uSkinGlassMode;
    shader.uniforms.uSkinOpacity = uniforms.uSkinOpacity;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uSkinGlassMode;
uniform float uSkinOpacity;`,
      )
      .replace(
        "#include <dithering_fragment>",
        `if (uSkinGlassMode > 0.5) {
  vec3 viewDir = normalize(vViewPosition);
  float ndotv = clamp(abs(dot(normal, viewDir)), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 1.85);
  float centerAlpha = uSkinOpacity * 0.05;
  float rimAlpha = clamp(uSkinOpacity * 1.45, 0.14, 0.72);
  float glassAlpha = mix(centerAlpha, rimAlpha, fresnel);
  vec3 rimTint = mix(gl_FragColor.rgb * 0.45, vec3(0.76, 0.89, 0.98), 0.72);
  gl_FragColor = vec4(rimTint, glassAlpha);
}
#include <dithering_fragment>`,
      );
  };

  return uniforms;
}

/**
 * Applies either natural opaque skin (opacity >= 0.98), crystal-clear Fresnel
 * glass shell (0.02 < opacity < 0.98), or hidden (opacity <= 0.02).
 */
export function applySkinTransparencyState(
  mesh: THREE.Mesh,
  mat: THREE.MeshStandardMaterial,
  opacity: number,
  renderOrder = 8,
): void {
  snapshotSkinOriginals(mat);
  const uniforms = ensureSkinGlassShader(mat);
  const orig = mat.userData.__origSkin as SkinOriginals;

  if (opacity <= 0.02) {
    mesh.visible = false;
    uniforms.uSkinGlassMode.value = 0.0;
    uniforms.uSkinOpacity.value = 0.0;
    return;
  }

  mesh.visible = true;
  mat.depthTest = true;
  mat.side = THREE.FrontSide;

  if (opacity >= 0.98) {
    uniforms.uSkinGlassMode.value = 0.0;
    uniforms.uSkinOpacity.value = 1.0;
    mat.color.setHex(orig.colorHex);
    mat.roughness = orig.roughness;
    mat.metalness = orig.metalness;
    mat.vertexColors = orig.vertexColors;
    mat.envMapIntensity = orig.envMapIntensity;
    mat.opacity = 1.0;
    mat.transparent = false;
    mat.depthWrite = true;
    mesh.renderOrder = 0;
  } else {
    uniforms.uSkinGlassMode.value = 1.0;
    uniforms.uSkinOpacity.value = opacity;
    mat.color.setHex(0xdbeafe);
    mat.roughness = 0.08;
    mat.metalness = 0.04;
    mat.vertexColors = false;
    mat.envMapIntensity = 1.35;
    mat.opacity = 1.0;
    mat.transparent = true;
    mat.depthWrite = false;
    mesh.renderOrder = renderOrder;
  }

  mat.needsUpdate = true;
}

