import { mkdtemp, readdir, rm, writeFile, mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseUpload, slotFolder, syncSlotFiles, uploadPath, uploadUrl, writeUpload } from "./cms-files";
import { applyTexts } from "./public-content";
import type { CatalogSlot } from "../types/catalog";

const slot: CatalogSlot = { id: "service.gen.video", page: "p", section: "s", label: "l", url: "u", kind: "video", initial: null, optional: true };
const ref = (src: string, seq = 1) => ({ seq, value: { src, alt: "" }, actor: "", time: "" });
let dir: string;
beforeEach(async () => { dir = await mkdtemp(path.join(os.tmpdir(), "cms-")); vi.spyOn(process, "cwd").mockReturnValue(dir); });
afterEach(async () => { vi.restoreAllMocks(); await rm(dir, { recursive: true, force: true }); });

describe("cms upload folders", () => {
  it("keeps the published file in current/, older ones in history/, and deletes unreferenced files", async () => {
    const a = await writeUpload(slot, Buffer.from("a"), "video/mp4");
    const b = await writeUpload(slot, Buffer.from("b"), "video/mp4");
    const c = await writeUpload(slot, Buffer.from("c"), "video/mp4");
    expect(slotFolder(slot)).toContain(path.join("uploads", "cms", "videos", "service", "service.gen.video"));
    await syncSlotFiles(slot, { current: ref(b.src, 2), draft: null, history: [ref(b.src, 2), ref(a.src, 1)] });
    const list = async (bucket: "current" | "history") => readdir(path.dirname(uploadPath(a.upload, bucket))).catch(() => []);
    expect(await list("current")).toEqual([b.upload.fileName]);
    expect(await list("history")).toEqual([a.upload.fileName]);
    expect(await list("history")).not.toContain(c.upload.fileName); // unreferenced draft is removed
    // dropping a history record removes its file from disk
    await syncSlotFiles(slot, { current: ref(b.src, 2), draft: null, history: [ref(b.src, 2)] });
    expect(await list("history")).toEqual([]);
  });
  it("only accepts well-formed upload URLs", () => {
    expect(parseUpload(uploadUrl(slot, "20261208-101010-abcdef12.mp4"))?.slotId).toBe("service.gen.video");
    expect(parseUpload("/uploads/cms/videos/service/x/../../../etc/passwd")).toBeUndefined();
    expect(parseUpload("/uploads/cms/videos/service/service.gen.video/evil.mp4")).toBeUndefined();
  });
});

describe("applyTexts", () => {
  const texts = new Map([["دکتر الف", "دکتر ب"]]);
  it("replaces exact strings and whole HTML text nodes only", () => {
    expect(applyTexts({ name: "دکتر الف", other: "دکتر الف و ب" }, texts)).toEqual({ name: "دکتر ب", other: "دکتر الف و ب" });
    expect(applyTexts("<h1>دکتر الف</h1><p>دکتر الف و</p>", texts)).toBe("<h1>دکتر ب</h1><p>دکتر الف و</p>");
  });
});
void writeFile; void mkdir;
