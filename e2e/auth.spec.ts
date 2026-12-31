import { test, expect } from "@playwright/test";

const PROTECTED_PAGES = [
  "/dashboard",
  "/inbox",
  "/contacts",
  "/pipelines",
  "/broadcasts",
  "/automations",
  "/flows",
  "/agents",
  "/notifications",
  "/agency",
  "/settings",
];

test.describe("authentication and route protection", () => {
  test("login page renders the sign-in form", async ({ page }) => {
    const response = await page.goto("/login");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/welcome back/i);
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /forgot password/i })).toBeVisible();
  });

  test("signup page renders the account form", async ({ page }) => {
    const response = await page.goto("/signup");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/create account/i);
    await expect(page.locator("#fullName")).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.locator("#confirmPassword")).toBeVisible();
    await expect(page.locator('form button[type="submit"]')).toBeVisible();
  });

  test("forgot-password page renders the reset form", async ({ page }) => {
    const response = await page.goto("/forgot-password");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/reset password/i);
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator('form button[type="submit"]')).toBeVisible();
    await expect(page.getByRole("link", { name: /back to sign in/i })).toBeVisible();
  });

  test("login and signup pages cross-link", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/signup$/);

    await page.getByRole("link", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("protected pages redirect unauthenticated visitors to /login", async ({ page }) => {
    test.setTimeout(120_000);
    for (const path of PROTECTED_PAGES) {
      await page.goto(path);
      await expect(page, `${path} should redirect to /login`).toHaveURL(/\/login$/);
    }
  });
});
