import type { Bone } from "@/types/anatomy";

const EXACT_BONE_TRANSLATIONS: Record<string, { ru: string; en: string }> = {
  frontal: { ru: "Лобная кость", en: "Frontal bone" },
  "parietal-left": { ru: "Левая теменная кость", en: "Left parietal bone" },
  "parietal-right": { ru: "Правая теменная кость", en: "Right parietal bone" },
  "temporal-left": { ru: "Левая височная кость", en: "Left temporal bone" },
  "temporal-right": { ru: "Правая височная кость", en: "Right temporal bone" },
  occipital: { ru: "Затылочная кость", en: "Occipital bone" },
  sphenoid: { ru: "Клиновидная кость", en: "Sphenoid bone" },
  ethmoid: { ru: "Решётчатая кость", en: "Ethmoid bone" },
  "nasal-left": { ru: "Левая носовая кость", en: "Left nasal bone" },
  "nasal-right": { ru: "Правая носовая кость", en: "Right nasal bone" },
  "zygomatic-left": { ru: "Левая скуловая кость", en: "Left zygomatic bone" },
  "zygomatic-right": { ru: "Правая скуловая кость", en: "Right zygomatic bone" },
  "maxilla-left": { ru: "Левая верхняя челюсть", en: "Left maxilla" },
  "maxilla-right": { ru: "Правая верхняя челюсть", en: "Right maxilla" },
  mandible: { ru: "Нижняя челюсть", en: "Mandible" },
  hyoid: { ru: "Подъязычная кость", en: "Hyoid bone" },
  sternum: { ru: "Грудина", en: "Sternum" },
  sacrum: { ru: "Крестец", en: "Sacrum" },
  coccyx: { ru: "Копчик", en: "Coccyx" },
  "clavicle-left": { ru: "Левая ключица", en: "Left clavicle" },
  "clavicle-right": { ru: "Правая ключица", en: "Right clavicle" },
  "scapula-left": { ru: "Левая лопатка", en: "Left scapula" },
  "scapula-right": { ru: "Правая лопатка", en: "Right scapula" },
  "humerus-left": { ru: "Левая плечевая кость", en: "Left humerus" },
  "humerus-right": { ru: "Правая плечевая кость", en: "Right humerus" },
  "radius-left": { ru: "Левая лучевая кость", en: "Left radius" },
  "radius-right": { ru: "Правая лучевая кость", en: "Right radius" },
  "ulna-left": { ru: "Левая локтевая кость", en: "Left ulna" },
  "ulna-right": { ru: "Правая локтевая кость", en: "Right ulna" },
  "pelvis-left": { ru: "Левая тазовая кость", en: "Left pelvic bone (os coxae)" },
  "pelvis-right": { ru: "Правая тазовая кость", en: "Right pelvic bone (os coxae)" },
  "femur-left": { ru: "Левая бедренная кость", en: "Left femur" },
  "femur-right": { ru: "Правая бедренная кость", en: "Right femur" },
  "patella-left": { ru: "Левый надколенник", en: "Left patella" },
  "patella-right": { ru: "Правый надколенник", en: "Right patella" },
  "tibia-left": { ru: "Левая большеберцовая кость", en: "Left tibia" },
  "tibia-right": { ru: "Правая большеберцовая кость", en: "Right tibia" },
  "fibula-left": { ru: "Левая малоберцовая кость", en: "Left fibula" },
  "fibula-right": { ru: "Правая малоберцовая кость", en: "Right fibula" },
};

export function getBoneNames(bone: Bone): {
  uz: string;
  ru: string;
  en: string;
  latin: string;
} {
  const exact = EXACT_BONE_TRANSLATIONS[bone.slug];
  if (exact) {
    return {
      uz: bone.nameUz,
      ru: exact.ru,
      en: exact.en,
      latin: bone.nameLatin,
    };
  }

  const sideRu = bone.side.includes("chap")
    ? "Левая "
    : bone.side.includes("o‘ng")
      ? "Правая "
      : "";
  const sideEn = bone.side.includes("chap")
    ? "Left "
    : bone.side.includes("o‘ng")
      ? "Right "
      : "";

  if (bone.slug.startsWith("rib-")) {
    const num = bone.slug.split("-")[1] ?? "";
    return {
      uz: bone.nameUz,
      ru: `${sideRu}ребро №${num}`,
      en: `${sideEn}rib #${num}`,
      latin: bone.nameLatin,
    };
  }
  if (bone.groupSlug === "spine") {
    return {
      uz: bone.nameUz,
      ru: `Позвонок (${bone.nameLatin})`,
      en: `Vertebra (${bone.nameLatin})`,
      latin: bone.nameLatin,
    };
  }
  if (bone.slug.includes("metacarpal") || bone.slug.includes("carpal") || bone.slug.includes("phalanx-hand")) {
    return {
      uz: bone.nameUz,
      ru: `${sideRu}кость кисти (${bone.nameLatin})`,
      en: `${sideEn}hand bone (${bone.nameLatin})`,
      latin: bone.nameLatin,
    };
  }
  if (bone.slug.includes("metatarsal") || bone.slug.includes("tarsal") || bone.slug.includes("phalanx-foot")) {
    return {
      uz: bone.nameUz,
      ru: `${sideRu}кость стопы (${bone.nameLatin})`,
      en: `${sideEn}foot bone (${bone.nameLatin})`,
      latin: bone.nameLatin,
    };
  }

  return {
    uz: bone.nameUz,
    ru: bone.nameLatin,
    en: bone.nameLatin,
    latin: bone.nameLatin,
  };
}

