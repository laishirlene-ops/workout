// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getBest, saveBest, hasSeenOnboarding, markOnboardingSeen, resetSessionForTests } from "./storage";

beforeEach(() => { localStorage.clear(); resetSessionForTests(); });
afterEach(() => vi.restoreAllMocks());

describe("storage", () => {
  it("ST-H1 best scores are kept per game", () => {
    expect(saveBest("hill-dash", 50)).toBe(true); expect(saveBest("sky-glide", 20)).toBe(true);
    expect(getBest("hill-dash")).toBe(50); expect(getBest("sky-glide")).toBe(20);
    expect(saveBest("hill-dash", 40)).toBe(false); expect(getBest("hill-dash")).toBe(50);
  });
  it("ST-E1 a score saved by the first version (one game) is still read", () => {
    localStorage.setItem("hilldash.best", "88");
    expect(getBest("hill-dash")).toBe(88); expect(getBest("sky-glide")).toBe(0);
    expect(saveBest("hill-dash", 70)).toBe(false); expect(saveBest("hill-dash", 90)).toBe(true);
  });
  it("ST-E2 the intro flag", () => { expect(hasSeenOnboarding()).toBe(false); markOnboardingSeen(); expect(hasSeenOnboarding()).toBe(true); });
  it("ST-E3 blocked storage never throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("x"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("x"); });
    expect(getBest("hill-dash")).toBe(0); expect(saveBest("hill-dash", 5)).toBe(true); expect(hasSeenOnboarding()).toBe(false);
    expect(() => markOnboardingSeen()).not.toThrow();
    expect(hasSeenOnboarding()).toBe(true); // remembered for this visit even though it could not be saved
  });
});
