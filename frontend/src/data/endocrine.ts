export interface HormoneInfo {
  id: string;
  nameUz: string;
  nameLatinOrCode: string;
  producedByUz: string;
  functionUz: string;
  effectOnBodyUz: string;
}

export interface EndocrineGlandInfo {
  id: string;
  meshPrefix: string;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  nameLatin: string;
  locationUz: string;
  structureUz: string;
  functionUz: string;
  hormones: HormoneInfo[];
}

export const ENDOCRINE_GLANDS: EndocrineGlandInfo[] = [
  {
    id: "endocrine-pituitary",
    meshPrefix: "Endocrine_Pituitary",
    nameUz: "Gipofiz bezi",
    nameRu: "Гипофиз",
    nameEn: "Pituitary Gland",
    nameLatin: "Hypophysis (Glandula pituitaria)",
    locationUz:
      "Bosh suyagi asosidagi turk egarchasida (sella turcica), gipotalamus ostida poyacha orqali birikkan.",
    structureUz:
      "No‘xat kattaligida (~0,5–0,6 g), oldingi bezli qism (adenogipofiz) va orqa nerv qismidan (neyrogipofiz) iborat.",
    functionUz:
      "Endokrin tizimning markaziy boshqaruv bezi bo‘lib, o‘sishni va ko‘plab boshqa ichki sekretsiya bezlari faoliyatini muvofiqlashtiradi.",
    hormones: [
      {
        id: "hormone-gh",
        nameUz: "O‘sish gormoni (Somatotropin)",
        nameLatinOrCode: "Somatotropinum (GH)",
        producedByUz: "Gipofizning oldingi bo‘lagi (adenogipofiz) somatotrop hujayralari.",
        functionUz:
          "Suyaklarning bo‘yiga o‘sishi, mushak oqsillari sintezi va hujayralarning bo‘linishini rag‘batlantiradi.",
        effectOnBodyUz:
          "Bolalik va o‘smirlikda bo‘y o‘sishini ta’minlaydi; kattalarda to‘qimalar yangilanishi va modda almashinuvini qo‘llab-quvvatlaydi.",
      },
    ],
  },
  {
    id: "endocrine-pineal",
    meshPrefix: "Endocrine_Pineal",
    nameUz: "Epifiz bezi (g‘uddasi)",
    nameRu: "Эпифиз (шишковидное тело)",
    nameEn: "Pineal Gland",
    nameLatin: "Corpus pineale (Glandula pinealis)",
    locationUz:
      "Bosh miyaning oraliq miya sohasida, uchinchi qorincha orqa devori yaqinida joylashgan.",
    structureUz:
      "Qarag‘ay g‘uddasi shaklidagi kichik (5–8 mm) neyroendokrin tuzilma, pinealotsit hujayralaridan iborat.",
    functionUz:
      "Yorug‘lik va qorong‘ilikka javoban biologik soat (sirkad ritm) hamda uyqu-uyg‘oqlik davrini boshqaradi.",
    hormones: [
      {
        id: "hormone-melatonin",
        nameUz: "Melatonin",
        nameLatinOrCode: "Melatoninum",
        producedByUz: "Epifiz bezining pinealotsit hujayralari (asosan qorong‘ida).",
        functionUz:
          "Organizmning sutkalik biologik ritmini (sirkad ritm) va uyquga ketish jarayonini tartibga soladi.",
        effectOnBodyUz:
          "Kechqurun qonda ko‘payib uyquchanlik chaqiradi, tana haroratini biroz pasaytiradi va antioksidant himoyada qatnashadi.",
      },
    ],
  },
  {
    id: "endocrine-thyroid",
    meshPrefix: "Endocrine_Thyroid",
    nameUz: "Qalqonsimon bez",
    nameRu: "Щитовидная железа",
    nameEn: "Thyroid Gland",
    nameLatin: "Glandula thyroidea",
    locationUz:
      "Bo‘yinning oldingi yuzasida, hiqildoq va traxeyaning yuqori halqalari oldida joylashgan.",
    structureUz:
      "Kapalak shaklidagi ikki bo‘lak (o‘ng va chap) hamda ularni bog‘lovchi bo‘yindan (isthmus) iborat follikulyar tuzilma.",
    functionUz:
      "Organizmdagi asosiy modda almashinuvi tezligi, issiqlik hosil bo‘lishi va nerv tizimi faolligini boshqaradi.",
    hormones: [
      {
        id: "hormone-t3-t4",
        nameUz: "Tiroksin (T4) va triyodtironin (T3)",
        nameLatinOrCode: "Thyroxinum (T4) et Triiodothyroninum (T3)",
        producedByUz: "Qalqonsimon bez follikulalarining tireotsit hujayralari (yod ishtirokida).",
        functionUz:
          "Hujayralarda kislorod iste’moli, ATF sintezi, oqsil, yog‘ va uglevod almashinuvini tezlashtiradi.",
        effectOnBodyUz:
          "Tana haroratini saqlaydi, yurak urish tezligini va aqliy hamda jismoniy o‘sish-rivojlanishni qo‘llab-quvvatlaydi.",
      },
    ],
  },
  {
    id: "endocrine-parathyroid",
    meshPrefix: "Endocrine_Parathyroid",
    nameUz: "Qalqonoldi bezlari",
    nameRu: "Паращитовидные железы",
    nameEn: "Parathyroid Glands",
    nameLatin: "Glandulae parathyroideae",
    locationUz:
      "Qalqonsimon bezning orqa yuzasida joylashgan 4 ta kichik (yuqori va pastki juft) bezcha.",
    structureUz:
      "Yasmiq urug‘i kattaligidagi sarg‘ish-qo‘ng‘ir epitelial tugunchalar (asosiy hujayralardan iborat).",
    functionUz:
      "Qondagi kalsiy va fosfor ionlari muvozanatini aniq darajada ushlab turadi.",
    hormones: [
      {
        id: "hormone-pth",
        nameUz: "Paratgormon (PTH)",
        nameLatinOrCode: "Parathormonum (PTH)",
        producedByUz: "Qalqonoldi bezlarining asosiy (chief) hujayralari.",
        functionUz:
          "Qondagi kalsiy miqdorini oshiradi va fosforni buyraklar orqali chiqarilishini kuchaytiradi.",
        effectOnBodyUz:
          "Suyaklardan kalsiy ajralishini, buyraklarda kalsiy qayta so‘rilishini va ichakda D vitamini orqali kalsiy so‘rilishini boshqaradi.",
      },
    ],
  },
  {
    id: "endocrine-thymus",
    meshPrefix: "Endocrine_Thymus",
    nameUz: "Timus bezi (ayrisimon bez)",
    nameRu: "Вилочковая железа (тимус)",
    nameEn: "Thymus Gland",
    nameLatin: "Thymus",
    locationUz:
      "Ko‘krak qafasining yuqori qismida, to‘sh suyagi orqasida va yurakning yuqori qismi ustida.",
    structureUz:
      "Ikki bo‘lakli (po‘stloq va mag‘iz qavatli) limfoepitelial bez; bolalikda eng faol bo‘ladi.",
    functionUz:
      "T-limfotsitlarning yetilishi va hujayraviy immunitetning shakllanishini ta’minlaydi.",
    hormones: [
      {
        id: "hormone-thymus",
        nameUz: "Timus gormonlari (Timozin va timopoetin)",
        nameLatinOrCode: "Thymosinum et Thymopoietinum",
        producedByUz: "Timusning epitelial retikulyar hujayralari.",
        functionUz:
          "Suyak ko‘migidan kelgan yosh limfotsitlarning yetuk T-limfotsitlarga aylanishini boshqaradi.",
        effectOnBodyUz:
          "Organizmning virus, bakteriya va o‘zgaruvchan hujayralarga qarshi immun himoyasini mustahkamlaydi.",
      },
    ],
  },
  {
    id: "endocrine-adrenal",
    meshPrefix: "Endocrine_Adrenal",
    nameUz: "Buyrak usti bezlari",
    nameRu: "Надпочечники",
    nameEn: "Adrenal (Suprarenal) Glands",
    nameLatin: "Glandulae suprarenales",
    locationUz:
      "O‘ng va chap buyraklarning yuqori qutbida qalpoqcha shaklida joylashgan juft bezlar.",
    structureUz:
      "Tashqi po‘stloq qavat (korteks) va ichki mag‘iz qavat (medulla) dan tashkil topgan.",
    functionUz:
      "Organizmning stressga moslashuvi, qon bosimi, tuz-suv muvozanati va shoshilinch energiya safarbarligini ta’minlaydi.",
    hormones: [
      {
        id: "hormone-cortisol-adrenaline",
        nameUz: "Kortizol va adrenalin",
        nameLatinOrCode: "Cortisolum et Adrenalinum (Epinephrinum)",
        producedByUz:
          "Kortizol — buyrak usti bezi po‘stloq qavatida; adrenalin — ichki mag‘iz qavatida (xromaffin hujayralarda).",
        functionUz:
          "Kortizol uzoq muddatli stressda glyukoza va yallig‘lanish javobini boshqaradi; adrenalin esa tezkor «kurash yoki qoch» reaksiyasini ishga tushiradi.",
        effectOnBodyUz:
          "Adrenalin yurak urishini tezlashtiradi, bronxlarni kengaytiradi va mushaklarga qon oqimini oshiradi; kortizol energiya zaxiralarini safarbar etadi.",
      },
    ],
  },
  {
    id: "endocrine-pancreas-islets",
    meshPrefix: "Endocrine_Pancreas_Islets",
    nameUz: "Oshqozon osti bezining endokrin qismi (Langerhans orolchalari)",
    nameRu: "Эндокринная часть поджелудочной железы (островки Лангерганса)",
    nameEn: "Pancreatic Islets (Islets of Langerhans)",
    nameLatin: "Insulae pancreaticae",
    locationUz:
      "Oshqozon osti bezining tana va dum qismlarida tarqalgan millionlab mikroskopik hujayra guruhlari.",
    structureUz:
      "Alfa (α), beta (β) va delta (δ) endokrin hujayralaridan iborat kapillyarlarga boy orolchalar.",
    functionUz:
      "Qondagi glyukoza (qand) miqdorini doimiy me’yoriy darajada ushlab turadi.",
    hormones: [
      {
        id: "hormone-insulin-glucagon",
        nameUz: "Insulin va glukagon",
        nameLatinOrCode: "Insulinum et Glucagonum",
        producedByUz:
          "Insulin — Langerhans orolchalarining beta (β) hujayralarida; glukagon — alfa (α) hujayralarida.",
        functionUz:
          "Insulin qondagi glyukozani hujayralarga kiritib qand darajasini pasaytiradi; glukagon esa jigardagi glikogenni parchalab qand darajasini ko‘taradi.",
        effectOnBodyUz:
          "Ikki gormon qarama-qarshi (antagonist) muvozanatda ishlab, to‘qimalarni uzluksiz energiya bilan ta’minlaydi va gipo-/giperglikemiyaning oldini oladi.",
      },
    ],
  },
];

export function resolveEndocrineGland(
  meshName: string,
): EndocrineGlandInfo | null {
  if (!meshName) return null;
  const matches = ENDOCRINE_GLANDS.filter(
    (g) => meshName === g.meshPrefix || meshName.startsWith(g.meshPrefix),
  ).sort((a, b) => b.meshPrefix.length - a.meshPrefix.length);
  return matches[0] ?? null;
}

