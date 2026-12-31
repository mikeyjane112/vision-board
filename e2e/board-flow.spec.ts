import { test, expect } from "@playwright/test";
test("create board → add wish → move → export sheet (iPhone 14)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Pin the life")).toBeVisible();
  await page.getByRole("button", { name: /Career Leap/ }).first().click();
  await expect(page.getByText(/wishes/)).toBeVisible();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Your wish").fill("Ship it and celebrate");
  await page.getByRole("button", { name: /Paste this wish/ }).click();
  await expect(page.getByText(/Pinned/)).toBeVisible();
  const pin = page.getByRole("button", { name: /sticky item/ }).last();
  const box = await pin.boundingBox();
  if (box) { await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + 70, { steps: 8 }); await page.mouse.up(); }
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByRole("button", { name: /Download PNG/ })).toBeVisible();
});
test("OpenUI generator produces a board", async ({ page }) => {
  await page.goto("/generate");
  await page.getByRole("button", { name: /Generate my board/ }).click();
  await expect(page.getByRole("button", { name: /Pin it as my board/ })).toBeVisible({ timeout: 15000 });
});
