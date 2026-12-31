import { beforeEach, describe, expect, it, vi } from "vitest";

const { redirectMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((url: string): never => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("./signup-form", () => ({
  default: () => null,
}));

import SignupPage from "./page";

describe("/signup", () => {
  beforeEach(() => {
    redirectMock.mockClear();
  });

  it("sends a visitor without an invite to the Sign in page", async () => {
    await expect(
      SignupPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("treats a blank invite parameter as no invite", async () => {
    await expect(
      SignupPage({ searchParams: Promise.resolve({ invite: "   " }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("shows the sign-up form to an invited teammate", async () => {
    const element = await SignupPage({
      searchParams: Promise.resolve({ invite: "tok-123" }),
    });
    expect(redirectMock).not.toHaveBeenCalled();
    expect(element).toBeTruthy();
  });
});
