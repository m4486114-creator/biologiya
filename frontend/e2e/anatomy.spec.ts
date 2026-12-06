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
      (res) => res.url().includes("/assets/models/human_body.glb") && res.status() === 200,
    );

    await page.goto("/");

    // Verify all 13 organs appear in sidebar
    for (const slug of EXPECTED_ORGANS) {
      await expect(page.getByTestId(`organ-item-${slug}`)).toBeVisible({
        timeout: 15000,
      });
    }

    await bodyGlbPromise;

    // Verify 3D canvas is visible and sized
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(async () => {
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(300);
      expect(box!.height).toBeGreaterThan(300);
    }).toPass({ timeout: 10000 });

    // Toggle anatomical layers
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
      timeout: 15000,
    });

    // Click Heart
    const heartGlb = page.waitForResponse(
      (res) => res.url().includes("/assets/models/organs/heart.glb") && res.status() === 200,
    );
    await page.getByTestId("organ-item-heart").click();
    await heartGlb;

    await expect(page.getByTestId("organ-title-uz")).toHaveText("Yurak");
    await expect(page.getByTestId("organ-title-latin")).toHaveText("Cor");

    // Select an internal part
    await page.getByTestId("internal-part-heart-left-ventricle").click();
    await expect(page.getByText("Chap qorincha").first()).toBeVisible();

    // Test unified controls: Zoom, Manual Rotate, Auto Rotate, Pause/Play Animation, Replay
    await page.getByTestId("ctrl-zoom-in").click();
    await page.getByTestId("ctrl-zoom-out").click();
    await page.getByTestId("ctrl-manual-rotate").click();
    await page.getByTestId("ctrl-auto-rotate").click();
    await page.getByTestId("ctrl-pause-animation").click();
    await page.getByTestId("ctrl-pause-animation").click();
    await page.getByTestId("ctrl-replay-animation").click();
    await page.getByTestId("ctrl-reset-view").click();

    // Switch to Brain & Lungs
    const brainGlb = page.waitForResponse(
      (res) => res.url().includes("/assets/models/organs/brain.glb") && res.status() === 200,
    );
    await page.getByTestId("organ-item-brain").click();
    await brainGlb;
    await expect(page.getByTestId("organ-title-uz")).toHaveText("Miya");

    // Return to full human body
    await page.getByTestId("back-to-body-btn").click();
    await expect(page.getByTestId("layer-toggle-skin")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("mobile viewport (375x812) is responsive without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.locator("canvas")).toBeVisible({ timeout: 15000 });

    // Open mobile Organlar drawer
    await page.getByRole("button", { name: "Organlar ro'yxatini ochish" }).click();
    await expect(page.getByTestId("organ-item-lungs")).toBeVisible();
    await page.getByTestId("organ-item-lungs").click();
    await expect(page.getByTestId("organ-title-uz")).toHaveText("O'pka");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});

