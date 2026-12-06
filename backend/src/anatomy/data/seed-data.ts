export const SEED_SYSTEMS = [
  {
    slug: 'integumentary',
    nameUz: 'Teri qatlami',
    nameLatin: 'Integumentum commune',
    descriptionUz:
      'Tana yuzasini qoplaydigan, ichki a’zolarni tashqi muhit ta’siridan himoya qiladigan va tana haroratini boshqaradigan tashqi qatlam.',
    layerOrder: 1,
    colorHex: '#e2a98d',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'muscular',
    nameUz: 'Mushak tizimi',
    nameLatin: 'Systema musculare',
    descriptionUz:
      'Skeletga birikib, tana harakati, qomatni saqlash va issiqlik hosil qilishni ta’minlaydigan qisqaruvchi to‘qimalar majmuasi.',
    layerOrder: 2,
    colorHex: '#b94a48',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'skeletal',
    nameUz: 'Skelet tizimi',
    nameLatin: 'Systema skeletale',
    descriptionUz:
      'Tananing tayanch karkasi bo‘lib, hayotiy muhim ichki organlarni (miya, yurak, o‘pka) himoya qiladi va harakatlanish uchun tayanch vazifasini bajaradi.',
    layerOrder: 3,
    colorHex: '#e8dec8',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'nervous',
    nameUz: 'Asab tizimi',
    nameLatin: 'Systema nervosum',
    descriptionUz:
      'Bosh miya, orqa miya va periferik nervlardan tashkil topgan bo‘lib, barcha organlar faoliyatini elektr signallar orqali boshqaradi va muvofiqlashtiradi.',
    layerOrder: 4,
    colorHex: '#f4c542',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'cardiovascular',
    nameUz: 'Yurak-qon tomir tizimi',
    nameLatin: 'Systema cardiovasculare',
    descriptionUz:
      'Yurak va qon tomirlari orqali kislorod, oziq moddalar va gormonlarni tana bo‘ylab tashiydigan hayotiy tizim.',
    layerOrder: 4,
    colorHex: '#d9383a',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'respiratory',
    nameUz: 'Nafas olish tizimi',
    nameLatin: 'Systema respiratorium',
    descriptionUz:
      'Havodagi kislorodni qonga o‘tkazib, organizmdan karbonat angidrid gazini chiqarib yuboradigan tizim.',
    layerOrder: 4,
    colorHex: '#e38c93',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'digestive',
    nameUz: 'Hazm qilish tizimi',
    nameLatin: 'Systema digestorium',
    descriptionUz:
      'Oziq-ovqatni mexanik va kimyoviy parchalab, foydali moddalarni qonga so‘rish va qoldiqlarni chiqarishni ta’minlaydi.',
    layerOrder: 4,
    colorHex: '#d98a5b',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'urinary',
    nameUz: 'Siydik chiqarish tizimi',
    nameLatin: 'Systema urinarium',
    descriptionUz:
      'Qonni zararli moddalardan filtrlaydi, suv-tuz muvozanatini saqlaydi va siydikni tashqariga chiqaradi.',
    layerOrder: 4,
    colorHex: '#c86452',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'endocrine',
    nameUz: 'Endokrin tizim',
    nameLatin: 'Systema endocrinum',
    descriptionUz:
      'Ichki sekretsiya bezlari orqali qonga gormonlar ajratib, moddalar almashinuvi va o‘sishni boshqaradigan tizim.',
    layerOrder: 4,
    colorHex: '#d69f4c',
    modelUrl: '/assets/models/human_body.glb',
  },
  {
    slug: 'lymphatic',
    nameUz: 'Limfa tizimi',
    nameLatin: 'Systema lymphaticum',
    descriptionUz:
      'Limfa tomirlari, limfa tugunlari va taloqdan tashkil topgan bo‘lib, to‘qima suyuqligini muvozanatlashtiradi va organizmning immun himoyasini ta’minlaydi.',
    layerOrder: 4,
    colorHex: '#34d399',
    modelUrl: '/assets/models/human_body.glb',
  },
];

export const SEED_ORGANS = [
  {
    slug: 'brain',
    meshId: 'Organ_Brain',
    nameUz: 'Miya',
    nameLatin: 'Encephalon',
    systemSlug: 'nervous',
    locationUz: 'Bosh suyagi (kalla qutisi) ichida joylashgan.',
    functionUz:
      'Fikrlash, xotira, his-tuyg‘ular, sezgi a’zolaridan kelgan ma’lumotlarni qayta ishlash va barcha tana harakatlari hamda ichki organlar faoliyatini boshqarish.',
    howItWorksUz:
      'Milliardlab neyronlar o‘zaro sinapslar orqali elektr impulslar va kimyoviy neyromediatorlar almashib, signallarni orqa miya va nervlar orqali butun tanaga uzatadi.',
    compositionUz:
      'Neyronlar (kulrang modda), aksonlar (oq modda), glia hujayralari, qon tomirlari va miya pardalaridan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'heart',
        targetNameUz: 'Yurak',
        relationUz:
          'Avtonom nerv tizimi orqali yurak urish tezligi va qon bosimini boshqaradi.',
      },
      {
        targetSlug: 'lungs',
        targetNameUz: "O'pka",
        relationUz:
          'Uzunchoq miyadagi nafas markazi avtomatik nafas olish ritmini nazorat qiladi.',
      },
      {
        targetSlug: 'thyroid',
        targetNameUz: 'Qalqonsimon bez',
        relationUz:
          'Gipotalamus va gipofiz orqali qalqonsimon bez gormonlari ishlab chiqarilishini tartibga soladi.',
      },
    ],
    modelUrl: '/assets/models/organs/brain.glb',
    animationUrl: '/assets/models/organs/brain.glb',
    animationName: 'brain_dissect',
    animationDescriptionUz:
      'Soddalashtirilgan vizualizatsiya: katta miya yarimsharlari, miyacha va miya ustunini alohida ko‘rish uchun anatomik qismlar sekin ajralib ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.45, 1.66], target: [0.0, 0.0, 1.64], zoomDistance: 0.45 },
    order: 1,
    internalParts: [
      {
        id: 'brain-left-hemisphere',
        meshName: 'Brain_LeftHemisphere',
        nameUz: 'Chap yarimshar',
        nameLatin: 'Hemispherium sinistrum',
        descriptionUz: 'Katta miyaning chap yarmi, burmalangan po‘stloq qismiga ega.',
        functionUz: 'Nutq, mantiqiy tahlil va tananing o‘ng tomonidagi harakatlarni boshqaradi.',
      },
      {
        id: 'brain-right-hemisphere',
        meshName: 'Brain_RightHemisphere',
        nameUz: 'O‘ng yarimshar',
        nameLatin: 'Hemispherium dextrum',
        descriptionUz: 'Katta miyaning o‘ng yarmi.',
        functionUz: 'Fazoviy idrok, ijodkorlik va tananing chap tomonidagi harakatlarni boshqaradi.',
      },
      {
        id: 'brain-cerebellum',
        meshName: 'Brain_Cerebellum',
        nameUz: 'Miyacha',
        nameLatin: 'Cerebellum',
        descriptionUz: 'Katta yarimsharlar ostida, boshning orqa qismida joylashgan.',
        functionUz: 'Harakatlar aniqligi, muvozanat va mushak tonusini muvofiqlashtiradi.',
      },
      {
        id: 'brain-stem',
        meshName: 'Brain_Stem',
        nameUz: 'Miya ustuni',
        nameLatin: 'Truncus encephali',
        descriptionUz: 'Bosh miyani orqa miya bilan bog‘lovchi markaziy tuzilma.',
        functionUz: 'Nafas olish, yurak urishi va yutish kabi hayotiy avtomatik funksiyalarni boshqaradi.',
      },
    ],
  },
  {
    slug: 'heart',
    meshId: 'Organ_Heart',
    nameUz: 'Yurak',
    nameLatin: 'Cor',
    systemSlug: 'cardiovascular',
    locationUz: 'Ko‘krak qafasining o‘rta qismida, ikki o‘pka orasida, biroz chapga og‘gan holda joylashgan.',
    functionUz:
      'Qonni arteriyalar orqali butun tana a’zolariga va o‘pkaga haydab beruvchi markaziy mushak nasosi.',
    howItWorksUz:
      'Sinus tugunidan chiqqan elektr impuls ta’sirida bo‘lmachalar va qorinchalar navbatma-navbat qisqaradi (sistola) va bo‘shashadi (diastola); klapanlar qonning faqat bir yo‘nalishda oqishini ta’minlaydi.',
    compositionUz:
      'Ichki endokard, o‘rta qalin mushak qavati (miokard), tashqi epikard, 4 ta kamera va 4 ta klapandan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'lungs',
        targetNameUz: "O'pka",
        relationUz:
          'O‘ng qorinchadan venoz qon o‘pka arteriyasi orqali o‘pkaga boradi va kislorodga to‘yinib chap bo‘lmachaga qaytadi.',
      },
      {
        targetSlug: 'kidneys',
        targetNameUz: 'O‘ng va chap buyrak',
        relationUz:
          'Yurak haydagan qonning qariyb 20% i filtratsiya uchun buyraklarga yo‘naltiriladi.',
      },
      {
        targetSlug: 'brain',
        targetNameUz: 'Miya',
        relationUz: 'Miya kislorodga bo‘lgan doimiy ehtiyoji uchun yurak nasosiga bog‘liq.',
      },
    ],
    modelUrl: '/assets/models/organs/heart.glb',
    animationUrl: '/assets/models/organs/heart.glb',
    animationName: 'heartbeat',
    animationDescriptionUz:
      'Soddalashtirilgan yurak sikli: bo‘lmachalar va qorinchalarning navbatma-navbat ritmik qisqarishi (sistola) va bo‘shashishi (diastola) ko‘rsatiladi.',
    cameraFocus: { position: [0.05, -0.45, 1.24], target: [0.02, 0.0, 1.22], zoomDistance: 0.42 },
    order: 2,
    internalParts: [
      {
        id: 'heart-right-atrium',
        meshName: 'Heart_RightAtrium',
        nameUz: 'O‘ng bo‘lmacha',
        nameLatin: 'Atrium dextrum',
        descriptionUz: 'Yurakning yuqori o‘ng kamerasi.',
        functionUz: 'Tanadan qaytgan kislorodsiz venoz qonni kovak venalar orqali qabul qiladi.',
      },
      {
        id: 'heart-left-atrium',
        meshName: 'Heart_LeftAtrium',
        nameUz: 'Chap bo‘lmacha',
        nameLatin: 'Atrium sinistrum',
        descriptionUz: 'Yurakning yuqori chap kamerasi.',
        functionUz: 'O‘pkadan kelgan kislorodga boy arterial qonni qabul qiladi.',
      },
      {
        id: 'heart-right-ventricle',
        meshName: 'Heart_RightVentricle',
        nameUz: 'O‘ng qorincha',
        nameLatin: 'Ventriculus dexter',
        descriptionUz: 'Yurakning pastki o‘ng kamerasi.',
        functionUz: 'Venoz qonni o‘pka arteriyasi orqali o‘pkaga haydaydi.',
      },
      {
        id: 'heart-left-ventricle',
        meshName: 'Heart_LeftVentricle',
        nameUz: 'Chap qorincha',
        nameLatin: 'Ventriculus sinister',
        descriptionUz: 'Eng qalin mushak devoriga ega pastki chap kamera.',
        functionUz: 'Arterial qonni katta bosim bilan aorta orqali butun tanaga haydaydi.',
      },
      {
        id: 'heart-valves',
        meshName: 'Heart_Valves',
        nameUz: 'Yurak klapanlari',
        nameLatin: 'Valvae cordis',
        descriptionUz: 'Trikuspidal, mitral, aorta va o‘pka klapanlari.',
        functionUz: 'Qonning orqaga qaytib ketishining oldini oladi.',
      },
      {
        id: 'heart-aorta',
        meshName: 'Heart_Aorta',
        nameUz: 'Aorta',
        nameLatin: 'Aorta',
        descriptionUz: 'Organizmdagi eng yirik magistral arteriya.',
        functionUz: 'Chap qorinchadan chiqqan kislorodli qonni barcha a’zolarga tarqatadi.',
      },
      {
        id: 'heart-pulmonary-artery',
        meshName: 'Heart_PulmonaryArtery',
        nameUz: 'O‘pka arteriyasi',
        nameLatin: 'Truncus pulmonalis',
        descriptionUz: 'O‘ng qorinchadan chiqib ikki o‘pkaga bo‘linuvchi tomir.',
        functionUz: 'Venoz qonni gaz almashinuvi uchun o‘pkaga olib boradi.',
      },
    ],
  },
  {
    slug: 'lungs',
    meshId: 'Organ_Lungs',
    nameUz: "O'pka",
    nameLatin: 'Pulmones',
    systemSlug: 'respiratory',
    locationUz: 'Ko‘krak qafasining o‘ng va chap tomonida, yurak atrofida joylashgan.',
    functionUz:
      'Nafas olingan havodan kislorodni qonga o‘tkazish va qondagi karbonat angidridni tashqariga chiqarish.',
    howItWorksUz:
      'Diafragma va qovurg‘alararo mushaklar qisqarganda ko‘krak qafasi kengayadi, havo traxeya va bronxlar orqali alveolalarga kiradi va yupqa parda orqali gaz almashinuvi sodir bo‘ladi.',
    compositionUz:
      'O‘ng (3 bo‘lakli) va chap (2 bo‘lakli) o‘pka, bronxlar, bronxiolalar, millionlab alveolalar va plevra pardasidan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'heart',
        targetNameUz: 'Yurak',
        relationUz: 'Kichik qon aylanish doirasi orqali yurak bilan uzviy bog‘langan.',
      },
      {
        targetSlug: 'brain',
        targetNameUz: 'Miya',
        relationUz: 'Miya ustuni nafas olish chuqurligi va tezligini boshqaradi.',
      },
    ],
    modelUrl: '/assets/models/organs/lungs.glb',
    animationUrl: '/assets/models/organs/lungs.glb',
    animationName: 'breathing',
    animationDescriptionUz:
      'Soddalashtirilgan nafas olish sikli: nafas olishda o‘pka hajmining kengayishi va nafas chiqarishda qisqarishi ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.65, 1.24], target: [0.0, 0.0, 1.24], zoomDistance: 0.6 },
    order: 3,
    internalParts: [
      {
        id: 'lungs-right',
        meshName: 'Lungs_Right',
        nameUz: 'O‘ng o‘pka',
        nameLatin: 'Pulmo dexter',
        descriptionUz: 'Uch bo‘lakdan (yuqori, o‘rta, pastki) iborat biroz kattaroq o‘pka.',
        functionUz: 'O‘ng tomondagi gaz almashinuvini ta’minlaydi.',
      },
      {
        id: 'lungs-left',
        meshName: 'Lungs_Left',
        nameUz: 'Chap o‘pka',
        nameLatin: 'Pulmo sinister',
        descriptionUz: 'Ikki bo‘lakli bo‘lib, yurak uchun o‘yiq (incisura cardiaca) ga ega.',
        functionUz: 'Chap tomondagi gaz almashinuvini ta’minlaydi.',
      },
      {
        id: 'lungs-bronchi',
        meshName: 'Lungs_Bronchi',
        nameUz: 'Bronxlar va bronxial daraxt',
        nameLatin: 'Bronchi et arbor bronchialis',
        descriptionUz: 'Traxeyadan ajralib chiquvchi shoxlangan havo yo‘llari.',
        functionUz: 'Havoni isitib, tozalab alveolalargacha yetkazadi.',
      },
      {
        id: 'lungs-alveoli',
        meshName: 'Lungs_Alveoli',
        nameUz: 'Alveolalar',
        nameLatin: 'Alveoli pulmonis',
        descriptionUz: 'Kapillyarlar bilan o‘ralgan mikroskopik havo pufakchalari.',
        functionUz: 'Kislorod va karbonat angidrid almashinuvi aynan shu yerda kechadi.',
      },
    ],
  },
  {
    slug: 'liver',
    meshId: 'Organ_Liver',
    nameUz: 'Jigar',
    nameLatin: 'Hepar',
    systemSlug: 'digestive',
    locationUz: 'Qorin bo‘shlig‘ining o‘ng yuqori qismida, diafragma ostida joylashgan.',
    functionUz:
      'Qonni zaharli moddalardan tozalash, o‘t (safro) ishlab chiqarish, oqsillar sintezlash va glikogen zaxirasini saqlash.',
    howItWorksUz:
      'Ichaklardan kelgan qon darvoza venasi orqali jigar bo‘lakchalariga (gepatotsitlarga) kiradi; u yerda moddalar qayta ishlanadi, zaharlar zararsizlantiriladi va o‘t pufagiga safro ajratiladi.',
    compositionUz:
      'O‘ng va chap bo‘laklar, gepatotsit hujayralari, o‘t yo‘llari va o‘t pufagidan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'stomach',
        targetNameUz: 'Oshqozon',
        relationUz: 'Hazm tizimida yonma-yon ishlaydi; oshqozondan keyingi yog‘larni safro orqali parchalaydi.',
      },
      {
        targetSlug: 'small-intestine',
        targetNameUz: 'Ingichka ichak',
        relationUz: 'Ingichka ichakdan so‘rilgan barcha oziq moddalar birinchi bo‘lib jigarga keladi.',
      },
    ],
    modelUrl: '/assets/models/organs/liver.glb',
    animationUrl: '/assets/models/organs/liver.glb',
    animationName: 'liver_dissect',
    animationDescriptionUz:
      'Soddalashtirilgan vizualizatsiya: jigar bo‘laklari, darvoza venasi va o‘t pufagi tizimi alohida ajratib ko‘rsatiladi.',
    cameraFocus: { position: [-0.08, -0.5, 1.05], target: [-0.06, 0.0, 1.05], zoomDistance: 0.48 },
    order: 4,
    internalParts: [
      {
        id: 'liver-right-lobe',
        meshName: 'Liver_RightLobe',
        nameUz: 'O‘ng bo‘lak',
        nameLatin: 'Lobus hepatis dexter',
        descriptionUz: 'Jigarning eng katta anatomik bo‘lagi.',
        functionUz: 'Asosiy metabolik va detoksikatsiya jarayonlarini bajaradi.',
      },
      {
        id: 'liver-left-lobe',
        meshName: 'Liver_LeftLobe',
        nameUz: 'Chap bo‘lak',
        nameLatin: 'Lobus hepatis sinister',
        descriptionUz: 'Oshqozon ustiga cho‘zilgan nisbatan kichik bo‘lak.',
        functionUz: 'Metabolizm va o‘t ishlab chiqarishda qatnashadi.',
      },
      {
        id: 'liver-gallbladder',
        meshName: 'Liver_Gallbladder',
        nameUz: 'O‘t pufagi va o‘t yo‘llari',
        nameLatin: 'Vesica biliaris',
        descriptionUz: 'Jigar ostida joylashgan noksimon qopcha.',
        functionUz: 'Jigar ishlab chiqargan o‘tni to‘playdi va yog‘larni hazm qilish uchun ichakka uzatadi.',
      },
    ],
  },
  {
    slug: 'stomach',
    meshId: 'Organ_Stomach',
    nameUz: 'Oshqozon',
    nameLatin: 'Gaster (Ventriculus)',
    systemSlug: 'digestive',
    locationUz: 'Qorin bo‘shlig‘ining chap yuqori qismida, qizilo‘ngach va o‘n ikki barmoqli ichak orasida joylashgan.',
    functionUz:
      'Oziq-ovqatni vaqtincha saqlash, oshqozon shirasi (xlorid kislotasi va pepsin) bilan parchalash va aralashma (ximus) hosil qilish.',
    howItWorksUz:
      'Mushak qavatlari to‘lqinsimon qisqarib ovqatni aralashtiradi, shilliq qavat bezlari kislota va fermentlar ajratadi, pilorik sfinkter esa tayyor massani ingichka ichakka o‘tkazadi.',
    compositionUz:
      'Shilliq qavat, shilliq osti qavat, 3 qavatli silliq mushak va tashqi seroz pardadan iborat.',
    connectionsUz: [
      {
        targetSlug: 'esophagus',
        targetNameUz: "Qizilo'ngach",
        relationUz: "Qizilo'ngach orqali kelgan ovqatni qabul qiladi.",
      },
      {
        targetSlug: 'small-intestine',
        targetNameUz: 'Ingichka ichak',
        relationUz: 'Qisman hazm bo‘lgan ovqatni o‘n ikki barmoqli ichakka uzatadi.',
      },
    ],
    modelUrl: '/assets/models/organs/stomach.glb',
    animationUrl: '/assets/models/organs/stomach.glb',
    animationName: 'stomach_peristalsis',
    animationDescriptionUz:
      'Soddalashtirilgan peristaltika: oshqozon devorlarining ovqatni aralashtiruvchi to‘lqinsimon qisqarish harakatlari ko‘rsatiladi.',
    cameraFocus: { position: [0.06, -0.45, 1.03], target: [0.05, 0.0, 1.03], zoomDistance: 0.44 },
    order: 5,
    internalParts: [
      {
        id: 'stomach-fundus',
        meshName: 'Stomach_Fundus',
        nameUz: 'Oshqozon tubi',
        nameLatin: 'Fundus gastricus',
        descriptionUz: 'Oshqozonning yuqori gumbazsimon qismi.',
        functionUz: 'Ovqat bilan kirgan gazlarni va suyuqlikni vaqtincha saqlaydi.',
      },
      {
        id: 'stomach-body',
        meshName: 'Stomach_Body',
        nameUz: 'Oshqozon tanasi',
        nameLatin: 'Corpus gastricum',
        descriptionUz: 'Burmali shilliq qavatga ega markaziy qism.',
        functionUz: 'Xlorid kislotasi va pepsin ajratib asosiy hazmni boshlaydi.',
      },
      {
        id: 'stomach-pylorus',
        meshName: 'Stomach_Pylorus',
        nameUz: 'Pilorik qism va sfinkter',
        nameLatin: 'Pars pylorica',
        descriptionUz: 'Ingichka ichakka o‘tishdagi toraygan mushak halqasi.',
        functionUz: 'Ximusni kichik porsiyalarda o‘n ikki barmoqli ichakka o‘tkazadi.',
      },
    ],
  },
  {
    slug: 'kidneys',
    meshId: 'Organ_Kidneys',
    nameUz: 'O‘ng va chap buyrak',
    nameLatin: 'Renes (Ren dexter et Ren sinister)',
    systemSlug: 'urinary',
    locationUz: 'Bel sohasida, umurtqa pog‘onasining ikki yonida, qorin parda orqasida joylashgan.',
    functionUz:
      'Qonni moddalar almashinuvi chiqindilaridan (mochevina, kreatinin) tozalash, qon bosimi va suv-elektrolit muvozanatini boshqarish.',
    howItWorksUz:
      'Har bir buyrakda joylashgan millionlab nefronlar qon plazmasini filtrlaydi, foydali moddalarni (glyukoza, suv, ionlar) qayta so‘radi va ortiqcha chiqindilarni siydik ko‘rinishida siydik yo‘liga yuboradi.',
    compositionUz:
      'Tashqi po‘stloq qavat, ichki miya qavati (piramidalar), buyrak jomi va nefronlardan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'bladder',
        targetNameUz: 'Siydik pufagi',
        relationUz: 'Hosil bo‘lgan siydik siydik naylari orqali siydik pufagiga tushadi.',
      },
      {
        targetSlug: 'heart',
        targetNameUz: 'Yurak',
        relationUz: 'Buyraklar qon hajmi va bosimini tartibga solib yurak yuklamasini boshqaradi.',
      },
    ],
    modelUrl: '/assets/models/organs/kidneys.glb',
    animationUrl: '/assets/models/organs/kidneys.glb',
    animationName: 'kidney_filtration',
    animationDescriptionUz:
      'Soddalashtirilgan filtratsiya vizualizatsiyasi: buyrak po‘stloq va miya qavatlaridagi nefronlar bo‘ylab suyuqlik harakati hamda ichki kesim ajratib ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.5, 0.98], target: [0.0, 0.04, 0.98], zoomDistance: 0.48 },
    order: 6,
    internalParts: [
      {
        id: 'kidney-cortex',
        meshName: 'Kidney_Cortex',
        nameUz: 'Buyrak po‘stloq qavati',
        nameLatin: 'Cortex renalis',
        descriptionUz: 'Buyrakning tashqi donador qavati.',
        functionUz: 'Qonni birlamchi filtrlovchi nefron koptokchalarini o‘z ichiga oladi.',
      },
      {
        id: 'kidney-medulla',
        meshName: 'Kidney_Medulla',
        nameUz: 'Buyrak piramidalari (miya qavati)',
        nameLatin: 'Medulla renalis',
        descriptionUz: 'Konussimon piramidalardan iborat ichki qavat.',
        functionUz: 'Suv va tuzlarni qayta so‘rib, siydikni konsentratsiya qiladi.',
      },
      {
        id: 'kidney-pelvis',
        meshName: 'Kidney_Pelvis',
        nameUz: 'Buyrak jomi',
        nameLatin: 'Pelvis renalis',
        descriptionUz: 'Buyrak ichidagi voronkasimon bo‘shliq.',
        functionUz: 'Siydikni yig‘ib siydik nayiga (ureter) yo‘naltiradi.',
      },
    ],
  },
  {
    slug: 'small-intestine',
    meshId: 'Organ_SmallIntestine',
    nameUz: 'Ingichka ichak',
    nameLatin: 'Intestinum tenue',
    systemSlug: 'digestive',
    locationUz: 'Qorin bo‘shlig‘ining markaziy va pastki qismida, yo‘g‘on ichak halqasi ichida joylashgan.',
    functionUz:
      'Oqsillar, yog‘lar va uglevodlarni to‘liq parchalash hamda oziq moddalarni qon va limfaga so‘rish.',
    howItWorksUz:
      'Ichak devoridagi mikroskopik vorsinkalar (villi) so‘rish yuzasini yuzlab marta kengaytiradi; peristaltika harakatlari ovqatni oldinga siljitadi.',
    compositionUz:
      'O‘n ikki barmoqli ichak (duodenum), och ichak (jejunum) va yonbosh ichak (ileum) dan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'stomach',
        targetNameUz: 'Oshqozon',
        relationUz: 'Oshqozondan kelgan ximusni qabul qiladi.',
      },
      {
        targetSlug: 'pancreas',
        targetNameUz: 'Oshqozon osti bezi',
        relationUz: 'Oshqozon osti bezi fermentlari aynan o‘n ikki barmoqli ichakka quyiladi.',
      },
      {
        targetSlug: 'large-intestine',
        targetNameUz: "Yo'g'on ichak",
        relationUz: 'Hazm bo‘lmagan qoldiqlarni yo‘g‘on ichakka o‘tkazadi.',
      },
    ],
    modelUrl: '/assets/models/organs/small_intestine.glb',
    animationUrl: '/assets/models/organs/small_intestine.glb',
    animationName: 'intestine_peristalsis',
    animationDescriptionUz:
      'Soddalashtirilgan peristaltika: ingichka ichak halqalarining oziq massasini aralashtiruvchi va siljituvchi to‘lqinsimon harakati ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.52, 0.87], target: [0.0, 0.0, 0.87], zoomDistance: 0.48 },
    order: 7,
    internalParts: [
      {
        id: 'si-duodenum',
        meshName: 'SmallIntestine_Duodenum',
        nameUz: 'O‘n ikki barmoqli ichak',
        nameLatin: 'Duodenum',
        descriptionUz: 'Ingichka ichakning C-simon boshlang‘ich qismi.',
        functionUz: 'Safro va pankreatik shira yordamida kimyoviy hazmni amalga oshiradi.',
      },
      {
        id: 'si-jejunum',
        meshName: 'SmallIntestine_Jejunum',
        nameUz: 'Och ichak',
        nameLatin: 'Jejunum',
        descriptionUz: 'Ingichka ichakning o‘rta halqalari.',
        functionUz: 'Asosiy oziq moddalarni qonga faol so‘radi.',
      },
      {
        id: 'si-ileum',
        meshName: 'SmallIntestine_Ileum',
        nameUz: 'Yonbosh ichak',
        nameLatin: 'Ileum',
        descriptionUz: 'Yo‘g‘on ichakka ulanadigan yakuniy qism.',
        functionUz: 'B12 vitamini va o‘t kislotalarini so‘rib oladi.',
      },
    ],
  },
  {
    slug: 'large-intestine',
    meshId: 'Organ_LargeIntestine',
    nameUz: "Yo'g'on ichak",
    nameLatin: 'Intestinum crassum',
    systemSlug: 'digestive',
    locationUz: 'Qorin bo‘shlig‘ining chetki qismlarida, ingichka ichakni ramka kabi o‘rab joylashgan.',
    functionUz:
      'Suv va elektrolitlarni qayta so‘rish, foydali mikroflora yordamida K va B guruh vitaminlarini sintezlash hamda najasni shakllantirish.',
    howItWorksUz:
      'Sekin peristaltik harakatlar orqali qoldiq moddalardan suvni shimib oladi va to‘g‘ri ichakka uzatadi.',
    compositionUz:
      'Ko‘r ichak (appendiks bilan), ko‘tariluvchi, ko‘ndalang, tushuvchi chambar ichaklar va to‘g‘ri ichakdan iborat.',
    connectionsUz: [
      {
        targetSlug: 'small-intestine',
        targetNameUz: 'Ingichka ichak',
        relationUz: 'Ingichka ichakdan o‘tgan qoldiqlarni qabul qiladi.',
      },
    ],
    modelUrl: '/assets/models/organs/large_intestine.glb',
    animationUrl: '/assets/models/organs/large_intestine.glb',
    animationName: 'large_intestine_peristalsis',
    animationDescriptionUz:
      'Soddalashtirilgan ichak harakati: chambar ichak bo‘limlarining sekin segmentar qisqarishlari ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.56, 0.87], target: [0.0, 0.0, 0.87], zoomDistance: 0.52 },
    order: 8,
    internalParts: [
      {
        id: 'li-cecum',
        meshName: 'LargeIntestine_Cecum',
        nameUz: 'Ko‘r ichak va appendiks',
        nameLatin: 'Caecum et appendix',
        descriptionUz: 'Yo‘g‘on ichakning o‘ng pastki boshlang‘ich qismi.',
        functionUz: 'Ingichka ichakdan kelgan massani qabul qiladi; appendiks immun himoyada qatnashadi.',
      },
      {
        id: 'li-colon',
        meshName: 'LargeIntestine_Colon',
        nameUz: 'Chambar ichak',
        nameLatin: 'Colon',
        descriptionUz: 'Ko‘tariluvchi, ko‘ndalang va tushuvchi qismlardan iborat.',
        functionUz: 'Suv va mineral tuzlarni qayta so‘radi.',
      },
      {
        id: 'li-rectum',
        meshName: 'LargeIntestine_Rectum',
        nameUz: 'To‘g‘ri ichak',
        nameLatin: 'Rectum',
        descriptionUz: 'Yo‘g‘on ichakning yakuniy to‘g‘ri qismi.',
        functionUz: 'Chiqindilarni tashqariga chiqarishdan oldin saqlaydi.',
      },
    ],
  },
  {
    slug: 'pancreas',
    meshId: 'Organ_Pancreas',
    nameUz: 'Oshqozon osti bezi',
    nameLatin: 'Pancreas',
    systemSlug: 'digestive',
    locationUz: 'Oshqozon orqasida, qorin bo‘shlig‘ining yuqori orqa devorida ko‘ndalang joylashgan.',
    functionUz:
      'Ikki xil vazifa: ekzokrin (hazm fermentlari ishlab chiqarish) va endokrin (insulin hamda glyukagon gormonlari bilan qon shakarini boshqarish).',
    howItWorksUz:
      'Asinar hujayralar o‘n ikki barmoqli ichakka amilaza, lipaza va tripsin yuboradi; Langergans orolchalari esa to‘g‘ridan-to‘g‘ri qonga insulin ajratadi.',
    compositionUz:
      'Bosh, tana va dum qismlaridan, shuningdek bosh pankreatik yo‘l va endokrin orolchalardan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'small-intestine',
        targetNameUz: 'Ingichka ichak',
        relationUz: 'Hazm fermentlarini o‘n ikki barmoqli ichakka quyadi.',
      },
      {
        targetSlug: 'liver',
        targetNameUz: 'Jigar',
        relationUz: 'Insulin va glyukagon orqali jigarda glyukoza zaxirasini boshqaradi.',
      },
    ],
    modelUrl: '/assets/models/organs/pancreas.glb',
    animationUrl: '/assets/models/organs/pancreas.glb',
    animationName: 'pancreas_dissect',
    animationDescriptionUz:
      'Soddalashtirilgan vizualizatsiya: bosh, tana, dum qismlari va markaziy pankreatik yo‘l ajratib ko‘rsatiladi.',
    cameraFocus: { position: [0.02, -0.4, 0.99], target: [0.01, 0.02, 0.99], zoomDistance: 0.38 },
    order: 9,
    internalParts: [
      {
        id: 'pancreas-head',
        meshName: 'Pancreas_Head',
        nameUz: 'Bez boshi',
        nameLatin: 'Caput pancreatis',
        descriptionUz: 'O‘n ikki barmoqli ichak egilmasi ichida joylashgan keng qism.',
        functionUz: 'Pankreatik shirani ichakka uzatuvchi asosiy yo‘lni tutadi.',
      },
      {
        id: 'pancreas-body',
        meshName: 'Pancreas_Body',
        nameUz: 'Bez tanasi va dumi',
        nameLatin: 'Corpus et cauda pancreatis',
        descriptionUz: 'Taloq tomonga cho‘zilgan uzun qism.',
        functionUz: 'Insulin ishlab chiqaruvchi Langergans orolchalariga boy.',
      },
      {
        id: 'pancreas-duct',
        meshName: 'Pancreas_Duct',
        nameUz: 'Pankreatik yo‘l',
        nameLatin: 'Ductus pancreaticus',
        descriptionUz: 'Bez bo‘ylab o‘tuvchi markaziy naycha.',
        functionUz: 'Hazm fermentlarini o‘n ikki barmoqli ichakka olib chiqadi.',
      },
    ],
  },
  {
    slug: 'spleen',
    meshId: 'Organ_Spleen',
    nameUz: 'Taloq',
    nameLatin: 'Splen (Lien)',
    systemSlug: 'cardiovascular',
    locationUz: 'Qorin bo‘shlig‘ining chap yuqori burchagida, 9–11-qovurg‘alar himoyasida, oshqozon yonida joylashgan.',
    functionUz:
      'Eskirgan qizil qon tanachalarini (eritrotsitlarni) parchalash, qonni filtrlash, limfotsitlar ishlab chiqarish va immun himoyani ta’minlash.',
    howItWorksUz:
      'Qizil pulpa eskirgan qon hujayralarini tutib qoladi va temirni qayta ishlashga yuboradi; oq pulpa esa infeksiyalarga qarshi antitanachalar ishlab chiqaradi.',
    compositionUz:
      'Fibroz kapsula, oq pulpa (limfoid to‘qima) va qizil pulpa (qon sinuslari) dan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'liver',
        targetNameUz: 'Jigar',
        relationUz: 'Taloqda parchalangan gemoglobin mahsulotlari jigarga yuboriladi.',
      },
      {
        targetSlug: 'stomach',
        targetNameUz: 'Oshqozon',
        relationUz: 'Anatomik jihatdan oshqozonning chap yonida joylashgan.',
      },
    ],
    modelUrl: '/assets/models/organs/spleen.glb',
    animationUrl: '/assets/models/organs/spleen.glb',
    animationName: 'spleen_dissect',
    animationDescriptionUz:
      'Soddalashtirilgan vizualizatsiya: taloq kapsulasi, qizil va oq pulpa tuzilishi alohida ko‘rsatiladi.',
    cameraFocus: { position: [0.13, -0.4, 1.05], target: [0.11, 0.02, 1.05], zoomDistance: 0.36 },
    order: 10,
    internalParts: [
      {
        id: 'spleen-capsule',
        meshName: 'Spleen_Capsule',
        nameUz: 'Fibroz kapsula',
        nameLatin: 'Tunica fibrosa',
        descriptionUz: 'Taloqni o‘rab turuvchi elastik himoya qobig‘i.',
        functionUz: 'Organni himoya qiladi va ichki to‘siqlar (trabekulalar) hosil qiladi.',
      },
      {
        id: 'spleen-pulp',
        meshName: 'Spleen_Pulp',
        nameUz: 'Qizil va oq pulpa',
        nameLatin: 'Pulpa rubra et alba',
        descriptionUz: 'Taloqning ichki ishchi to‘qimasi.',
        functionUz: 'Qonni filtrlaydi va immun hujayralarni faollashtiradi.',
      },
    ],
  },
  {
    slug: 'esophagus',
    meshId: 'Organ_Esophagus',
    nameUz: "Qizilo'ngach",
    nameLatin: 'Oesophagus',
    systemSlug: 'digestive',
    locationUz: 'Bo‘yin va ko‘krak qafasi orqali traxeya orqasidan o‘tib, diafragmani teshib oshqozonga ulanadi.',
    functionUz:
      'Chaynalgan ovqat va suyuqlikni halqumdan oshqozonga tez va xavfsiz yetkazish.',
    howItWorksUz:
      'Silliq mushaklarning ketma-ket to‘lqinsimon qisqarishi (peristaltika) ovqatni pastga suradi; pastki sfinkter esa oshqozon kislotasining qaytishiga yo‘l qo‘ymaydi.',
    compositionUz:
      'Shilliq qavat, ko‘ndalang-targ‘il va silliq mushak qatlamlari hamda ikkita sfinkterdan iborat.',
    connectionsUz: [
      {
        targetSlug: 'stomach',
        targetNameUz: 'Oshqozon',
        relationUz: 'Ovqatni to‘g‘ridan-to‘g‘ri oshqozonning kardial qismiga uzatadi.',
      },
    ],
    modelUrl: '/assets/models/organs/esophagus.glb',
    animationUrl: '/assets/models/organs/esophagus.glb',
    animationName: 'esophagus_peristalsis',
    animationDescriptionUz:
      'Soddalashtirilgan peristaltika: yutish paytida qizilo‘ngach bo‘ylab pastga harakatlanuvchi mushak to‘lqini ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.45, 1.28], target: [0.0, 0.02, 1.28], zoomDistance: 0.45 },
    order: 11,
    internalParts: [
      {
        id: 'esophagus-mucosa',
        meshName: 'Esophagus_Mucosa',
        nameUz: 'Shilliq qavat',
        nameLatin: 'Tunica mucosa',
        descriptionUz: 'Sirpanishni osonlashtiruvchi ichki qavat.',
        functionUz: 'Ovqat bo‘lagining oson o‘tishini ta’minlaydi.',
      },
      {
        id: 'esophagus-sphincter',
        meshName: 'Esophagus_Sphincter',
        nameUz: 'Pastki sfinkter',
        nameLatin: 'Sphincter oesophageus inferior',
        descriptionUz: 'Oshqozonga kirish qismidagi mushak halqasi.',
        functionUz: 'Oshqozon kislotasining yuqoriga qaytishini (reflyuksni) to‘sadi.',
      },
    ],
  },
  {
    slug: 'bladder',
    meshId: 'Organ_Bladder',
    nameUz: 'Siydik pufagi',
    nameLatin: 'Vesica urinaria',
    systemSlug: 'urinary',
    locationUz: 'Kichik chanoq bo‘shlig‘ida, qov suyagi orqasida joylashgan.',
    functionUz:
      'Buyraklardan kelgan siydikni vaqtincha yig‘ib saqlash va qulay vaqtda tashqariga chiqarish.',
    howItWorksUz:
      'Devoridagi cho‘ziluvchan detruzor mushagi siydik to‘lganda kengayadi; to‘lish signali miyaga yetganda sfinkterlar bo‘shashib, detruzor qisqaradi.',
    compositionUz:
      'Uroteliy shilliq qavati, qalin detruzor mushagi va uchburchak (trigon) sohasidan tashkil topgan.',
    connectionsUz: [
      {
        targetSlug: 'kidneys',
        targetNameUz: 'O‘ng va chap buyrak',
        relationUz: 'Ikki buyrakdan siydik naylari orqali uzluksiz siydik qabul qiladi.',
      },
    ],
    modelUrl: '/assets/models/organs/bladder.glb',
    animationUrl: '/assets/models/organs/bladder.glb',
    animationName: 'bladder_fill',
    animationDescriptionUz:
      'Soddalashtirilgan vizualizatsiya: siydik pufagi devorlarining to‘lish va bo‘shashish paytidagi elastik kengayish-qisqarishi ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.38, 0.72], target: [0.0, -0.02, 0.72], zoomDistance: 0.36 },
    order: 12,
    internalParts: [
      {
        id: 'bladder-detrusor',
        meshName: 'Bladder_Detrusor',
        nameUz: 'Detruzor mushagi',
        nameLatin: 'Musculus detrusor vesicae',
        descriptionUz: 'Siydik pufagining uch qavatli silliq mushak devori.',
        functionUz: 'Siydik chiqarish paytida qisqarib pufakni bo‘shatadi.',
      },
      {
        id: 'bladder-trigone',
        meshName: 'Bladder_Trigone',
        nameUz: 'Siydik pufagi uchburchagi',
        nameLatin: 'Trigonum vesicae',
        descriptionUz: 'Ikki siydik nayi va uretra teshiklari orasidagi silliq soha.',
        functionUz: 'To‘lish darajasini sezuvchi retseptorlarga ega.',
      },
    ],
  },
  {
    slug: 'thyroid',
    meshId: 'Organ_Thyroid',
    nameUz: 'Qalqonsimon bez',
    nameLatin: 'Glandula thyroidea',
    systemSlug: 'endocrine',
    locationUz: 'Bo‘yinning oldingi qismida, traxeya va hiqildoq ostida kapalak shaklida joylashgan.',
    functionUz:
      'Moddalar almashinuvi tezligi, tana harorati, o‘sish va asab tizimi faolligini boshqaruvchi gormonlar ishlab chiqarish.',
    howItWorksUz:
      'Yod elementi yordamida tiroksin (T4) va triyodtironin (T3) gormonlarini sintezlab, to‘g‘ridan-to‘g‘ri qon tomirlariga ajratadi.',
    compositionUz:
      'O‘ng va chap bo‘laklar, ularni bog‘lovchi bo‘yin (isthmus) va follikulyar hujayralardan iborat.',
    connectionsUz: [
      {
        targetSlug: 'brain',
        targetNameUz: 'Miya',
        relationUz: 'Gipofizning TTG gormoni qalqonsimon bez faoliyatini nazorat qiladi.',
      },
      {
        targetSlug: 'heart',
        targetNameUz: 'Yurak',
        relationUz: 'T3/T4 gormonlari yurak urish tezligi va qisqarish kuchiga bevosita ta’sir ko‘rsatadi.',
      },
    ],
    modelUrl: '/assets/models/organs/thyroid.glb',
    animationUrl: '/assets/models/organs/thyroid.glb',
    animationName: 'thyroid_dissect',
    animationDescriptionUz:
      'Soddalashtirilgan vizualizatsiya: o‘ng bo‘lak, chap bo‘lak va ularni bog‘lovchi bo‘yin qismi ajratib ko‘rsatiladi.',
    cameraFocus: { position: [0.0, -0.32, 1.44], target: [0.0, 0.0, 1.44], zoomDistance: 0.3 },
    order: 13,
    internalParts: [
      {
        id: 'thyroid-right-lobe',
        meshName: 'Thyroid_RightLobe',
        nameUz: 'O‘ng bo‘lak',
        nameLatin: 'Lobus dexter',
        descriptionUz: 'Traxeyaning o‘ng tomonida joylashgan bez bo‘lagi.',
        functionUz: 'T3 va T4 gormonlarini sintezlaydi.',
      },
      {
        id: 'thyroid-left-lobe',
        meshName: 'Thyroid_LeftLobe',
        nameUz: 'Chap bo‘lak',
        nameLatin: 'Lobus sinister',
        descriptionUz: 'Traxeyaning chap tomonida joylashgan bez bo‘lagi.',
        functionUz: 'T3 va T4 gormonlari hamda kalsitonin ishlab chiqaradi.',
      },
      {
        id: 'thyroid-isthmus',
        meshName: 'Thyroid_Isthmus',
        nameUz: 'Bez bo‘yni (Istmus)',
        nameLatin: 'Isthmus glandulae thyroideae',
        descriptionUz: 'Ikki bo‘lakni oldindan tutashtiruvchi ko‘prik.',
        functionUz: 'Bo‘laklarni anatomik birlashtiradi.',
      },
    ],
  },
];

