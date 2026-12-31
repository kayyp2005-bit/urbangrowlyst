import { test, expect } from "@playwright/test";

const MARKETING_PAGES = [
  { path: "/how-it-works" },
  { path: "/ai-review-tool" },
  { path: "/loyalty-program" },
  { path: "/pricing" },
  { path: "/use-cases" },
  { path: "/faq" },
  { path: "/book-a-demo" },
  { path: "/privacy" },
  { path: "/terms" },
];

test.describe("public marketing site", () => {
  test("home page renders the hero, primary CTA and no page errors", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Urban Growlyst | Turn Google searches into loyal customers");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/searching/i);
    await expect(page.getByRole("link", { name: "Book a Free Demo" }).first()).toBeVisible();
    const signIn = page.getByRole("link", { name: "Sign in" }).first();
    await expect(signIn).toBeVisible();
    await expect(signIn).toHaveAttribute("href", "/login");
    expect(pageErrors).toEqual([]);
  });

  for (const { path } of MARKETING_PAGES) {
    test(`renders ${path} with a top-level heading`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toBeVisible();
      await expect(heading).not.toBeEmpty();
    });
  }

  test("header navigation reaches the pricing page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Pricing" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
