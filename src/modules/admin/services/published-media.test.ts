import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/modules/panels/services/db", () => ({ panelDb: { panelAdminRecord: { findMany } } }));

import { invalidatePublishedMedia, publishedContent } from "./published-media";

const slotId = "index.94dbfcc12e4391e354"; // initial src: assets/img/or-hero.jpg
const row = (seq: number, src: string, time = "2026-12-01T00:00:00.000Z") => ({
  key: "cms:" + slotId,
  data: { current: { seq, value: { src, alt: "x" }, actor: "a", time }, draft: null, history: [] },
});

describe("publishedContent", () => {
  beforeEach(() => { invalidatePublishedMedia(); findMany.mockReset(); });

  it("maps a published upload onto the bundled public image path", async () => {
    findMany.mockResolvedValue([row(1, "/api/panels/files/cms-image-abc")]);
    expect((await publishedContent()).images.get("/img/or-hero.jpg")).toEqual({ legacyId: "cms-image-abc" });
  });
  it("ignores never-published slots and non-upload sources", async () => {
    findMany.mockResolvedValue([row(0, "/api/panels/files/cms-image-abc")]);
    expect((await publishedContent()).images.size).toBe(0);
    invalidatePublishedMedia();
    findMany.mockResolvedValue([row(2, "https://evil.example/x.jpg")]);
    expect((await publishedContent()).images.size).toBe(0);
  });
});
