import { expect, test, type Page } from "@playwright/test";

const live = process.env.LIVE_URL;

async function noHydrationErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function assertFits(page: Page, width: number) {
  const button = page.getByRole("button", { name: "Dive", exact: true });
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("live site", () => {
  test.skip(!live, "Set LIVE_URL to run against the deployment");
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("Jeremiah Smith is in the deployed facts", async ({ request }) => {
    const response = await request.get(`${live}/api/facts`);
    expect(response.ok()).toBeTruthy();
    const facts = (await response.json()) as { heisman: { name: string }[]; updatedAsOf: string };
    expect(facts.heisman.map((winner) => winner.name)).toContain("Jeremiah Smith");
    expect(facts.updatedAsOf).toMatch(/^2026-12-/);
  });

  for (const width of [360, 390, 1280]) {
    test(`dive controls fit at ${width}px`, async ({ page }) => {
      const errors = await noHydrationErrors(page);
      await page.setViewportSize({ width, height: width === 1280 ? 800 : 780 });
      await page.goto(live!);
      await page.getByRole("button", { name: /begin descent|view descent|continue descent/i }).click();
      await expect(page.getByLabel("Your answer")).toBeEnabled({ timeout: 8000 });
      await assertFits(page, width);
      await page.screenshot({ path: `/opt/cursor/artifacts/live-${width}.png` });
      expect(errors.filter((line) => /hydration|minified react error #418/i.test(line))).toEqual([]);
    });
  }

  test("full dive, typo confirm, share, and the daily lock", async ({ page }) => {
    const errors = await noHydrationErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(live!);
    const start = page.getByRole("button", { name: /begin descent/i });
    await expect(start).toBeVisible();
    await start.click();

    const answers = ["Script Ohio", "Lincoln Tower", "Jesse Owens", "Thompson Library", "Gold Pants", "Ohio Stadium", "BuckID"];
    for (let index = 0; index < answers.length; index += 1) {
      const input = page.getByLabel("Your answer");
      await expect(input).toBeEnabled({ timeout: 8000 });
      const heading = await page.locator(".prompt-card h2").innerText();
      if (/heisman/i.test(heading)) {
        await input.fill("Jeremiah Smith");
        await page.getByRole("button", { name: "Dive", exact: true }).click();
        await expect(page.getByText("Jeremiah Smith")).toBeVisible();
      } else if (index === 0) {
        await input.fill("script ohii");
        await page.getByRole("button", { name: "Dive", exact: true }).click();
        await expect(page.getByText(/corrects to/i)).toBeVisible();
        await page.getByRole("button", { name: "Dive", exact: true }).click();
      } else {
        await input.fill(answers[index]);
        await page.getByRole("button", { name: "Dive", exact: true }).click();
      }
      const surface = page.getByRole("button", { name: /surface/i });
      const descend = page.getByRole("button", { name: /descend/i });
      await expect(surface.or(descend)).toBeVisible();
      if (await surface.count()) await surface.click();
      else await descend.click();
    }

    await expect(page.getByRole("heading", { name: /complete/i })).toBeVisible();
    await page.getByRole("button", { name: "Copy result" }).click();
    await expect(page.getByRole("button", { name: "Copied ✓" })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(/^Buckillion #\d+\n\d+ pts · [\d,]+ m\n/);
    expect(copied).toContain("Go deeper into Ohio State");
    expect(copied).toContain(live!);

    await page.reload();
    await expect(page.getByRole("button", { name: /view descent/i })).toBeVisible();
    expect(errors.filter((line) => /hydration|minified react error #418/i.test(line))).toEqual([]);
    await page.screenshot({ path: "/opt/cursor/artifacts/live-results.png" });
  });
});
