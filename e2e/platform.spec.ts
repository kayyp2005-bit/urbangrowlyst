import { test, expect } from "@playwright/test";

test.describe("platform endpoints", () => {
  test("robots.txt is valid and points to the sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Allow: /");
    expect(body).toMatch(/Sitemap: \S+\/sitemap\.xml/);
  });

  test("sitemap.xml lists the public pages", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    const body = await response.text();
    for (const path of [
      "/how-it-works",
      "/ai-review-tool",
      "/loyalty-program",
      "/pricing",
      "/use-cases",
      "/faq",
      "/book-a-demo",
      "/privacy",
      "/terms",
    ]) {
      expect(body).toContain(path);
    }
  });

  test("unauthenticated API requests are rejected", async ({ request }) => {
    const publicApi = await request.get("/api/v1/me");
    expect(publicApi.status()).toBe(401);
    expect(await publicApi.json()).toMatchObject({ error: { code: "unauthorized" } });

    const appApi = await request.get("/api/whatsapp/config");
    expect(appApi.status()).toBe(401);
    expect(await appApi.json()).toEqual({ error: "Unauthorized" });
  });

  test("unknown paths render the marketing 404 page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist-e2e");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/different route/i);
    await expect(page.getByRole("link", { name: /back to the shopfront/i })).toBeVisible();
  });
});
