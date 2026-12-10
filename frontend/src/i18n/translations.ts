export type Lang = "uz" | "ru" | "en";

export const UI_TEXT: Record<
  Lang,
  {
    subtitle: string;
    tabOrgans: string;
    tabRegions: string;
    tabSystems: string;
    searchOrgans: string;
    all: string;
    layersLabel: string;
    skinTransparent: string;
    skinSolid: string;
    boardMode: string;
    fullscreen: string;
    exitFullscreen: string;
    back: string;
    fullBody: string;
    layersBtn: string;
    autoRotate: string;
    manualRotate: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    pauseAnim: string;
    playAnim: string;
    loginGoogle: string;
    logout: string;
    adminPanel: string;
    infoTitle: string;
    loadingText: string;
    quickSelect: string;
    allBtn: string;
    detailsBtn: string;
    oauthNotConfigured: string;
    layers: Record<string, string>;
  }
> = {
  uz: {
    subtitle: "3D ANATOMIYA LAB",
    tabOrgans: "Organlar",
    tabRegions: "Hudud",
    tabSystems: "Tizim",
    searchOrgans: "Organ qidirish (Yurak, Miya)...",
    all: "Barchasi",
    layersLabel: "Qatlamlar:",
    skinTransparent: "Teri: Shaffof",
    skinSolid: "Teri: To‘liq",
    boardMode: "Doska",
    fullscreen: "To‘liq ekran",
    exitFullscreen: "Chiqish",
    back: "Orqaga",
    fullBody: "To‘liq tana",
    layersBtn: "Qatlamlar",
    autoRotate: "Auto Rotate",
    manualRotate: "Manual Rotate",
    zoomIn: "Zoom In",
    zoomOut: "Zoom Out",
    resetView: "Reset View",
    pauseAnim: "Pause Animation",
    playAnim: "Play Animation",
    loginGoogle: "Google bilan kirish",
    logout: "Chiqish",
    adminPanel: "Admin",
    infoTitle: "Anatomiya Ma’lumotnomasi",
    loadingText: "Anatomik ma’lumotlar yuklanmoqda...",
    quickSelect: "Tezkor tanlash",
    allBtn: "Barchasi",
    detailsBtn: "Batafsil",
    oauthNotConfigured:
      "Google OAuth kalitlari (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) server muhitida hali sozlanmagan.",
    layers: {
      skin: "Teri",
      muscles: "Mushak",
      skeleton: "Skelet",
      vessels: "Qon tomirlar",
      nerves: "Asab",
      lymph: "Limfa",
      organs: "Organlar",
    },
  },
  ru: {
    subtitle: "3D АНАТОМИЯ ЛАБ",
    tabOrgans: "Органы",
    tabRegions: "Области",
    tabSystems: "Системы",
    searchOrgans: "Поиск органа (Сердце, Мозг)...",
    all: "Все",
    layersLabel: "Слои:",
    skinTransparent: "Кожа: Прозрачная",
    skinSolid: "Кожа: Плотная",
    boardMode: "Доска",
    fullscreen: "Полный экран",
    exitFullscreen: "Выход",
    back: "Назад",
    fullBody: "Всё тело",
    layersBtn: "Слои",
    autoRotate: "Автовращение",
    manualRotate: "Вручную",
    zoomIn: "Приблизить",
    zoomOut: "Отдалить",
    resetView: "Сброс вида",
    pauseAnim: "Пауза",
    playAnim: "Анимация",
    loginGoogle: "Войти через Google",
    logout: "Выйти",
    adminPanel: "Админ",
    infoTitle: "Справочник анатомии",
    loadingText: "Загрузка анатомических данных...",
    quickSelect: "Быстрый выбор",
    allBtn: "Все",
    detailsBtn: "Подробнее",
    oauthNotConfigured:
      "Ключи Google OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) ещё не настроены на сервере.",
    layers: {
      skin: "Кожа",
      muscles: "Мышцы",
      skeleton: "Скелет",
      vessels: "Сосуды",
      nerves: "Нервы",
      lymph: "Лимфа",
      organs: "Органы",
    },
  },
  en: {
    subtitle: "3D ANATOMY LAB",
    tabOrgans: "Organs",
    tabRegions: "Regions",
    tabSystems: "Systems",
    searchOrgans: "Search organ (Heart, Brain)...",
    all: "All",
    layersLabel: "Layers:",
    skinTransparent: "Skin: Translucent",
    skinSolid: "Skin: Solid",
    boardMode: "Board",
    fullscreen: "Fullscreen",
    exitFullscreen: "Exit",
    back: "Back",
    fullBody: "Full Body",
    layersBtn: "Layers",
    autoRotate: "Auto Rotate",
    manualRotate: "Manual Rotate",
    zoomIn: "Zoom In",
    zoomOut: "Zoom Out",
    resetView: "Reset View",
    pauseAnim: "Pause Animation",
    playAnim: "Play Animation",
    loginGoogle: "Sign in with Google",
    logout: "Sign out",
    adminPanel: "Admin",
    infoTitle: "Anatomy Reference",
    loadingText: "Loading anatomical data...",
    quickSelect: "Quick select",
    allBtn: "All",
    detailsBtn: "Details",
    oauthNotConfigured:
      "Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) are not yet configured on the server.",
    layers: {
      skin: "Skin",
      muscles: "Muscles",
      skeleton: "Skeleton",
      vessels: "Vessels",
      nerves: "Nerves",
      lymph: "Lymph",
      organs: "Organs",
    },
  },
};

export const ORGAN_NAMES: Record<string, { ru: string; en: string }> = {
  brain: { ru: "Головной мозг", en: "Brain" },
  heart: { ru: "Сердце", en: "Heart" },
  lungs: { ru: "Лёгкие", en: "Lungs" },
  liver: { ru: "Печень", en: "Liver" },
  stomach: { ru: "Желудок", en: "Stomach" },
  kidneys: { ru: "Почки", en: "Kidneys" },
  "small-intestine": { ru: "Тонкий кишечник", en: "Small Intestine" },
  "large-intestine": { ru: "Толстый кишечник", en: "Large Intestine" },
  pancreas: { ru: "Поджелудочная железа", en: "Pancreas" },
  spleen: { ru: "Селезёнка", en: "Spleen" },
  esophagus: { ru: "Пищевод", en: "Esophagus" },
  bladder: { ru: "Мочевой пузырь", en: "Urinary Bladder" },
  thyroid: { ru: "Щитовидная железа", en: "Thyroid Gland" },
};

export const REGION_NAMES: Record<string, { ru: string; en: string }> = {
  head: { ru: "Голова и череп", en: "Head & Skull" },
  arm: { ru: "Рука и плечевой пояс", en: "Arm & Hand" },
  leg: { ru: "Нога и стопа", en: "Leg & Foot" },
  neck: { ru: "Шея", en: "Neck" },
  thorax: { ru: "Грудная клетка", en: "Thorax" },
  abdomen: { ru: "Брюшная полость", en: "Abdomen" },
  pelvis: { ru: "Таз", en: "Pelvis" },
  spine: { ru: "Позвоночник", en: "Spine & Back" },
};

