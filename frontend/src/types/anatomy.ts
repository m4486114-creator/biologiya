export interface InternalPart {
  id: string;
  meshName: string;
  nameUz: string;
  nameLatin: string;
  descriptionUz: string;
  functionUz: string;
}

export interface OrganConnection {
  targetSlug: string;
  targetNameUz: string;
  relationUz: string;
}

export interface CameraFocus {
  position: [number, number, number];
  target: [number, number, number];
  zoomDistance: number;
}

export interface Organ {
  slug: string;
  meshId: string;
  nameUz: string;
  nameLatin: string;
  systemSlug: string;
  locationUz: string;
  functionUz: string;
  howItWorksUz: string;
  compositionUz: string;
  connectionsUz: OrganConnection[];
  modelUrl: string;
  animationUrl: string;
  animationName: string;
  animationDescriptionUz: string;
  cameraFocus: CameraFocus;
  internalParts: InternalPart[];
  order: number;
}

export interface Bone {
  slug: string;
  groupSlug: string;
  groupNameUz: string;
  meshId: string;
  nameUz: string;
  nameLatin: string;
  side: string;
  locationUz: string;
  functionUz: string;
  structureUz: string;
  articulationsUz: string;
  modelUrl: string;
  order: number;
}

export interface AnatomySystem {
  slug: string;
  nameUz: string;
  nameLatin: string;
  descriptionUz: string;
  layerOrder: number;
  colorHex: string;
  modelUrl?: string;
}

export type LayerKey =
  | "skin"
  | "muscles"
  | "skeleton"
  | "vessels"
  | "nerves"
  | "lymph"
  | "organs";

export type LayerVisibility = Record<LayerKey, boolean>;

export type CameraPreset = "front" | "back" | "left" | "right" | "top" | "bottom";
