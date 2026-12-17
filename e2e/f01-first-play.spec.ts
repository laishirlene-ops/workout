// Needs the pose model on disk first:  npm run fetch-model   (npm run dev does it for you)
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { watch } from "./helpers";

let errors: () => string[];
test.beforeEach(({ page }) => { errors = watch(page); });
test.afterEach(() => { expect(errors()).toEqual([]); });

const noViolations = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); // includes colour contrast

/** Home -> Play, getting past the first-visit intro if it shows. */
async function toSetup(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Play" }).click();
  const skip = page.getByRole("button", { name: "Skip" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
}

test("F01-H1 home has no accessibility violations; the intro and setup follow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Body Arcade", level: 1 })).toBeVisible();
  await noViolations(page);
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("heading", { name: "Prop up your phone" })).toBeVisible();
  await noViolations(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("button", { name: "Start" })).toBeDisabled();
  await noViolations(page);
});

test("F01-H2 the camera starts and, with nobody in view, asks the player to step in", async ({ page }) => {
  await toSetup(page);
  await expect(page.getByText(/step into view/i)).toBeVisible({ timeout: 20_000 }); // model download on first load
});

test("F01-H3 keyboard game: countdown, play, pause, resume, quit", async ({ page }) => {
  await toSetup(page);
  await page.getByRole("button", { name: /keyboard instead/i }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByText("3", { exact: true })).toBeVisible();
  await page.waitForTimeout(3000);               // countdown
  for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) await page.keyboard.press(k);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();
  await noViolations(page);
  await page.getByRole("button", { name: "Resume" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Quit" }).click();
  await expect(page.getByRole("heading", { name: "Body Arcade", level: 1 })).toBeVisible();
});

test("F01-H4 the second game can be picked and played with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Next game" }).click();
  await expect(page.getByText(/Sky Glide:/)).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  const skip = page.getByRole("button", { name: "Skip" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  await page.getByRole("button", { name: /keyboard instead/i }).click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForTimeout(3000);
  await page.keyboard.press("Space");
});

test("F01-N1 a blocked camera shows the blocked message", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("blocked", "NotAllowedError"));
  });
  await toSetup(page);
  await expect(page.getByRole("alert")).toContainText(/camera access is blocked/i);
});

test("F01-E1 no sideways scrolling at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("F01-E2 keyboard only: Tab reaches Play, Enter opens the next screen", async ({ page }) => {
  await page.goto("/");
  const play = page.getByRole("button", { name: "Play" });
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    if (await play.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(play).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /skip|start/i }).first()).toBeVisible();
});

test("F02-E6 the free game keeps working with the network off", async ({ page, context }) => {
  await page.goto("/");
  await context.setOffline(true);
  await toSetup(page);
  await page.getByRole("button", { name: /keyboard instead/i }).click();
  await expect(page.locator("canvas")).toBeVisible();
});

test("L-E1 the legal pages open straight from their URLs", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy Policy", level: 1 })).toBeVisible();
  await noViolations(page);
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of Service", level: 1 })).toBeVisible();
});
