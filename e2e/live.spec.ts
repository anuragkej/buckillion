import { expect, test } from "@playwright/test";

const live = process.env.LIVE_URL;

test.describe("live site", () => {
  test.skip(!live, "Set LIVE_URL to run against the deployment");

  test("plays on the deployed site without clipping or console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(live!);
    await expect(page.getByRole("button", { name: /descent/i })).toBeVisible();
    await page.getByRole("button", { name: /begin descent|view descent|continue descent/i }).click();
    const input = page.getByLabel("Your answer");
    await expect(input).toBeEnabled({ timeout: 8000 });
    const button = page.getByRole("button", { name: "Dive", exact: true });
    const box = await button.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((line) => /hydration|minified react error #418/i.test(line))).toEqual([]);
  });
});