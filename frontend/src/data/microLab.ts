export type MicroSpecimenId =
  | "cell"
  | "dna"
  | "neuron"
  | "nephron"
  | "capillaries"
  | "villi"
  | "lobule"
  | "immune";

export interface MicroPartInfo {
  id: string;
  specimen: "cell" | "dna";
  meshPrefix: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  latinName: string;
  descriptionUz: string;
  functionUz: string;
}

export interface MicroSpecimenMeta {
  id: MicroSpecimenId;
  modelUrl: string;
  titleUz: string;
  titleRu: string;
  titleEn: string;
  subtitleUz: string;
  summaryUz: string;
}

export const MICRO_SPECIMENS: MicroSpecimenMeta[] = [
  {
    id: "cell",
    modelUrl: "/assets/models/organs/cell.glb",
    titleUz: "Inson hujayrasi (3D kesim)",
    titleRu: "Клетка человека (3D срез)",
    titleEn: "Human Cell (3D Cutaway)",
    subtitleUz: "Yadro, mitoxondriya, ER, Golji va organoidlar",
    summaryUz:
      "Eukariot hujayra organizmning asosiy tuzilish va hayotiy birligi bo‘lib, barcha modda almashinuvi va energiya ishlab chiqarish jarayonlari shu yerda kechadi.",
  },
  {
    id: "dna",
    modelUrl: "/assets/models/organs/dna.glb",
    titleUz: "DNK qo‘sh spirali",
    titleRu: "Двойная спираль ДНК",
    titleEn: "DNA Double Helix",
    subtitleUz: "Adenin-Timin (A-T) va Guanin-Sitozin (G-C) juftlari",
    summaryUz:
      "Dezoksiribonuklein kislota (DNK) barcha irsiy va genetik axborotni saqlovchi hamda nasldan-naslga uzatuvchi makromolekuladir.",
  },
  {
    id: "neuron",
    modelUrl: "/assets/models/organs/neuron.glb",
    titleUz: "Neyron (Asab hujayrasi)",
    titleRu: "Нейрон",
    titleEn: "Neuron",
    subtitleUz: "Dendritlar, akson va miyelin qobig‘i",
    summaryUz:
      "Elektr va kimyoviy signallarni qabul qilish, qayta ishlash va butun tana bo‘ylab uzatishga ixtisoslashgan asab hujayrasi.",
  },
  {
    id: "nephron",
    modelUrl: "/assets/models/organs/nephron.glb",
    titleUz: "Nefron (Buyrak birligi)",
    titleRu: "Нефрон",
    titleEn: "Nephron",
    subtitleUz: "Glomerula, Boumen kapsulasi va kanalchalar",
    summaryUz:
      "Buyrakning qonni filtrlab, birlamchi va ikkilamchi siydik hosil qiluvchi mikroskopik funksional birligi.",
  },
  {
    id: "capillaries",
    modelUrl: "/assets/models/organs/capillaries.glb",
    titleUz: "Kapillyar tarmog‘i",
    titleRu: "Капиллярная сеть",
    titleEn: "Capillary Network",
    subtitleUz: "Arteriola, venula va gaz almashinuvi",
    summaryUz:
      "Qon va to‘qimalar o‘rtasida kislorod, karbonat angidrid va oziq moddalar almashinuvini ta'minlovchi eng ingichka tomirlar.",
  },
  {
    id: "villi",
    modelUrl: "/assets/models/organs/intestinal_villi.glb",
    titleUz: "Ichak vorsinkalari",
    titleRu: "Кишечные ворсинки",
    titleEn: "Intestinal Villi",
    subtitleUz: "Oziq moddalarni so‘rish yuzasi",
    summaryUz:
      "Ingichka ichak shilliq qavatidagi mikroskopik o‘simtalar bo‘lib, so‘rish yuzasini yuzlab marta oshiradi.",
  },
  {
    id: "lobule",
    modelUrl: "/assets/models/organs/liver_lobule.glb",
    titleUz: "Jigar bo‘lakchasi",
    titleRu: "Печёночная долька",
    titleEn: "Liver Lobule",
    subtitleUz: "Gepatotsitlar va markaziy vena",
    summaryUz:
      "Jigarning qonni tozalash, o‘t ishlab chiqarish va modda almashinuvini boshqaruvchi olti burchakli tuzilmaviy birligi.",
  },
  {
    id: "immune",
    modelUrl: "/assets/models/organs/immune_cells.glb",
    titleUz: "Immun hujayralar",
    titleRu: "Иммунные клетки",
    titleEn: "Immune Cells",
    subtitleUz: "T-limfotsit, B-limfotsit va makrofag",
    summaryUz:
      "Organizmni viruslar, bakteriyalar va yot zarrachalardan himoya qiluvchi leykotsitlar va makrofaglar.",
  },
];

export const MICRO_CELL_DNA_PARTS: MicroPartInfo[] = [
  {
    id: "cell-membrane",
    specimen: "cell",
    meshPrefix: "Cell_Membrane",
    nameUz: "Hujayra membranasi",
    nameRu: "Клеточная мембрана",
    nameEn: "Plasma Membrane",
    latinName: "Membrana cellularis",
    descriptionUz: "Ikki qavatli fosfolipid va oqsillardan tashkil topgan elastik tashqi qobiq.",
    functionUz: "Hujayrani himoya qiladi va moddalarning tanlab o‘tishini (transportni) boshqaradi.",
  },
  {
    id: "cell-cytoplasm",
    specimen: "cell",
    meshPrefix: "Cell_Cytoplasm",
    nameUz: "Sitoplazma",
    nameRu: "Цитоплазма",
    nameEn: "Cytoplasm",
    latinName: "Cytoplasma",
    descriptionUz: "Hujayra ichki qismini to‘ldirib turuvchi yarim suyuq gialoplazma muhiti.",
    functionUz: "Barcha organoidlarni birlashtiradi va biokimyoviy reaksiyalar muhitini ta'minlaydi.",
  },
  {
    id: "cell-nucleus",
    specimen: "cell",
    meshPrefix: "Cell_Nucleus",
    nameUz: "Hujayra yadrosi",
    nameRu: "Ядро клетки",
    nameEn: "Cell Nucleus",
    latinName: "Nucleus",
    descriptionUz: "Qo‘sh membranali markaziy boshqaruv organoidi, ichida xromatin (DNK) joylashgan.",
    functionUz: "Genetik axborotni saqlaydi, genlar ekspressiyasi va hujayra bo‘linishini boshqaradi.",
  },
  {
    id: "cell-nucleolus",
    specimen: "cell",
    meshPrefix: "Cell_Nucleolus",
    nameUz: "Yadrocha",
    nameRu: "Ядрышко",
    nameEn: "Nucleolus",
    latinName: "Nucleolus",
    descriptionUz: "Yadro ichidagi zich, membranasiz tuzilma.",
    functionUz: "Ribosoma RNK (rRNK) sintezi va ribosoma subbirliklarini yig‘ish markazi.",
  },
  {
    id: "cell-mitochondria",
    specimen: "cell",
    meshPrefix: "Cell_Mitochondria",
    nameUz: "Mitoxondriya",
    nameRu: "Митохондрия",
    nameEn: "Mitochondrion",
    latinName: "Mitochondrion",
    descriptionUz: "Qo‘sh membranali, ichki kristali qatlamlarga ega energiya organoidi.",
    functionUz: "Hujayraviy nafas olish orqali ATF (energiya) molekulalarini ishlab chiqaradi.",
  },
  {
    id: "cell-er",
    specimen: "cell",
    meshPrefix: "Cell_ER_Rough",
    nameUz: "Endoplazmatik to‘r (ET)",
    nameRu: "Эндоплазматическая сеть",
    nameEn: "Endoplasmic Reticulum",
    latinName: "Reticulum endoplasmaticum",
    descriptionUz: "Yadro atrofida joylashgan membranalar va kanallar tizimi.",
    functionUz: "Oqsil va lipidlar sintezi hamda ularni hujayra ichida tashishni amalga oshiradi.",
  },
  {
    id: "cell-golgi",
    specimen: "cell",
    meshPrefix: "Cell_Golgi",
    nameUz: "Golji apparati",
    nameRu: "Аппарат Гольджи",
    nameEn: "Golgi Apparatus",
    latinName: "Complexus Golgianus",
    descriptionUz: "Yassi sisternalar to‘plami va sekretor pufakchalardan iborat.",
    functionUz: "Oqsillarni saralaydi, modifikatsiya qiladi va kerakli manzilga qadoqlab jo‘natadi.",
  },
  {
    id: "cell-lysosome",
    specimen: "cell",
    meshPrefix: "Cell_Lysosome",
    nameUz: "Lizosoma",
    nameRu: "Лизосома",
    nameEn: "Lysosome",
    latinName: "Lysosoma",
    descriptionUz: "Hazm qiluvchi fermentlarga boy yumaloq pufakcha.",
    functionUz: "Eskirgan organoidlar, bakteriyalar va ortiqcha moddalarni parchalaydi.",
  },
  {
    id: "cell-centrosome",
    specimen: "cell",
    meshPrefix: "Cell_Centrosome",
    nameUz: "Sentrosoma (Hujayra markazi)",
    nameRu: "Центросома",
    nameEn: "Centrosome",
    latinName: "Centrosoma",
    descriptionUz: "Bir-biriga tik joylashgan ikkita sentrioladan tashkil topgan.",
    functionUz: "Hujayra bo‘linishi (mitoz) paytida bo‘linish urchug‘ini hosil qiladi.",
  },
  {
    id: "cell-ribosomes",
    specimen: "cell",
    meshPrefix: "Cell_Ribosomes",
    nameUz: "Ribosomalar",
    nameRu: "Рибосомы",
    nameEn: "Ribosomes",
    latinName: "Ribosomata",
    descriptionUz: "Sitoplazmada erkin va ET yuzasida joylashgan mayda zarralar.",
    functionUz: "mRNK asosida aminokislotalardan oqsillarni sintez qiladi.",
  },
  {
    id: "dna-strand-a",
    specimen: "dna",
    meshPrefix: "DNA_Backbone_Strand",
    nameUz: "Shakar-fosfat zanjiri",
    nameRu: "Сахарофосфатный остов",
    nameEn: "Sugar-Phosphate Backbone",
    latinName: "Catena desoxyriboso-phosphorica",
    descriptionUz: "Dezoksiriboza shakari va fosfat guruhlaridan tuzilgan qo‘sh spiral karkas.",
    functionUz: "DNK molekulasiga mustahkamlik va spiral shakl beradi.",
  },
  {
    id: "dna-adenine",
    specimen: "dna",
    meshPrefix: "DNA_Base_Adenine",
    nameUz: "Adenin (A)",
    nameRu: "Аденин (A)",
    nameEn: "Adenine (A)",
    latinName: "Adeninum",
    descriptionUz: "Purin asoslariga kiruvchi azotli asos; doimo Timin (T) bilan juftlashadi.",
    functionUz: "Genetik kod harflaridan biri bo‘lib, Timin bilan 2 ta vodorod bog‘i hosil qiladi.",
  },
  {
    id: "dna-thymine",
    specimen: "dna",
    meshPrefix: "DNA_Base_Thymine",
    nameUz: "Timin (T)",
    nameRu: "Тимин (T)",
    nameEn: "Thymine (T)",
    latinName: "Thyminum",
    descriptionUz: "Pirimidin azotli asosi; faqat DNK tarkibida uchraydi va Adenin bilan bog‘lanadi.",
    functionUz: "A–T komplementar juftligini hosil qilib irsiy kodni saqlaydi.",
  },
  {
    id: "dna-guanine",
    specimen: "dna",
    meshPrefix: "DNA_Base_Guanine",
    nameUz: "Guanin (G)",
    nameRu: "Гуанин (G)",
    nameEn: "Guanine (G)",
    latinName: "Guaninum",
    descriptionUz: "Purin azotli asosi; doimo Sitozin (C) bilan 3 ta vodorod bog‘i orqali juftlashadi.",
    functionUz: "G–C juftligi DNK zanjirining termik barqarorligini oshiradi.",
  },
  {
    id: "dna-cytosine",
    specimen: "dna",
    meshPrefix: "DNA_Base_Cytosine",
    nameUz: "Sitozin (C)",
    nameRu: "Цитозин (C)",
    nameEn: "Cytosine (C)",
    latinName: "Cytosinum",
    descriptionUz: "Pirimidin azotli asosi; Guanin bilan komplementar juft hosil qiladi.",
    functionUz: "Genetik axborotni kodlash va DNK replikatsiyasida ishtirok etadi.",
  },
  {
    id: "dna-hbonds",
    specimen: "dna",
    meshPrefix: "DNA_Hydrogen_Bonds",
    nameUz: "Vodorod bog‘lari",
    nameRu: "Водородные связи",
    nameEn: "Hydrogen Bonds",
    latinName: "Vincula hydrogenii",
    descriptionUz: "A=T (2 ta) va G≡C (3 ta) asoslari orasidagi kuchsiz kimyoviy bog‘lar.",
    functionUz: "Ikki zanjirni tutib turadi va replikatsiya paytida oson ajralish imkonini beradi.",
  },
];

export function resolveMicroPart(
  specimen: MicroSpecimenId,
  meshName: string,
): MicroPartInfo | null {
  if (specimen !== "cell" && specimen !== "dna") return null;
  return (
    MICRO_CELL_DNA_PARTS.find(
      (p) => p.specimen === specimen && meshName.startsWith(p.meshPrefix),
    ) ?? null
  );
}

