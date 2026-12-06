export interface BoneSeed {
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

const GROUP_MODELS: Record<string, string> = {
  skull: '/assets/models/bones/skull.glb',
  spine: '/assets/models/bones/spine.glb',
  thorax: '/assets/models/bones/thorax.glb',
  'upper-limb': '/assets/models/bones/upper_limb.glb',
  'lower-limb': '/assets/models/bones/lower_limb.glb',
};

function buildBones206(): BoneSeed[] {
  const list: BoneSeed[] = [];
  let order = 1;

  const push = (
    slug: string,
    groupSlug: string,
    groupNameUz: string,
    meshId: string,
    nameUz: string,
    nameLatin: string,
    side: string,
    locationUz: string,
    functionUz: string,
    structureUz: string,
    articulationsUz: string,
  ) => {
    list.push({
      slug,
      groupSlug,
      groupNameUz,
      meshId,
      nameUz,
      nameLatin,
      side,
      locationUz,
      functionUz,
      structureUz,
      articulationsUz,
      modelUrl: GROUP_MODELS[groupSlug] ?? '/assets/models/bones/skull.glb',
      order: order++,
    });
  };

  const addPaired = (
    baseSlug: string,
    groupSlug: string,
    groupNameUz: string,
    meshBase: string,
    nameUz: string,
    nameLatin: string,
    locationUz: string,
    functionUz: string,
    structureUz: string,
    articulationsUz: string,
  ) => {
    for (const [sCode, sUz, sLat] of [
      ['right', "O'ng", 'dexter'],
      ['left', 'Chap', 'sinister'],
    ] as const) {
      const mTag = sCode === 'right' ? 'R' : 'L';
      push(
        `${baseSlug}-${sCode}`,
        groupSlug,
        groupNameUz,
        `${meshBase}_${mTag}`,
        `${sUz} ${nameUz}`,
        `${nameLatin} (${sLat})`,
        sCode,
        `${sUz} tomonda: ${locationUz}`,
        functionUz,
        structureUz,
        articulationsUz,
      );
    }
  };

  // 1. BOSH SUYAGI (Cranium - 8)
  push('frontal-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'Peshona suyagi', 'Os frontale', 'markaziy', 'Kalla qutisining oldingi peshona qismida.', 'Bosh miyaning peshona bo‘lagini va ko‘z kosasining yuqori devorini himoya qiladi.', 'Peshona pallasi, ko‘z kosasi qismi va burun qismidan iborat.', 'Tepa, ponasimon, g‘alvirsimon, burun va yonoq suyaklari bilan.');
  addPaired('parietal-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'tepa suyagi', 'Os parietale', 'Kalla gumbazining yon va yuqori qismida.', 'Katta miya yarimsharlarining tepa bo‘lagini himoya qiladi.', 'To‘rtburchak shakldagi yassi suyak plastinka.', 'Peshona, ensa, chakka va qarama-qarshi tepa suyagi bilan.');
  addPaired('temporal-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'chakka suyagi', 'Os temporale', 'Boshning yon qismida, quloq sohasida.', 'Eshitish va muvozanat a’zolarini himoya qiladi, pastki jag‘ bo‘g‘imini hosil qiladi.', 'Palla, toshsimon (piramida) va nog‘ora qismlaridan iborat.', 'Tepa, ensa, ponasimon, yonoq va pastki jag‘ suyaklari bilan.');
  push('occipital-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'Ensa suyagi', 'Os occipitale', 'markaziy', 'Kalla qutisining orqa va pastki asosida.', 'Miyacha va uzunchoq miyani himoya qiladi; katta ensa teshigi orqali umurtqa pog‘onasiga ulanadi.', 'Asosiy qism, ikkita yon qism va ensa pallasidan iborat.', 'Tepa, chakka, ponasimon suyaklar va 1-bo‘yin umurtqasi (atlas) bilan.');
  push('sphenoid-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'Ponasimon suyak', 'Os sphenoidale', 'markaziy', 'Kalla asosining markaziy qismida.', 'Kalla asosining barcha suyaklarini o‘zaro bog‘laydi, gipofiz bezini turk egarida saqlaydi.', 'Tana, kichik va katta qanotlar hamda qanotsimon o‘simtalardan iborat.', 'Peshona, tepa, ensa, chakka, g‘alvirsimon va yuz suyaklari bilan.');
  push('ethmoid-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'G‘alvirsimon suyak', 'Os ethmoidale', 'markaziy', 'Burun bo‘shlig‘i va ko‘z kosalari orasida.', 'Hid bilish nerv tolalarini o‘tkazadi va burun bo‘shlig‘i tomini hosil qiladi.', 'G‘alvirsimon plastinka, perpendikulyar plastinka va labirintlardan iborat.', 'Peshona, ponasimon, yuqori jag‘, ko‘z yoshi va burun to‘sig‘i suyaklari bilan.');

  // 2. YUZ SUYAKLARI (Viscerocranium - 14)
  addPaired('nasal-bone', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'burun suyagi', 'Os nasale', 'Burun qirrasining yuqori qismida.', 'Burun suyagi asosini va tashqi shaklini hosil qiladi.', 'Kichik juft to‘g‘ri burchakli suyak plastinka.', 'Peshona, yuqori jag‘ va g‘alvirsimon suyaklar bilan.');
  addPaired('maxilla', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'yuqori jag‘ suyagi', 'Maxilla', 'Yuzning markaziy qismida, og‘iz va burun orasida.', 'Yuqori tishlarni tutadi, tanglay, ko‘z kosasi va burun bo‘shlig‘ini shakllantiradi.', 'Tana (gaymor bo‘shlig‘i bilan) va 4 ta o‘simtadan iborat.', 'Peshona, burun, yonoq, tanglay, ko‘z yoshi suyaklari bilan.');
  addPaired('zygomatic-bone', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'yonoq suyagi', 'Os zygomaticum', 'Yuzning yon bo‘rtib chiqqan qismida.', 'Ko‘z kosasining yon devorini himoya qiladi va chaynash mushaklariga tayanch beradi.', 'Yonoq tanasi va 3 ta o‘simtadan iborat.', 'Peshona, yuqori jag‘, chakka va ponasimon suyaklar bilan.');
  addPaired('lacrimal-bone', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'ko‘z yoshi suyagi', 'Os lacrimale', 'Ko‘z kosasining ichki old devorida.', 'Ko‘z yoshi qopchasi va kanalini joylashtiradi.', 'Yuzdagi eng kichik va yupqa juft suyak.', 'Peshona, g‘alvirsimon va yuqori jag‘ suyaklari bilan.');
  addPaired('palatine-bone', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'tanglay suyagi', 'Os palatinum', 'Qattiq tanglayning orqa qismida.', 'Og‘iz va burun bo‘shliqlarini ajratuvchi qattiq tanglayni yakunlaydi.', 'Gorizontal va perpendikulyar plastinkalardan iborat.', 'Yuqori jag‘, ponasimon, g‘alvirsimon va dimog‘ suyaklari bilan.');
  addPaired('inferior-nasal-concha', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'pastki burun chig‘anog‘i', 'Concha nasalis inferior', 'Burun bo‘shlig‘ining yon devorida.', 'Nafas olingan havoni isitish va namlash yuzasini kengaytiradi.', 'Buralgan g‘ovak suyak plastinka.', 'Yuqori jag‘, ko‘z yoshi, g‘alvirsimon va tanglay suyaklari bilan.');
  push('vomer', 'skull', 'Yuz suyaklari', 'Skeleton_Skull', 'Dimog‘ suyagi', 'Vomer', 'markaziy', 'Burun bo‘shlig‘ining o‘rta chizig‘ida.', 'Suyakli burun to‘sig‘ining pastki-orqa qismini hosil qiladi.', 'Yupqa toq trapezoid suyak plastinka.', 'G‘alvirsimon, ponasimon, yuqori jag‘ va tanglay suyaklari bilan.');
  push('mandible', 'skull', 'Yuz suyaklari', 'Skeleton_Jaw', 'Pastki jag‘ suyagi', 'Mandibula', 'markaziy', 'Yuzning pastki qismida.', 'Chaynash va nutq paytida harakatlanadigan yagona yuz suyagi; pastki tishlarni tutadi.', 'Tana va ikkita shoxdan (chakka bo‘g‘imi o‘simtasi bilan) iborat.', 'Chakka suyaklari bilan chakka-pastki jag‘ bo‘g‘imi orqali.');

  // 3. O'RTA QULOQ (6) + TILOSTI (1)
  addPaired('malleus', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'bolg‘acha suyagi', 'Malleus', 'O‘rta quloq nog‘ora bo‘shlig‘ida.', 'Nog‘ora pardasidan tovush tebranishlarini sandonchaga uzatadi.', 'Boshcha, bo‘yin va dastadan iborat eshitish suyakchasi.', 'Sandoncha suyagi bilan.');
  addPaired('incus', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'sandoncha suyagi', 'Incus', 'O‘rta quloq bo‘shlig‘ida, bolg‘acha va uzangi orasida.', 'Tovush tebranishlarini kuchaytirib uzangiga o‘tkazadi.', 'Tana, qisqa va uzun oyoqchalardan iborat.', 'Bolg‘acha va uzangi suyaklari bilan.');
  addPaired('stapes', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'uzangi suyagi', 'Stapes', 'O‘rta quloqning ichki darchasida.', 'Inson tanasidagi eng kichik suyak; tovushni ichki quloqqa uzatadi.', 'Boshcha, ikkita oyoqcha va asosdan iborat.', 'Sandoncha suyagi va ichki quloq oval darchasi bilan.');
  push('hyoid-bone', 'skull', 'Bosh suyagi', 'Skeleton_Skull', 'Tilosti suyagi', 'Os hyoideum', 'markaziy', 'Bo‘yinning old yuqori qismida, pastki jag‘ ostida.', 'Til va yutish mushaklarini biriktiradi; boshqa suyakka bevosita ulanmagan yagona suyak.', 'Taqa shaklidagi tana, katta va kichik shoxlardan iborat.', 'Boylamlar va mushaklar orqali chakka, jag‘ va hiqildoqqa osilgan.');

  // 4. UMURTQA POG'ONASI (26)
  for (let i = 1; i <= 7; i++) {
    const special = i === 1 ? ' (Atlas)' : i === 2 ? ' (Epistrofey / Axis)' : '';
    push(
      `cervical-vertebra-${i}`,
      'spine',
      'Bo‘yin umurtqalari',
      `Skeleton_Vertebra_${Math.min(18, 12 + Math.ceil(i * 0.8))}`,
      `${i}-bo‘yin umurtqasi${special}`,
      `Vertebra cervicalis C${i}`,
      'markaziy',
      'Bo‘yin sohasida, kalla asosidan ko‘krak umurtqalarigacha.',
      'Boshni tutib turadi, bo‘yin harakatini ta’minlaydi va orqa miyani himoya qiladi.',
      'Kichik tana, umurtqa teshigi va ko‘ndalang teshiklarga (arteriya uchun) ega.',
      i === 1 ? 'Ensa suyagi va C2 bilan.' : `C${i - 1} va ${i < 7 ? `C${i + 1}` : 'T1'} umurtqalari bilan.`,
    );
  }
  for (let i = 1; i <= 12; i++) {
    push(
      `thoracic-vertebra-${i}`,
      'spine',
      'Ko‘krak umurtqalari',
      `Skeleton_Vertebra_${Math.min(18, 5 + Math.ceil(i * 0.7))}`,
      `${i}-ko‘krak umurtqasi`,
      `Vertebra thoracica T${i}`,
      'markaziy',
      'Ko‘krak qafasining orqa devorida.',
      'Qovurg‘alarni biriktiradi, ko‘krak qafasini shakllantiradi va orqa miyani himoya qiladi.',
      'Yuraksimon tana, qovurg‘a chuqurchalari va pastga qiyshaygan qirrali o‘simtaga ega.',
      `${i === 1 ? 'C7' : `T${i - 1}`}, ${i < 12 ? `T${i + 1}` : 'L1'} va ${i}-juft qovurg‘alar bilan.`,
    );
  }
  for (let i = 1; i <= 5; i++) {
    push(
      `lumbar-vertebra-${i}`,
      'spine',
      'Bel umurtqalari',
      `Skeleton_Vertebra_${i}`,
      `${i}-bel umurtqasi`,
      `Vertebra lumbalis L${i}`,
      'markaziy',
      'Bel sohasida, ko‘krak va dumg‘aza orasida.',
      'Tananing yuqori qismi og‘irligini ko‘taradi va egilish-burilishni ta’minlaydi.',
      'Eng yirik va baquvvat umurtqa tanasi, qisqa qalin o‘simtalarga ega.',
      `${i === 1 ? 'T12' : `L${i - 1}`} va ${i < 5 ? `L${i + 1}` : 'Dumg‘aza (S1)'} bilan.`,
    );
  }
  push('sacrum', 'spine', 'Dumg‘aza va dum suyagi', 'Skeleton_Vertebra_1', 'Dumg‘aza suyagi', 'Os sacrum', 'markaziy', 'Chanoqning orqa qismida, ikki chanoq suyagi orasida.', 'Umurtqa pog‘onasidan kelgan yukni chanoq va oyoqlarga uzatadi.', 'Birlashib ketgan 5 ta dumg‘aza umurtqasidan iborat uchburchak suyak.', 'L5 umurtqasi, dum suyagi va ikki chanoq suyagi bilan.');
  push('coccyx', 'spine', 'Dumg‘aza va dum suyagi', 'Skeleton_Vertebra_1', 'Dum suyagi', 'Os coccygis', 'markaziy', 'Umurtqa pog‘onasining eng pastki uchida.', 'Chanoq tubi mushaklari va boylamlari uchun tayanch vazifasini bajaradi.', 'Qo‘shilib ketgan 3–5 ta rudimentar umurtqadan iborat.', 'Dumg‘aza suyagi bilan.');

  // 5. KO'KRAK QAFASI (25)
  push('sternum', 'thorax', 'To‘sh suyagi', 'Skeleton_Sternum', 'To‘sh suyagi', 'Sternum', 'markaziy', 'Ko‘krak qafasining oldingi o‘rta chizig‘ida.', 'Qovurg‘alarni oldindan birlashtirib, yurak va yirik tomirlarni himoya qiladi.', 'Dastasi (manubrium), tanasi (corpus) va xanjarsimon o‘simtadan iborat.', 'O‘mrov suyaklari va 1–7-juft qovurg‘a tog‘aylari bilan.');
  for (let i = 1; i <= 12; i++) {
    const kind = i <= 7 ? 'Haqiqiy qovurg‘a' : i <= 10 ? 'Soxta qovurg‘a' : 'Erkin (suzuvchi) qovurg‘a';
    addPaired(
      `rib-${i}`,
      'thorax',
      'Qovurg‘alar',
      `Skeleton_Rib_${Math.min(10, i)}`,
      `${i}-qovurg‘a (${kind})`,
      `Costa ${i}`,
      'Ko‘krak qafasining yon devorlarida.',
      'Yurak va o‘pkani himoya qiladi hamda nafas olishda ko‘krak qafasini kengaytiradi.',
      'Boshcha, bo‘yin, do‘mboqcha va yoyilgan tanadan iborat.',
      i <= 7 ? `T${i} umurtqasi va to‘sh suyagi bilan.` : i <= 10 ? `T${i} umurtqasi va 7-qovurg‘a tog‘ayi bilan.` : `Faqat T${i} umurtqasi bilan.`,
    );
  }

  // 6. YELKA KAMARI (4) & QO'L SUYAKLARI (60)
  addPaired('clavicle', 'upper-limb', 'Yelka kamari', 'Skeleton_Clavicle', 'o‘mrov suyagi', 'Clavicula', 'Ko‘krak qafasining yuqori old qismida.', 'Yelka bo‘g‘imini tanadan uzoqda ushlab turadi va qo‘l harakatini kengaytiradi.', 'S-simon egilgan naysimon suyak.', 'To‘sh suyagi va kurak suyagi akromioni bilan.');
  addPaired('scapula', 'upper-limb', 'Yelka kamari', 'Skeleton_Clavicle', 'kurak suyagi', 'Scapula', 'Orqaning yuqori qismida, qovurg‘alar ustida.', 'Qo‘l mushaklarini biriktiradi va yelka bo‘g‘imi chuqurchasini hosil qiladi.', 'Uchburchak yassi suyak, qirrasi va akromion o‘simtasiga ega.', 'O‘mrov va yelka suyagi boshchasi bilan.');
  addPaired('humerus', 'upper-limb', 'Qo‘l suyaklari', 'Skeleton_Humerus', 'yelka suyagi', 'Humerus', 'Yelka sohasida, kurak va tirsak orasida.', 'Qo‘lning ko‘tarilish, bukilish va aylanish harakatlarini ta’minlaydi.', 'Boshcha, uzun tana va pastki g‘altak-boshchadan iborat uzun naysimon suyak.', 'Kurak suyagi, bilak va tirsak suyaklari bilan.');
  addPaired('radius', 'upper-limb', 'Bilak va tirsak suyaklari', 'Skeleton_Forearm', 'bilak suyagi', 'Radius', 'Bilakning bosh barmoq (tashqi) tomonida.', 'Bilakning ichkariga va tashqariga buralishini (pronatsiya-supinatsiya) ta’minlaydi.', 'Yuqori boshcha, tana va keng pastki uchdan iborat.', 'Yelka, tirsak va bilakuzuk suyaklari bilan.');
  addPaired('ulna', 'upper-limb', 'Bilak va tirsak suyaklari', 'Skeleton_Forearm', 'tirsak suyagi', 'Ulna', 'Bilakning jimjiloq (ichki) tomonida.', 'Tirsak bo‘g‘imining barqaror bukilib-yozilishini ta’minlaydi.', 'Tirsak o‘simtasi (olekranon), tana va boshchadan iborat.', 'Yelka suyagi va bilak suyagi bilan.');

  const carpals: [string, string, string][] = [
    ['scaphoid', 'qayiqsimon suyak', 'Os scaphoideum'],
    ['lunate', 'yarimoysimon suyak', 'Os lunatum'],
    ['triquetrum', 'uchqirrali suyak', 'Os triquetrum'],
    ['pisiform', 'no‘xatsimon suyak', 'Os pisiforme'],
    ['trapezium', 'trapetsiyasimon suyak', 'Os trapezium'],
    ['trapezoid', 'trapetsiyaga o‘xshash suyak', 'Os trapezoideum'],
    ['capitate', 'boshchali suyak', 'Os capitatum'],
    ['hamate', 'ilmoqli suyak', 'Os hamatum'],
  ];
  for (const [slug, uz, lat] of carpals) {
    addPaired(slug, 'upper-limb', 'Kaft va barmoq suyaklari', 'Skeleton_Forearm', `bilakuzuk ${uz}`, lat, 'Bilakuzuk bo‘g‘imi sohasida.', 'Qo‘l kaftining egiluvchan va aniq harakatlarini ta’minlaydi.', 'Qisqa g‘ovak suyak.', 'Bilak suyagi, qo‘shni bilakuzuk va kaft suyaklari bilan.');
  }
  for (let i = 1; i <= 5; i++) {
    addPaired(`metacarpal-${i}`, 'upper-limb', 'Kaft va barmoq suyaklari', 'Skeleton_Forearm', `${i}-kaft suyagi`, `Os metacarpi ${i}`, 'Qo‘l kafti sohasida.', 'Kaft tayanchini yaratadi va barmoqlarni tutadi.', 'Asos, tana va boshchadan iborat kalta naysimon suyak.', 'Bilakuzuk va proksimal falanga bilan.');
    addPaired(`hand-proximal-phalanx-${i}`, 'upper-limb', 'Kaft va barmoq suyaklari', 'Skeleton_Forearm', `${i}-qo‘l barmog‘i proksimal falangasi`, `Phalanx proximalis manus ${i}`, 'Barmoq asosida.', 'Barmoqning bukilishi va ushlash harakatini bajaradi.', 'Asos, tana va blokli boshchadan iborat.', 'Kaft suyagi va keyingi falanga bilan.');
    if (i >= 2) {
      addPaired(`hand-middle-phalanx-${i}`, 'upper-limb', 'Kaft va barmoq suyaklari', 'Skeleton_Forearm', `${i}-qo‘l barmog‘i o‘rta falangasi`, `Phalanx media manus ${i}`, '2–5-barmoqlarning o‘rta bo‘g‘imida.', 'Nozik ushlash va bukilish harakatini ta’minlaydi.', 'Kalta naysimon suyak.', 'Proksimal va distal falangalar bilan.');
    }
    addPaired(`hand-distal-phalanx-${i}`, 'upper-limb', 'Kaft va barmoq suyaklari', 'Skeleton_Forearm', `${i}-qo‘l barmog‘i distal falangasi`, `Phalanx distalis manus ${i}`, 'Barmoq uchida.', 'Tirnoq o‘rnini himoya qiladi va aniq sezgi-ushlashni ta’minlaydi.', 'Uchi kengaygan kalta suyak.', 'O‘rta (yoki 1-barmoqda proksimal) falanga bilan.');
  }

  // 7. CHANOQ (2) & OYOQ SUYAKLARI (60)
  addPaired('hip-bone', 'lower-limb', 'Chanoq suyaklari', 'Skeleton_Pelvis', 'chanoq suyagi', 'Os coxae', 'Chanoq sohasida, umurtqa va son orasida.', 'Tana og‘irligini oyoqlarga uzatadi va chanoq a’zolarini himoya qiladi.', 'Yonbosh, o‘tirg‘ich va qov suyaklarining birlashishidan hosil bo‘lgan.', 'Dumg‘aza, qarama-qarshi chanoq va son suyagi bilan.');
  addPaired('femur', 'lower-limb', 'Son suyagi', 'Skeleton_Femur', 'son suyagi', 'Femur', 'Son sohasida, chanoq va tizza orasida.', 'Inson tanasidagi eng uzun va eng kuchli suyak; tik yurish va yugurishni ta’minlaydi.', 'Boshcha, bo‘yin, ko‘stlar, tana va pastki do‘ngliklardan iborat.', 'Chanoq suyagi, tizza qopqog‘i va katta boldir suyagi bilan.');
  addPaired('patella', 'lower-limb', 'Tizza qopqog‘i', 'Skeleton_Femur', 'tizza qopqog‘i', 'Patella', 'Tizza bo‘g‘imining old yuzasida.', 'Tizza bo‘g‘imini himoya qiladi va son to‘rt boshli mushagi kuchini oshiradi.', 'Uchburchak yassi sesamoid suyak.', 'Son suyagining tizza yuzasi bilan.');
  addPaired('tibia', 'lower-limb', 'Katta va kichik boldir suyaklari', 'Skeleton_Tibia', 'katta boldir suyagi', 'Tibia', 'Boldirning ichki tomonida.', 'Tana og‘irligini tizzadan tovonga o‘tkazuvchi asosiy boldir suyagi.', 'Yuqori do‘ngliklar, uchqirrali tana va ichki to‘piqdan iborat.', 'Son, kichik boldir va oshiq (talus) suyaklari bilan.');
  addPaired('fibula', 'lower-limb', 'Katta va kichik boldir suyaklari', 'Skeleton_Tibia', 'kichik boldir suyagi', 'Fibula', 'Boldirning tashqi tomonida.', 'Boldir mushaklarini biriktiradi va to‘piq bo‘g‘imini tashqaridan barqarorlaydi.', 'Ingichka uzun suyak, tashqi to‘piqni hosil qiladi.', 'Katta boldir va oshiq (talus) suyagi bilan.');

  const tarsals: [string, string, string][] = [
    ['calcaneus', 'tovon suyagi', 'Calcaneus'],
    ['talus', 'oshiq suyagi', 'Talus'],
    ['navicular', 'qayiqsimon suyak', 'Os naviculare'],
    ['cuboid', 'kubsimon suyak', 'Os cuboideum'],
    ['medial-cuneiform', 'ichki ponasimon suyak', 'Os cuneiforme mediale'],
    ['intermediate-cuneiform', 'o‘rta ponasimon suyak', 'Os cuneiforme intermedium'],
    ['lateral-cuneiform', 'tashqi ponasimon suyak', 'Os cuneiforme laterale'],
  ];
  for (const [slug, uz, lat] of tarsals) {
    addPaired(slug, 'lower-limb', 'Oyoq panjasi va barmoq suyaklari', 'Skeleton_Tibia', `oyoq ${uz}`, lat, 'Oyoq panjasining orqa va o‘rta qismida.', 'Tana og‘irligini ko‘taradi va yurishda amortizatsiya beradi.', 'Qisqa g‘ovak suyak.', 'Boldir suyaklari, qo‘shni tovon va panja suyaklari bilan.');
  }
  for (let i = 1; i <= 5; i++) {
    addPaired(`metatarsal-${i}`, 'lower-limb', 'Oyoq panjasi va barmoq suyaklari', 'Skeleton_Tibia', `${i}-oyoq panja suyagi`, `Os metatarsi ${i}`, 'Oyoq panjasi o‘rta qismida.', 'Oyoq gumbazini hosil qiladi va qadam tashlashda tayanch beradi.', 'Asos, tana va boshchadan iborat kalta naysimon suyak.', 'Tovon oldi va proksimal falanga bilan.');
    addPaired(`foot-proximal-phalanx-${i}`, 'lower-limb', 'Oyoq panjasi va barmoq suyaklari', 'Skeleton_Tibia', `${i}-oyoq barmog‘i proksimal falangasi`, `Phalanx proximalis pedis ${i}`, 'Oyoq barmog‘i asosida.', 'Yurishda muvozanat va itarilishni ta’minlaydi.', 'Kalta naysimon suyak.', 'Oyoq panja suyagi va keyingi falanga bilan.');
    if (i >= 2) {
      addPaired(`foot-middle-phalanx-${i}`, 'lower-limb', 'Oyoq panjasi va barmoq suyaklari', 'Skeleton_Tibia', `${i}-oyoq barmog‘i o‘rta falangasi`, `Phalanx media pedis ${i}`, '2–5-oyoq barmoqlarining o‘rta qismida.', 'Oyoq barmoqlarining bukilishini ta’minlaydi.', 'Juda kalta naysimon suyak.', 'Proksimal va distal falangalar bilan.');
    }
    addPaired(`foot-distal-phalanx-${i}`, 'lower-limb', 'Oyoq panjasi va barmoq suyaklari', 'Skeleton_Tibia', `${i}-oyoq barmog‘i distal falangasi`, `Phalanx distalis pedis ${i}`, 'Oyoq barmog‘i uchida.', 'Muvozanatni saqlaydi va tirnoqni himoya qiladi.', 'Uchi yassilashgan kalta suyak.', 'O‘rta (yoki 1-barmoqda proksimal) falanga bilan.');
  }

  return list;
}

export const SEED_BONES_206: BoneSeed[] = buildBones206();
