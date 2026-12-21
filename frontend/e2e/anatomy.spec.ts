import { expect, test } from "@playwright/test";

const EXPECTED_ORGANS = [
  "brain",
  "heart",
  "lungs",
  "liver",
  "stomach",
  "kidneys",
  "small-intestine",
  "large-intestine",
  "pancreas",
  "spleen",
  "esophagus",
  "bladder",
  "thyroid",
];

const VIEWPORTS = [
  { name: "320x640", width: 320, height: 640, mobileDrawer: true },
  { name: "375x812", width: 375, height: 812, mobileDrawer: true },
  { name: "390x844", width: 390, height: 844, mobileDrawer: true },
  { name: "393x852", width: 393, height: 852, mobileDrawer: true },
  { name: "430x932", width: 430, height: 932, mobileDrawer: true },
  { name: "768x1024", width: 768, height: 1024, mobileDrawer: true },
  { name: "1024x768", width: 1024, height: 768, mobileDrawer: false },
  { name: "1366x768", width: 1366, height: 768, mobileDrawer: false },
  { name: "1440x900", width: 1440, height: 900, mobileDrawer: false },
  { name: "1920x1080", width: 1920, height: 1080, mobileDrawer: false },
  { name: "2560x1440", width: 2560, height: 1440, mobileDrawer: false },
  { name: "3840x2160", width: 3840, height: 2160, mobileDrawer: false },
];

test.describe("3D Human Anatomy Lab E2E", () => {
  test("loads full human body, all 13 organs, and layer controls without errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const bodyGlbPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/assets/models/human_body.glb") &&
        res.status() === 200,
    );

    await page.goto("/");

    for (const slug of EXPECTED_ORGANS) {
      await expect(page.getByTestId(`organ-item-${slug}`)).toBeVisible({
        timeout: 15000,
      });
    }

    await bodyGlbPromise;

    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(async () => {
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(300);
      expect(box!.height).toBeGreaterThan(300);
    }).toPass({ timeout: 10000 });

    await page.getByTestId("layer-toggle-skin").click();
    await page.getByTestId("layer-toggle-muscles").click();
    await page.getByTestId("layer-toggle-skeleton").click();
    await page.getByTestId("layer-toggle-skin").click();

    expect(errors).toEqual([]);
  });

  test("selects organ, loads GLB, controls rotation/animation, selects internal parts, switches organs, and resets", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page.getByTestId("organ-item-heart")).toBeVisible({
      timeout: 30000,
    });

    const heartGlb = page.waitForResponse(
      (res) =>
        res.url().includes("/assets/models/organs/heart.glb") &&
        res.status() === 200,
    );
    await page.getByTestId("organ-item-heart").click();
    await heartGlb;

    await expect(page.getByTestId("organ-title-uz")).toHaveText("Yurak");
    await expect(page.getByTestId("organ-title-latin")).toHaveText("Cor");

    await page.getByTestId("internal-part-heart-left-ventricle").click();
    await expect(page.getByText("Chap qorincha").first()).toBeVisible();

    await page.getByTestId("ctrl-zoom-in").click();
    await page.getByTestId("ctrl-zoom-out").click();
    await page.getByTestId("ctrl-manual-rotate").click();
    await page.getByTestId("ctrl-auto-rotate").click();
    await page.getByTestId("ctrl-pause-animation").click();
    await page.getByTestId("ctrl-pause-animation").click();
    await page.getByTestId("ctrl-replay-animation").click();
    await page.getByTestId("ctrl-reset-view").click();

    const brainGlb = page.waitForResponse(
      (res) =>
        res.url().includes("/assets/models/organs/brain.glb") &&
        res.status() === 200,
    );
    await page.getByTestId("organ-item-brain").click();
    await brainGlb;
    await expect(page.getByTestId("organ-title-uz")).toHaveText("Miya");

    await page.getByTestId("back-to-body-btn").click();
    await expect(page.getByTestId("layer-toggle-skin")).toBeVisible();

    // Verify 206-bones tab is removed while full 3D skeleton system remains interactive
    await expect(page.getByTestId("tab-bones")).toHaveCount(0);
    await page.getByTestId("tab-systems").click();
    await page.getByTestId("system-item-skeletal").click();
    await expect(page.getByTestId("layer-toggle-skeleton")).toBeVisible();
    await page.getByTestId("ctrl-reset-layers").click();

    expect(errors).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`responsive viewport ${vp.name} (${vp.width}x${vp.height}) keeps 3D model visible with 70/30 mobile split`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      const canvas = page.locator("canvas");
      await expect(canvas).toBeVisible({ timeout: 20000 });

      if (vp.mobileDrawer) {
        await expect(page.getByTestId("mobile-info-strip")).toBeVisible();
        await page
          .getByRole("button", { name: "Organlar ro'yxatini ochish" })
          .click();
        await expect(page.getByTestId("organ-item-brain")).toBeVisible();
        await page.getByTestId("organ-item-brain").click();

        // 70/30 check: bottom info strip shows Miya while 3D canvas remains full-width & ~70% height
        await expect(page.getByTestId("mobile-organ-title-uz")).toContainText(
          "Miya",
        );
        const canvasBox = await canvas.boundingBox();
        const stripBox = await page
          .getByTestId("mobile-info-strip")
          .boundingBox();
        expect(canvasBox).not.toBeNull();
        expect(stripBox).not.toBeNull();
        expect(canvasBox!.width).toBeGreaterThanOrEqual(vp.width - 4);
        expect(canvasBox!.height).toBeGreaterThan(stripBox!.height * 1.6);
      } else {
        await expect(page.getByTestId("organ-item-brain")).toBeVisible();
        await page.getByTestId("organ-item-brain").click();
        await expect(page.getByTestId("organ-title-uz")).toHaveText("Miya");
      }

      // Test unified viewport controls on this screen size
      await page.getByTestId("ctrl-zoom-in").click();
      await page.getByTestId("ctrl-zoom-out").click();
      await page.getByTestId("ctrl-manual-rotate").click();
      await page.getByTestId("ctrl-auto-rotate").click();
      await page.getByTestId("ctrl-pause-animation").click();
      await page.getByTestId("ctrl-reset-view").click();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
      expect(errors).toEqual([]);
    });
  }

  test("explores head deep anatomy (skull, teeth, brain layers) with zero errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });

    await page.getByTestId("tab-regions").click();
    await expect(page.getByTestId("region-item-head")).toBeVisible();
    await page.getByTestId("region-item-head").click();
    await expect(page.getByTestId("region-title-uz")).toContainText(
      "Bosh va kalla",
    );

    await page.getByTestId("region-layer-bones").click();
    await page.getByTestId("region-part-teeth_incisor").click();
    await expect(page.getByTestId("region-part-title-uz")).toContainText(
      "Kesuvchi tishlar",
    );
    await page.getByTestId("region-part-brain_frontal").click();
    await expect(page.getByTestId("region-part-title-uz")).toContainText(
      "Peshona bo‘lagi",
    );
    await page.getByTestId("region-isolate-btn").click();
    await page.getByTestId("region-isolate-btn").click();
    await page.getByTestId("back-to-body-btn").click();
    await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });
    expect(errors).toEqual([]);
  });

  test("explores arm/hand and leg/foot deep anatomy with zero errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });

    await page.getByTestId("tab-regions").click();
    await page.getByTestId("region-item-arm").click();
    await expect(page.getByTestId("region-title-uz")).toContainText(
      "Qo‘l va yelka kamari",
    );
    await page.getByTestId("region-part-index").click();
    await expect(page.getByTestId("region-part-title-uz")).toContainText(
      "Ko‘rsatkich barmoq",
    );

    await page.getByTestId("region-item-leg").click();
    await expect(page.getByTestId("region-title-uz")).toContainText(
      "Oyoq va panja",
    );
    await page.getByTestId("region-part-leg_toes").click();
    await expect(page.getByTestId("region-part-title-uz")).toContainText(
      "Oyoq barmoq suyaklari",
    );

    // Verify Orqaga (Back) returns to Arm, Reset Layers & To'liq tana work
    await page.getByTestId("ctrl-go-back").click();
    await expect(page.getByTestId("region-title-uz")).toContainText(
      "Qo‘l va yelka kamari",
    );
    await page.getByTestId("ctrl-reset-layers").click();
    await page.getByTestId("ctrl-back-to-body").click();
    await expect(page.locator("canvas")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("interactive whiteboard mode (55-86 inch), fullscreen toggle, and touch drag guard work cleanly", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 2560, height: 1440 },
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 20000 });

    // Enable Doska (Board) Mode and verify button sizing >= 44px
    await page.getByTestId("ctrl-board-mode").click();
    const zoomBox = await page.getByTestId("ctrl-zoom-in").boundingBox();
    expect(zoomBox).not.toBeNull();
    expect(zoomBox!.height).toBeGreaterThanOrEqual(44);

    // Trigger Fullscreen button (may be denied in headless, must not throw console error)
    await page.getByTestId("ctrl-fullscreen").click();

    // Simulate finger/stylus drag on 3D canvas to rotate without accidentally selecting an organ
    const cbox = await canvas.boundingBox();
    expect(cbox).not.toBeNull();
    const cx = cbox!.x + cbox!.width / 2;
    const cy = cbox!.y + cbox!.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 120, cy + 20, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByTestId("organ-title-uz")).toHaveCount(0);

    // Tap organ cleanly from sidebar on touch board
    await page.getByTestId("organ-item-heart").click();
    await expect(page.getByTestId("organ-title-uz")).toHaveText("Yurak");
    await page.getByTestId("ctrl-back-to-body").click();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
    await context.close();
  });

  test("supports UZ/RU/EN language switching and protects /admin route", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await page.getByTestId("lang-switch-ru").click();
    await expect(page.getByTestId("tab-organs")).toContainText("Органы");
    await expect(page.getByTestId("organ-item-heart")).toContainText("Сердце");

    await page.getByTestId("lang-switch-en").click();
    await expect(page.getByTestId("tab-organs")).toContainText("Organs");
    await expect(page.getByTestId("organ-item-heart")).toContainText("Heart");

    // Verify persistence across reload, then restore UZ
    await page.reload();
    await expect(page.getByTestId("tab-organs")).toContainText("Organs");
    await page.getByTestId("lang-switch-uz").click();
    await expect(page.getByTestId("tab-organs")).toContainText("Organlar");

    // Verify /admin blocks unauthenticated user cleanly
    await page.goto("/admin");
    await expect(
      page.getByText("Administrator kirishi talab qilinadi"),
    ).toBeVisible({ timeout: 15000 });
    expect(errors).toEqual([]);
  });

  test("enforces Google-only Auth Gate before opening site and hides phone/SMS login", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const gate = page.getByTestId("google-auth-gate");
    await expect(gate).toBeVisible({ timeout: 15000 });
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.getByTestId("phone-input")).toHaveCount(0);
    await expect(page.getByTestId("send-otp-btn")).toHaveCount(0);

    // Language switching works on the Auth Gate
    await page.getByTestId("gate-lang-ru").click();
    await expect(page.getByTestId("google-gate-login-btn")).toContainText(
      "Войти через Google",
    );
    await page.getByTestId("gate-lang-en").click();
    await expect(page.getByTestId("google-gate-login-btn")).toContainText(
      "Sign in with Google",
    );
    await page.getByTestId("gate-lang-uz").click();
    await expect(page.getByTestId("google-gate-login-btn")).toContainText(
      "Google bilan kirish",
    );

    // No horizontal overflow on mobile
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    // Official Google SVG logo present & clicking navigates to Google OAuth
    const googleBtn = page.getByTestId("google-gate-login-btn");
    await expect(googleBtn.locator("svg")).toBeVisible();
    await Promise.all([
      page.waitForURL(/accounts\.google\.com|\/api\/auth\/google/, {
        timeout: 15000,
      }),
      googleBtn.click(),
    ]);
    expect(page.url()).toContain("accounts.google.com");

    // /admin also blocks unauthenticated users
    await page.goto("/admin");
    await expect(
      page.getByText("Administrator kirishi talab qilinadi"),
    ).toBeVisible({ timeout: 15000 });
    expect(errors).toEqual([]);
  });

  test("opens full app after Google login, persists session on reload, and returns to Auth Gate on logout", async ({
    page,
  }) => {
    test.setTimeout(180000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    let loggedIn = true;
    await page.route("**/api/auth/me", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: loggedIn
            ? {
                id: "u-test-1",
                email: "student@gmail.com",
                emailVerified: true,
                phone: "",
                phoneVerified: false,
                name: "Test Student",
                picture: "",
                provider: "google",
                authProviders: ["google"],
                role: "user",
                loginCount: 1,
                lastLoginAt: new Date().toISOString(),
                createdAt: new Date().toISOString(),
              }
            : null,
        }),
      });
    });
    await page.route("**/api/auth/logout", async (route) => {
      loggedIn = false;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    });
    await page.route("**/api/systems", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            slug: "cardiovascular",
            nameUz: "Yurak-qon tomir tizimi",
            nameLatin: "Systema cardiovasculare",
            descriptionUz: "Qon aylanishi tizimi",
            colorHex: "#ef4444",
          },
          {
            slug: "nervous",
            nameUz: "Asab tizimi",
            nameLatin: "Systema nervosum",
            descriptionUz: "Markaziy va periferik asab tizimi",
            colorHex: "#eab308",
          },
        ]),
      });
    });
    await page.route("**/api/organs", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            slug: "heart",
            nameUz: "Yurak",
            nameLatin: "Cor",
            systemSlug: "cardiovascular",
            meshId: "Organ_Heart",
            modelUrl: "/assets/models/organs/heart.glb",
            animationUrl: "",
            animationName: "Heartbeat",
            animationDescriptionUz: "Yurak sikli: bo‘lmachalar va qorinchalar qisqarishi.",
            locationUz: "Ko‘krak qafasi",
            functionUz: "Qon haydash",
            howItWorksUz: "Ritmik qisqarish",
            compositionUz: "Miokard va klapanlar",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 1,
          },
          {
            slug: "lungs",
            nameUz: "O‘pka",
            nameLatin: "Pulmones",
            systemSlug: "respiratory",
            meshId: "Organ_Lungs",
            modelUrl: "/assets/models/organs/lungs.glb",
            animationUrl: "",
            animationName: "Breathing",
            animationDescriptionUz: "Nafas olish va chiqarishda o‘pka va diafragma harakati.",
            locationUz: "Ko‘krak bo‘shlig‘i",
            functionUz: "Gaz almashinuvi",
            howItWorksUz: "Alveolalar orqali O2/CO2 almashinuvi",
            compositionUz: "Bronxlar va alveolalar",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 2,
          },
          {
            slug: "brain",
            nameUz: "Miya",
            nameLatin: "Encephalon",
            systemSlug: "nervous",
            meshId: "Organ_Brain",
            modelUrl: "/assets/models/organs/brain.glb",
            animationUrl: "",
            animationName: "NeuralSignal",
            animationDescriptionUz: "Bosh miya, orqa miya va neyronlar bo‘ylab nerv impulsi uzatilishi.",
            locationUz: "Kalla suyagi bo‘shlig‘i",
            functionUz: "Markaziy boshqaruv va fikrlash",
            howItWorksUz: "Neyronlar va sinapslar orqali elektr-kimyoviy signal uzatadi",
            compositionUz: "Kulrang va oq modda",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 3,
          },
          {
            slug: "stomach",
            nameUz: "Oshqozon",
            nameLatin: "Gaster",
            systemSlug: "digestive",
            meshId: "Organ_Stomach",
            modelUrl: "/assets/models/organs/stomach.glb",
            animationUrl: "",
            animationName: "Churning",
            animationDescriptionUz: "Oshqozonda ovqat aralashishi.",
            locationUz: "Qorin bo‘shlig‘i",
            functionUz: "Hazm qilish",
            howItWorksUz: "Kislota va fermentlar bilan aralashtirish",
            compositionUz: "Shilliq va mushak qavati",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 4,
          },
          {
            slug: "liver",
            nameUz: "Jigar",
            nameLatin: "Hepar",
            systemSlug: "digestive",
            meshId: "Organ_Liver",
            modelUrl: "/assets/models/organs/liver.glb",
            animationUrl: "",
            animationName: "BileFlow",
            animationDescriptionUz: "O‘t suyuqligi harakati.",
            locationUz: "O‘ng qovurg‘a osti",
            functionUz: "Detoksikatsiya va o‘t ishlab chiqarish",
            howItWorksUz: "Sinusoidlar va o‘t yo‘llari",
            compositionUz: "Gepatotsitlar",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 5,
          },
          {
            slug: "small-intestine",
            nameUz: "Ingichka ichak",
            nameLatin: "Intestinum tenue",
            systemSlug: "digestive",
            meshId: "Organ_SmallIntestine",
            modelUrl: "/assets/models/organs/small_intestine.glb",
            animationUrl: "",
            animationName: "Peristalsis",
            animationDescriptionUz: "Oziq moddalar so‘rilishi.",
            locationUz: "Qorin bo‘shlig‘i",
            functionUz: "Hazm va so‘rilish",
            howItWorksUz: "Vorsinkalar orqali so‘rilish",
            compositionUz: "12 barmoqli, och va yonbosh ichak",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 6,
          },
          {
            slug: "kidneys",
            nameUz: "Buyraklar",
            nameLatin: "Renes",
            systemSlug: "urinary",
            meshId: "Organ_Kidneys",
            modelUrl: "/assets/models/organs/kidneys.glb",
            animationUrl: "",
            animationName: "Filtration",
            animationDescriptionUz: "Buyraklarda qon filtratsiyasi va siydik hosil bo‘lishi.",
            locationUz: "Bel sohasi",
            functionUz: "Qonni tozalash va suv-tuz muvozanati",
            howItWorksUz: "Nefronlar orqali filtratsiya va qayta so‘rilish",
            compositionUz: "Po‘stloq, mag‘iz va jom",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 7,
          },
          {
            slug: "bladder",
            nameUz: "Siydik pufagi",
            nameLatin: "Vesica urinaria",
            systemSlug: "urinary",
            meshId: "Organ_Bladder",
            modelUrl: "/assets/models/organs/bladder.glb",
            animationUrl: "",
            animationName: "BladderCycle",
            animationDescriptionUz: "Siydik pufagining to‘lishi va qisqarishi.",
            locationUz: "Kichik chanoq",
            functionUz: "Siydikni to‘plash va chiqarish",
            howItWorksUz: "Detruzor va sfinkterlar hamkorligi",
            compositionUz: "Uroteliy va detruzor mushak",
            connectionsUz: [],
            cameraFocus: { position: [0, 0, 2.2], target: [0, 0, 0], zoomDistance: 2.2 },
            internalParts: [],
            order: 8,
          },
        ]),
      });
    });
    await page.route("**/api/bones", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // Gate stays closed and 3D lab opens
    await expect(page.getByTestId("google-auth-gate")).toHaveCount(0);
    await expect(page.locator("canvas")).toBeVisible({ timeout: 25000 });
    await expect(page.getByTestId("organ-item-heart")).toBeVisible();

    // Reloading preserves session without asking for Google login
    await page.reload();
    await expect(page.getByTestId("google-auth-gate")).toHaveCount(0);
    await expect(page.locator("canvas")).toBeVisible({ timeout: 25000 });

    // Switch Skeleton / Muscle layer modes, 14 muscle groups, and educational movement animations
    await page.getByTestId("mode-muscles-only").click();
    await page.getByTestId("muscle-group-select").selectOption("upper-arm");
    await page.getByTestId("muscle-anim-select").selectOption("arm-flex");
    await page.getByTestId("mode-skeleton-only").click();
    await page.getByTestId("mode-skeleton-muscles").click();

    // 7-bosqich: Vessel filters (Arteries / Veins / All) on full body
    await page.getByTestId("vessel-filter-arteries").click();
    await page.getByTestId("vessel-filter-veins").click();
    await page.getByTestId("vessel-filter-all").click();

    // 3-bosqich + 7-bosqich: Heart cutaway, transparent, slow speed, phase step & Capillaries 3D
    await page.getByTestId("organ-item-heart").click();
    await expect(page.getByTestId("heart-view-cutaway")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("heart-view-transparent").click();
    await page.getByTestId("heart-view-cutaway").click();
    await page.getByTestId("anim-speed-slow").click();
    await page.getByTestId("anim-phase-atrial-systole").click();
    await page.getByTestId("internal-part-heart-left-ventricle").click();
    await expect(page.getByTestId("selected-cardio-part-details")).toContainText(
      "Ventriculus sinister",
    );
    await page.getByTestId("heart-capillaries-toggle").click();
    await expect(page.getByTestId("internal-part-cap-network")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("internal-part-cap-network").click();
    await expect(page.getByTestId("selected-cardio-part-details")).toContainText(
      "Rete capillare",
    );

    // 3-bosqich: Lungs Alveoli 3D zoom & inhale phase
    await page.getByTestId("organ-item-lungs").click();
    await expect(page.getByTestId("lungs-alveoli-zoom")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("lungs-alveoli-zoom").click();
    await page.getByTestId("anim-phase-inhale").click();
    await page.getByTestId("internal-part-lungs-alveoli").click();
    await expect(page.getByTestId("selected-cardio-part-details")).toContainText(
      "Alveoli pulmonis",
    );

    // 4-bosqich: Brain sections (Sagittal, Coronal), Corpus Callosum, Neuron 3D (Nodes of Ranvier), Spinal Cord cross-section
    await page.getByTestId("organ-item-brain").click();
    await expect(page.getByTestId("brain-view-sagittal")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("brain-view-coronal").click();
    await page.getByTestId("brain-view-sagittal").click();
    await page.getByTestId("internal-part-brain-corpus-callosum").click();
    await expect(page.getByTestId("selected-nervous-part-details")).toContainText(
      "Corpus callosum",
    );
    await page.getByTestId("brain-submodel-neuron").click();
    await expect(page.getByTestId("anim-phase-saltatory-axon")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("anim-phase-saltatory-axon").click();
    await page.getByTestId("internal-part-neuron-ranvier").click();
    await expect(page.getByTestId("selected-nervous-part-details")).toContainText(
      "Nodi Ranvier",
    );
    await page.getByTestId("brain-submodel-spinal_cord").click();
    await page.getByTestId("internal-part-spinal-gray-matter").click();
    await expect(page.getByTestId("selected-nervous-part-details")).toContainText(
      "Substantia grisea",
    );

    // 5-bosqich: Digestive system (Stomach cutaway/rugae, Liver + Lobule 3D, Small Intestine + Villi 3D)
    await page.getByTestId("organ-item-stomach").click();
    await expect(page.getByTestId("digestive-view-cutaway")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("digestive-view-transparent").click();
    await page.getByTestId("digestive-view-cutaway").click();
    await page.getByTestId("internal-part-stomach-rugae").click();
    await expect(page.getByTestId("selected-digestive-part-details")).toContainText(
      "Plicae gastricae",
    );

    await page.getByTestId("organ-item-liver").click();
    await expect(page.getByTestId("digestive-micro-toggle")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("internal-part-liver-gallbladder").click();
    await expect(page.getByTestId("selected-digestive-part-details")).toContainText(
      "Vesica biliaris",
    );
    await page.getByTestId("digestive-micro-toggle").click();
    await page.getByTestId("internal-part-lobule-hepatocytes").click();
    await expect(page.getByTestId("selected-digestive-part-details")).toContainText(
      "Hepatocyti",
    );

    await page.getByTestId("organ-item-small-intestine").click();
    await expect(page.getByTestId("digestive-micro-toggle")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("digestive-micro-toggle").click();
    await page.getByTestId("internal-part-villi-epithelium").click();
    await expect(page.getByTestId("selected-digestive-part-details")).toContainText(
      "Villi intestinales",
    );

    // 6-bosqich: Urinary system (Kidneys cutaway/pyramids, Nephron 3D/glomerulus, Bladder cutaway/detrusor)
    await page.getByTestId("organ-item-kidneys").click();
    await expect(page.getByTestId("urinary-nephron-toggle")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("urinary-view-transparent").click();
    await page.getByTestId("urinary-view-cutaway").click();
    await page.getByTestId("internal-part-kidney-pyramids").click();
    await expect(page.getByTestId("selected-urinary-part-details")).toContainText(
      "Pyramides renales",
    );
    await page.getByTestId("urinary-nephron-toggle").click();
    await page.getByTestId("internal-part-nephron-glomerulus").click();
    await expect(page.getByTestId("selected-urinary-part-details")).toContainText(
      "Glomerulus",
    );

    await page.getByTestId("organ-item-bladder").click();
    await expect(page.getByTestId("urinary-view-cutaway")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("internal-part-bladder-detrusor").click();
    await expect(page.getByTestId("selected-urinary-part-details")).toContainText(
      "Musculus detrusor vesicae",
    );
    await page.getByTestId("internal-part-bladder-urethra").click();
    await expect(page.getByTestId("selected-urinary-part-details")).toContainText(
      "Urethra",
    );
    await page.getByTestId("back-to-body-btn").click();

    // 9-bosqich: Skin 3D Cross-Section (layers, thickness presets, 20 parts)
    await page.getByTestId("skin-cross-section-btn").click();
    await expect(page.getByTestId("skin-cross-section-panel")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("skin-layer-dermis").click();
    await page.getByTestId("skin-layer-dermis").click();
    await page.getByTestId("skin-thickness-thick").click();
    await page.getByTestId("skin-thickness-thin").click();
    await page.getByTestId("skin-thickness-normal").click();
    await page.getByTestId("skin-part-skin-meissner").click();
    await expect(page.getByTestId("selected-skin-part-details")).toContainText(
      "Corpuscula tactus",
    );
    await page.getByTestId("skin-part-skin-eccrine").click();
    await expect(page.getByTestId("selected-skin-part-details")).toContainText(
      "Glandulae sudoriferae merocrinae",
    );
    await page.getByTestId("back-to-body-btn").click();

    // Audit check: Systems tab consecutive 10x clicks work reliably every single time
    await page.getByTestId("tab-systems").click();
    for (let round = 0; round < 10; round++) {
      await page.getByTestId("system-item-cardiovascular").click();
      await page.getByTestId("system-item-nervous").click();
    }

    // 11-bosqich: Endocrine System 3D & Hormones (7 glands, zero reproductive)
    await page.getByTestId("endocrine-mode-btn").click();
    await expect(page.getByTestId("endocrine-system-panel")).toBeVisible({
      timeout: 15000,
    });
    await page.getByTestId("endocrine-gland-endocrine-pituitary").click();
    await expect(page.getByTestId("selected-endocrine-details")).toContainText(
      "Somatotropinum (GH)",
    );
    await page.getByTestId("endocrine-gland-endocrine-thyroid").click();
    await expect(page.getByTestId("selected-endocrine-details")).toContainText(
      "Tiroksin (T4) va triyodtironin (T3)",
    );
    await page.getByTestId("endocrine-gland-endocrine-adrenal").click();
    await expect(page.getByTestId("selected-endocrine-details")).toContainText(
      "Kortizol va adrenalin",
    );
    await page.getByTestId("endocrine-gland-endocrine-pancreas-islets").click();
    await expect(page.getByTestId("selected-endocrine-details")).toContainText(
      "Insulin va glukagon",
    );
    await page.getByTestId("back-to-body-btn").click();

    // Head & Neck 14-group Atlas + 10 View Modes check
    await page.getByTestId("tab-regions").click();
    await page.getByTestId("region-item-head").click();
    await expect(page.getByTestId("head-mode-skull")).toBeVisible({
      timeout: 15000,
    });
    for (const mode of [
      "external",
      "skull",
      "face",
      "brain",
      "eye",
      "nose",
      "mouth",
      "teeth_jaw",
      "ear",
      "muscles",
      "nerves",
      "vessels",
      "external",
    ]) {
      await page.getByTestId(`head-mode-${mode}`).click();
    }
    for (const anim of ["blink", "gaze", "mouth", "head_turn", "jaw", "auto"]) {
      await page.getByTestId(`head-anim-${anim}`).click();
    }
    await page.getByTestId("head-speed-1.5").click();
    await page.getByTestId("head-anim-toggle").click();
    await page.getByTestId("head-anim-reset").click();
    await expect(page.getByTestId("head-skin-opacity-value")).toHaveText("18%");
    await page.getByTestId("head-skin-opacity-45").click();
    await expect(page.getByTestId("head-skin-opacity-value")).toHaveText("45%");
    await page.getByTestId("head-skin-opacity-15").click();
    await expect(page.getByTestId("head-skin-opacity-value")).toHaveText("15%");
    await page.getByTestId("head-skin-opacity-0").click();
    await expect(page.getByTestId("head-skin-opacity-value")).toHaveText("0%");
    await page.getByTestId("head-skin-opacity-100").click();
    await expect(page.getByTestId("head-skin-opacity-value")).toHaveText("100%");
    await page.getByTestId("head-skin-transparency-toggle").click();
    await expect(page.getByTestId("head-skin-opacity-value")).toHaveText("18%");
    await page.getByTestId("head-layer-skin").click();
    await expect(page.getByTestId("head-layer-skin")).toHaveText("Teri: OFF");
    await page.getByTestId("head-layer-muscles").click();
    await expect(page.getByTestId("head-layer-muscles")).toHaveText("Yuz mushaklari: OFF");
    await page.getByTestId("head-layer-bones").click();
    await expect(page.getByTestId("head-layer-bones")).toHaveText("Bosh suyagi: OFF");
    await page.getByTestId("head-layer-brain").click();
    await expect(page.getByTestId("head-layer-brain")).toHaveText("Miya: OFF");
    await page.getByTestId("head-layer-skin").click();
    await page.getByTestId("head-layer-muscles").click();
    await page.getByTestId("head-layer-bones").click();
    await page.getByTestId("head-layer-brain").click();
    await page.getByTestId("region-part-ear_cochlea").click();
    await expect(page.getByTestId("region-part-title-uz")).toContainText(
      "Ichki quloq",
    );
    await page.getByTestId("back-to-body-btn").click();

    // Logout returns immediately to Google Auth Gate
    await page.getByTestId("auth-logout-btn").click();
    await expect(page.getByTestId("google-auth-gate")).toBeVisible({
      timeout: 10000,
    });
    expect(errors).toEqual([]);
  });

  test("microscopic lab (cell & DNA), 3D quiz, and AI tutor work seamlessly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/api/auth/status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ googleConfigured: true }),
      });
    });
    await page.route("**/api/auth/me", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: {
            id: "u1",
            name: "Talaba",
            email: "talaba@example.com",
            emailVerified: true,
            provider: "google",
            authProviders: ["google"],
            role: "user",
          },
        }),
      });
    });
    await page.route("**/api/systems", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { slug: "nervous", nameUz: "Asab tizimi", nameLatin: "Systema nervosum" },
          { slug: "circulatory", nameUz: "Qon aylanish tizimi", nameLatin: "Systema cardiovasculare" },
        ]),
      });
    });
    await page.route("**/api/organs", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            slug: "heart",
            meshId: "Heart",
            nameUz: "Yurak",
            nameLatin: "Cor",
            systemSlug: "circulatory",
            locationUz: "Ko‘krak qafasi",
            functionUz: "Qon haydaydi",
            howItWorksUz: "4 kamerali nasos",
            compositionUz: "Miokard",
            connectionsUz: [],
            modelUrl: "/assets/models/organs/heart.glb",
            animationUrl: "/assets/models/organs/heart.glb",
            animationName: "beat",
            animationDescriptionUz: "Yurak urishi",
            cameraFocus: { position: [0, 0, 2], target: [0, 0, 0], zoomDistance: 2 },
            internalParts: [],
            order: 1,
          },
        ]),
      });
    });
    await page.route("**/api/bones", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });

    await page.getByTestId("micro-lab-btn").click();
    await expect(page.getByTestId("micro-lab-overlay")).toBeVisible();
    await page.getByTestId("micro-part-cell-mitochondria").click();
    await expect(page.getByTestId("micro-lab-overlay")).toContainText("ATF");
    await page.getByTestId("micro-specimen-dna").click();
    await page.getByTestId("micro-part-dna-adenine").click();
    await expect(page.getByTestId("micro-lab-overlay")).toContainText("Timin");
    await page.getByTestId("micro-lab-btn").click();

    await page.getByTestId("biology-quiz-btn").click();
    await expect(page.getByTestId("biology-quiz-modal")).toBeVisible();
    await page.getByTestId("quiz-option-0").click();
    await expect(page.getByTestId("quiz-score-badge")).toContainText("1/1");
    await page.getByTestId("quiz-next-btn").click();
    await page.getByLabel("Viktorinani yopish").click();

    await page.route("**/api/ai/tts", async (route) => {
      const pcmBytes = 24000 * 2 * 2; // 2 seconds of 24kHz 16-bit mono PCM
      const silentWav = Buffer.alloc(44 + pcmBytes);
      silentWav.write("RIFF", 0);
      silentWav.writeUInt32LE(36 + pcmBytes, 4);
      silentWav.write("WAVE", 8);
      silentWav.write("fmt ", 12);
      silentWav.writeUInt32LE(16, 16);
      silentWav.writeUInt16LE(1, 20);
      silentWav.writeUInt16LE(1, 22);
      silentWav.writeUInt32LE(24000, 24);
      silentWav.writeUInt32LE(48000, 28);
      silentWav.writeUInt16LE(2, 32);
      silentWav.writeUInt16LE(16, 34);
      silentWav.write("data", 36);
      silentWav.writeUInt32LE(pcmBytes, 40);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          audioBase64: silentWav.toString("base64"),
          mimeType: "audio/wav",
          model: "gemini-2.5-flash-preview-tts",
        }),
      });
    });

    await page.getByTestId("ai-tutor-btn").click();
    await expect(page.getByTestId("ai-tutor-modal")).toBeVisible();
    await page.getByTestId("ai-voice-Aoede").click();
    await page.getByTestId("ai-speak-welcome").click();
    await page.getByTestId("ai-tutor-input").fill("DNK nima?");
    await page.getByTestId("ai-tutor-send").click();
    await expect(page.getByTestId("ai-tutor-modal")).toContainText("Adenin");
    await page.getByLabel("AI Ustozni yopish").click();

    // Verify Organ Info Voice Button (Play, Pause, Resume, Stop, 3 languages, no AI Tutor modal)
    await page.getByTestId("organ-item-heart").click();
    await expect(page.getByTestId("organ-voice-btn")).toHaveText("Eshitish");
    await page.getByTestId("lang-switch-ru").click();
    await expect(page.getByTestId("organ-voice-btn")).toHaveText("Озвучить");
    await page.getByTestId("lang-switch-en").click();
    await expect(page.getByTestId("organ-voice-btn")).toHaveText("Listen");
    await page.getByTestId("lang-switch-uz").click();
    await page.getByTestId("organ-voice-btn").click();
    await expect(page.getByTestId("ai-tutor-modal")).toHaveCount(0);
    await expect(page.getByTestId("organ-voice-btn-stop")).toBeVisible();
    await page.getByTestId("organ-voice-btn-stop").click();
    await expect(page.getByTestId("organ-voice-btn")).toBeVisible();

    // Verify mobile viewport (375x812) also shows InfoVoiceButton cleanly
    await page.getByTestId("back-to-body-btn").click();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByTestId("micro-lab-btn").click();
    await expect(page.getByTestId("micro-voice-btn")).toBeVisible();
    await page.getByTestId("micro-lab-btn").click();

    expect(errors).toEqual([]);
  });

  test("authenticated responsive layout passes across all 9 required viewports with zero horizontal overflow", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.route("**/api/auth/status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ googleConfigured: true }),
      });
    });
    await page.route("**/api/auth/me", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          user: {
            id: "e2e-user-1",
            email: "student@biologiya.uz",
            emailVerified: true,
            name: "Test Talaba",
            provider: "google",
            authProviders: ["google"],
            role: "user",
          },
        }),
      });
    });
    await page.route("**/api/systems", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          { slug: "nervous", nameUz: "Asab tizimi", nameLatin: "Systema nervosum" },
          { slug: "circulatory", nameUz: "Qon aylanish tizimi", nameLatin: "Systema cardiovasculare" },
        ]),
      });
    });
    await page.route("**/api/organs", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([
          {
            slug: "heart",
            meshId: "Organ_Heart",
            nameUz: "Yurak",
            nameLatin: "Cor",
            systemSlug: "circulatory",
            locationUz: "Ko‘krak qafasi",
            functionUz: "Qon haydaydi",
            howItWorksUz: "Ritmik qisqaradi",
            compositionUz: "Miokard",
            connectionsUz: [],
            modelUrl: "/assets/models/organs/heart.glb",
            animationUrl: "",
            animationName: "heartbeat",
            animationDescriptionUz: "Yurak urishi",
            cameraFocus: { position: [0, 0, 1], target: [0, 0, 0], zoomDistance: 1.5 },
            internalParts: [],
            order: 1,
          },
        ]),
      });
    });
    await page.route("**/api/bones", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    });

    const targetViewports = [
      { width: 320, height: 640 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ];

    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });

    for (const vp of targetViewports) {
      await page.setViewportSize(vp);
      await expect(async () => {
        const canvasBox = await page.locator("canvas").boundingBox();
        expect(canvasBox).not.toBeNull();
        expect(canvasBox!.width).toBeGreaterThan(180);
        expect(canvasBox!.height).toBeGreaterThan(180);
      }).toPass({ timeout: 5000 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
