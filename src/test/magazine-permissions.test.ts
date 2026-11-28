import { describe, expect, it } from "vitest";

import { canEditArticle, canPublishArticle, isPublicAtTime } from "@/lib/magazine-permissions";

describe("magazine editorial permissions", () => {
  it("lets editors publish while authors cannot", () => {
    expect(canPublishArticle(["editor"])).toBe(true);
    expect(canPublishArticle(["author"])).toBe(false);
  });

  it("limits writers to their own drafts", () => {
    expect(canEditArticle(["author"], "writer-1", "writer-1", "draft")).toBe(true);
    expect(canEditArticle(["author"], "writer-2", "writer-1", "draft")).toBe(false);
    expect(canEditArticle(["author"], "writer-1", "writer-1", "published")).toBe(false);
  });

  it("makes a scheduled story public only at its scheduled time", () => {
    const releaseTime = "2026-11-30T09:00:00.000Z";
    expect(isPublicAtTime("scheduled", null, releaseTime, new Date("2026-11-30T08:59:59.000Z"))).toBe(false);
    expect(isPublicAtTime("scheduled", null, releaseTime, new Date("2026-11-30T09:00:00.000Z"))).toBe(true);
  });
});