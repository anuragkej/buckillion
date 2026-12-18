import fs from "fs";
import path from "path";
import { expect, test, type Page } from "@playwright/test";

const LAUNCH = "2026-12-14T18:00:00.000Z";
const STILL_THAT_NIGHT = "2026-12-15T04:59:00.000Z";
const NEXT_MORNING = "2026-12-15T05:01:00.000Z";

const FIRST_SHARE = (origin: string) =>
  ["Buckillion #1", "60 pts · 600 m", "🐿️🐿️🐿️🐿️🐿️⬛🐿️", "Go deeper into Ohio State", origin].join("\n");

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

async function boot(page: Page, iso: string) {
  await page.clock.install({ time: new Date(iso) });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /descent/i })).toBeEnabled();
}

async function passCountdown(page: Page) {
  const input = page.getByLabel("Your answer");
  await expect(page.getByText("Clock starts in")).toBeVisible();
  if (!(await input.isEnabled())) await page.clock.fastForward(3_500);
  await expect(input).toBeEnabled();
}

async function letTheClockRunOut(page: Page) {
  for (let step = 0; step < 8; step += 1) {
    if (await page.locator(".tier-name").count()) return;
    await page.clock.fastForward(5_000);
    if (await page.locator(".sink-chip").count()) await page.clock.fastForward(2_600);
  }
}

async function settleSink(page: Page) {
  if (!(await page.locator(".sink-chip").count())) return;
  await page.clock.fastForward(50);
  await page.clock.fastForward(2_600);
}

async function dive(page: Page, answer: string) {
  await page.getByLabel("Your answer").fill(answer);
  await page.getByRole("button", { name: "Dive", exact: true }).click();
  await page.locator(".sink-chip, .tier-name, .notice.confirm, .notice.bad").first().waitFor({ state: "visible" });
  await settleSink(page);
}

async function nextRound(page: Page) {
  const surface = page.getByRole("button", { name: /surface/i });
  const descend = page.getByRole("button", { name: /descend/i });
  if (await surface.count()) await surface.click();
  else await descend.click();
}

async function quickRound(page: Page, answer: string) {
  await passCountdown(page);
  await dive(page, answer);
  await nextRound(page);
}

test("plays a full dive, then the next New York day", async ({ page }, testInfo) => {
  const shots = "/opt/cursor/artifacts";
  fs.mkdirSync(shots, { recursive: true });
  const shot = async (name: string) => {
    if (testInfo.project.name !== "desktop") return;
    await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
  };

  await boot(page, LAUNCH);
  await expect(page.getByText(/Dive no\. 001/)).toBeVisible();
  await shot("01-start");

  await page.getByRole("button", { name: /begin descent/i }).click();

  await passCountdown(page);
  await expect(page.getByRole("heading", { name: "Name a nickname students use for an Ohio State place" })).toBeVisible();
  await shot("02-prompt");
  await dive(page, "The Shoe");
  await expect(page.locator(".tier-name")).toHaveText("🐿️ Squirrel");
  await shot("03-feedback");
  await nextRound(page);

  await passCountdown(page);
  await dive(page, "Buckeye Donut");
  await expect(page.locator(".quote")).toHaveText("“Buckeye Donuts”");
  await expect(page.getByText("+10 pts")).toBeVisible();
  await nextRound(page);

  await passCountdown(page);
  await dive(page, "archie grifin");
  await expect(page.getByText("corrects to Archie Griffin, submit again to confirm")).toBeVisible();
  await page.getByRole("button", { name: "Dive", exact: true }).click();
  await settleSink(page);
  await expect(page.getByText("+10 pts")).toBeVisible();
  await nextRound(page);

  await passCountdown(page);
  await dive(page, "zzzzzz");
  await expect(page.getByText("Not on the list. Try again.")).toBeVisible();
  await expect(page.getByText("Prompt 4 of 7")).toBeVisible();
  await dive(page, "Thompson Library");
  await expect(page.getByText("+10 pts")).toBeVisible();
  await nextRound(page);

  await passCountdown(page);
  await page.getByLabel("Your answer").fill("Carmen Ohio");
  await letTheClockRunOut(page);
  await expect(page.locator(".quote")).toHaveText("“Carmen Ohio”");
  await expect(page.getByText("+10 pts")).toBeVisible();
  await nextRound(page);

  await passCountdown(page);
  await expect(page.getByText("Prompt 6 of 7")).toBeVisible();
  await letTheClockRunOut(page);
  await expect(page.locator(".tier-name")).toHaveText("⬛ Whiff");
  await expect(page.getByText("+0 pts")).toBeVisible();
  await expect(page.getByText("No answer")).toBeVisible();
  await nextRound(page);

  await passCountdown(page);
  await dive(page, "CC");
  await expect(page.locator(".quote")).toHaveText("“Campus Connector”");
  await page.getByRole("button", { name: /surface/i }).click();

  await expect(page.getByRole("heading", { name: "Dive #1 complete" })).toBeVisible();
  await expect(page.locator(".score-hero .points")).toHaveText("60");
  await expect(page.locator(".depth")).toHaveText("600 m · C-Deck");
  await expect(page.locator(".bearing-name")).toHaveText("C-Deck Tourist");
  await expect(page.getByText("Streak 1 · played 1 · avg 60 · best 60")).toBeVisible();
  await page.screenshot({ path: path.join(shots, `04-results-${testInfo.project.name}.png`) });

  await page.getByRole("button", { name: /Buckeye Donuts/ }).click();
  const dialog = page.getByRole("dialog", { name: "The catch" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("YOU", { exact: true })).toBeVisible();
  await expect(dialog.getByText(/Drumstick/)).toBeVisible();
  await dialog.getByRole("button", { name: "💎 1" }).click();
  await expect(dialog.getByRole("listitem")).toHaveCount(1);
  await expect(dialog.getByText("Parker Dairy Store", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: /All / }).click();
  await dialog.getByLabel("Search answers").fill("cane");
  await expect(dialog.getByRole("listitem")).toHaveCount(1);
  await expect(dialog.getByText("Raising Cane's", { exact: true })).toBeVisible();
  await shot("05-catch");
  await dialog.getByRole("button", { name: "Close" }).click();

  const origin = new URL(page.url()).origin;
  const expected = FIRST_SHARE(origin);
  await expect(page.locator(".share-box")).toHaveText(expected);
  await page.locator(".share-box").screenshot({ path: path.join(shots, `06-share-${testInfo.project.name}.png`) });
  await page.getByRole("button", { name: "Copy result" }).click();
  await expect(page.getByRole("button", { name: "Copied ✓" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(expected);

  await page.reload();
  await expect(page.getByRole("button", { name: /view descent/i })).toBeVisible();
  await page.getByRole("button", { name: /view descent/i }).click();
  await expect(page.getByRole("heading", { name: "Dive #1 complete" })).toBeVisible();
  await expect(page.getByText("Prompt 1 of 7")).toHaveCount(0);
  const locked = await page.evaluate(() => localStorage.getItem("buck:v1"));
  const lockedSave = JSON.parse(locked ?? "{}") as { runs: Record<string, { phase: string }> };
  expect(lockedSave.runs["2026-12-14"]?.phase).toBe("done");
  expect(Object.keys(lockedSave.runs)).toEqual(["2026-12-14"]);

  await page.clock.setFixedTime(new Date(STILL_THAT_NIGHT));
  await page.reload();
  await expect(page.getByRole("button", { name: /view descent/i })).toBeVisible();
  await expect(page.getByText(/Dive no\. 001/)).toBeVisible();

  await page.clock.setFixedTime(new Date(NEXT_MORNING));
  await page.reload();
  await expect(page.getByText(/Dive no\. 002/)).toBeVisible();
  await expect(page.getByRole("button", { name: /begin descent/i })).toBeVisible();
  await expect(page.getByText("Streak 1 · played 1 · best 60")).toBeVisible();

  await page.getByRole("button", { name: /begin descent/i }).click();
  for (const answer of [
    "Script Ohio",
    "Lincoln Tower",
    "Jesse Owens",
    "Thompson Library",
    "Gold Pants",
    "Ohio Stadium",
    "BuckID",
  ]) {
    await quickRound(page, answer);
  }

  await expect(page.getByRole("heading", { name: "Dive #2 complete" })).toBeVisible();
  await expect(page.getByText("Streak 2 · played 2 · avg 65 · best 70")).toBeVisible();
  await expect(page.locator(".depth")).toContainText("700 m");
});

test("the dive button stays on screen at phone widths", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.clock.install({ time: new Date(LAUNCH) });
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const start = page.getByRole("button", { name: /begin descent/i });
    await expect(start).toBeVisible();
    await start.click();
    await passCountdown(page);
    const button = page.getByRole("button", { name: "Dive", exact: true });
    const box = await button.boundingBox();
    expect(box, `dive button at ${width}`).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(-1);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow at ${width}`).toBeLessThanOrEqual(1);
  }
  expect(errors.filter((line) => /hydration|minified react error #418/i.test(line))).toEqual([]);
});

test("the tier stays hidden until the sink finishes", async ({ page }) => {
  await page.clock.install({ time: new Date(LAUNCH) });
  for (const [width, height] of [
    [390, 844],
    [812, 800],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByRole("button", { name: /begin descent/i }).click();
    await passCountdown(page);
    await page.getByLabel("Your answer").fill("The Shoe");
    await page.getByRole("button", { name: "Dive", exact: true }).click();

    const chip = page.locator(".sink-chip");
    await expect(chip).toBeVisible();
    await expect(chip).toHaveText("The Shoe");
    await expect(page.locator(".tier-name")).toHaveCount(0);
    await expect(page.locator(".sink-lines")).toContainText("Squirrel");
    await expect(page.locator(".sink-lines")).toContainText("One in a Buckillion");
    await expect(page.locator(".hud-value").nth(0)).toHaveText("0 m");
    await expect(page.locator(".hud-value").nth(1)).toHaveText("0");

    await page.clock.fastForward(800);
    await expect(page.locator(".tier-name")).toHaveCount(0);

    await page.clock.fastForward(200);
    await expect(page.locator(".tier-name")).toHaveText("🐿️ Squirrel");
    await expect(page.locator(".hud-value").nth(0)).toHaveText("100 m");
    await expect(page.locator(".hud-value").nth(1)).toHaveText("10");
    await expect(page.locator(".sink-chip")).toHaveCount(0);

    for (const locator of [page.getByRole("button", { name: "Dive", exact: true }), page.getByLabel("Your answer")]) {
      const box = await locator.boundingBox();
      expect(box, `controls at ${width}`).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(-1);
      expect(box!.y).toBeGreaterThanOrEqual(-1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
    }
    const fit = await page.evaluate(() => {
      const scene = document.querySelector(".scene")?.getBoundingClientRect();
      const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const sceneInside = Boolean(
        scene &&
          scene.left >= -1 &&
          scene.top >= -1 &&
          scene.right <= window.innerWidth + 1 &&
          scene.bottom <= window.innerHeight + 1,
      );
      return { overflow, sceneInside };
    });
    expect(fit.overflow).toBeLessThanOrEqual(1);
    expect(fit.sceneInside).toBe(true);
  }
});

test("a prior day's save does not lock the real dive", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-13T18:00:00.000Z") });
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "buck:v1",
      JSON.stringify({
        playerId: "preview",
        settings: { sound: false, reduceMotion: false },
        runs: {
          "2026-12-13": {
            puzzleNo: 1,
            dateKey: "2026-12-13",
            phase: "done",
            answers: [],
            promptStartedAt: null,
            finishedAt: "2026-12-13T18:00:00.000Z",
            rating: null,
          },
        },
      }),
    );
  });
  await page.reload();
  await expect(page.getByText("Preview · Dive no. 001")).toBeVisible();
  await expect(page.getByRole("button", { name: /view descent/i })).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-12-14T18:00:00.000Z"));
  await page.reload();
  await expect(page.getByText("Dive no. 001 · today")).toBeVisible();
  await expect(page.getByRole("button", { name: /begin descent/i })).toBeVisible();
});
