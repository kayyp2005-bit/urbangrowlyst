import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { submitDemoRequest, type DemoRequest } from "./submit-demo";

const validFull: DemoRequest = {
  name: "Priya Sharma",
  businessName: "Brew & Bean Cafe",
  phone: "9876543210",
  businessType: "Café",
  branches: "1",
  preferredTime: "Morning",
};

beforeEach(() => {
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
  vi.stubEnv("TELEGRAM_CHAT_ID", "");
  vi.stubEnv("GOOGLE_SHEET_WEBHOOK_URL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("submitDemoRequest", () => {
  it("rejects a phone number that is not a valid 10-digit Indian mobile", async () => {
    const res = await submitDemoRequest({ ...validFull, phone: "12345" }, "full");
    expect(res).toEqual({ ok: false, message: "Please enter a valid 10-digit mobile number." });
  });

  it("returns the graceful error when no delivery destination is configured", async () => {
    const res = await submitDemoRequest(validFull, "full");
    expect(res).toEqual({
      ok: false,
      message: "Sorry, we couldn't send your request right now. Please call or WhatsApp us instead.",
    });
  });

  it("sends a full request to Telegram and reports success", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "-1001234567890");
    const calls: Array<{ url: unknown; init?: RequestInit }> = [];
    const fetchMock = vi.fn(async (url: unknown, init?: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await submitDemoRequest(validFull, "full");

    expect(res).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.telegram.org/bottest-token/sendMessage");
    const body = JSON.parse(String(calls[0].init?.body));
    expect(body.chat_id).toBe("-1001234567890");
    expect(body.text).toContain("Priya Sharma");
    expect(body.text).toContain("Brew &amp; Bean Cafe");
  });

  it("documents placeholder env vars for the demo form in .env.example", () => {
    const envExample = readFileSync(resolve(process.cwd(), ".env.example"), "utf8");
    expect(envExample).toContain("# TELEGRAM_BOT_TOKEN=");
    expect(envExample).toContain("# TELEGRAM_CHAT_ID=");
    expect(envExample).toContain("# GOOGLE_SHEET_WEBHOOK_URL=");
  });
});
