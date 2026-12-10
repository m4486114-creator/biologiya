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
            meshId: "Heart_",
            modelUrl: "/assets/models/organs/heart.glb",
            descriptionUz: "Markaziy nasos organi",
            locationUz: "Ko‘krak qafasi",
            functionUz: "Qon haydash",
            internalParts: [],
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

    // Logout returns immediately to Google Auth Gate
    await page.getByTestId("auth-logout-btn").click();
    await expect(page.getByTestId("google-auth-gate")).toBeVisible({
      timeout: 10000,
    });
    expect(errors).toEqual([]);
  });
});
