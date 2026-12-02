// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as catalog } from "@/app/api/panels/admin/catalog/route";
import { GET as download } from "@/app/api/panels/files/[id]/route";
import { GET as snapshot, POST as write } from "@/app/api/panels/route";
import { panelDb as db } from "@/modules/panels/services/db";
import { digest } from "@/modules/panels/services/session";
import { tehranDay } from "@/core/i18n/civil-date";

const origin = "https://clinic.test";
const tag = randomUUID();
const users = { admin: tag + "-admin", reception: tag + "-desk", patient: tag + "-patient", other: tag + "-other" };
type User = keyof typeof users;
const sessions = new Map<User, string>();
const ids = Object.values(users);
const pdf = "%PDF-1.7\n% demonstration fixture\n%%EOF";
const date = tehranDay();
const action = { action: "publishLab", patientId: users.patient, name: "آزمایش آزمون", date };
let cmsKey: string | undefined;

function request(user: User, path = "/api/panels", body?: object | FormData) {
  const isForm = body instanceof FormData;
  return new Request(origin + path, { method: body ? "POST" : "GET",
    headers: { origin, cookie: "__Host-clinic_panel=" + sessions.get(user),
      ...(body && !isForm ? { "Content-Type": "application/json" } : {}) },
    body: isForm ? body : body ? JSON.stringify(body) : undefined });
}

const upload = (user: User, content = pdf) => {
  const payload = new FormData();
  payload.set("payload", JSON.stringify(action));
  payload.set("file", new File([content], "test.pdf", { type: "application/pdf" }));
  return write(request(user, undefined, payload));
};

beforeAll(async () => {
  for (const [role, id] of Object.entries(users) as [User, string][]) {
    const token = randomUUID().replaceAll("-", "") + "1".repeat(11);
    sessions.set(role, token);
    await db.user.create({ data: { id, username: id, displayName: id, role: role === "other" ? "patient" : role, passwordHash: "",
      sessions: { create: { tokenHash: digest(token), expiresAt: new Date(Date.now() + 3_600_000) } } } });
  }
  const national = parseInt(tag.slice(0, 8), 16) % 100_000_000;
  for (const [index, id] of [users.patient, users.other].entries()) {
    await db.patientProfile.create({ data: { id, userId: id, nationalCode: String(national * 10 + index).padStart(10, "0"),
      mobile: "09123456789", fileCode: id } });
  }
});

afterAll(async () => {
  const labs = await db.labResult.findMany({ where: { patientId: { in: ids } }, select: { filePath: true } });
  await db.labResult.deleteMany({ where: { patientId: { in: ids } } });
  await db.panelFile.deleteMany({ where: { id: { in: labs.flatMap((row) => row.filePath ?? []) } } });
  await db.panelAdminRecord.deleteMany({ where: { OR: [
    { key: { in: ["permission:user:" + users.reception, "permission:user:" + users.admin] } }, ...(cmsKey ? [{ key: cmsKey }] : []),
  ] } });
  await db.patientProfile.deleteMany({ where: { id: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
});

describe("updated panel services", () => {
  it("publishes a PDF and patient notification and restricts the file to its owner", async () => {
    expect((await upload("patient")).status).toBe(403);
    expect((await upload("admin", "invalid")).status).toBe(400);
    expect((await upload("admin")).status).toBe(200);
    expect((await upload("reception")).status).toBe(409);
    const data = await (await snapshot(request("patient"))).json();
    expect(data.labs).toHaveLength(1);
    const lab = data.labs[0];
    expect(data.messages[0].path).toBe("#patient-tests/" + lab.id);
    const params = { params: Promise.resolve({ id: lab.pdf.split("/").at(-1) }) };
    const owner = await download(request("patient", lab.pdf), params);
    expect(owner.headers.get("content-type")).toBe("application/pdf");
    expect(await owner.text()).toBe(pdf);
    expect((await download(request("other", lab.pdf), params)).status).toBe(404);
  });

  it("enforces individual lab publishing permissions in reception reads and writes", async () => {
    const edit = { action: "adminPermission", scope: "user", target: users.reception, permission: "publishLab", value: false };
    expect((await write(request("reception", undefined, edit))).status).toBe(403);
    expect((await write(request("admin", undefined, edit))).status).toBe(200);
    const response = await (await snapshot(request("reception"))).json();
    expect(response.labs).toEqual({ allowed: false, patients: [], sent: [] });
    expect((await upload("reception")).status).toBe(403);
  });

  it("restricts the catalog, persists CMS revisions, and rejects conflicting writes", async () => {
    expect((await catalog(request("reception", "/api/panels/admin/catalog"))).status).toBe(403);
    const slots = await (await catalog(request("admin", "/api/panels/admin/catalog"))).json();
    const slot = slots.find((item: { kind: string; lang?: string }) => item.kind === "text" && item.lang === "fa");
    cmsKey = "cms:" + slot.id;
    const payload = { action: "adminCms", slot: slot.id, mode: "draft", base: 0, value: "متن آزمون" };
    expect((await write(request("admin", undefined, payload))).status).toBe(200);
    expect((await write(request("admin", undefined, { ...payload, mode: "publish" }))).status).toBe(200);
    expect((await write(request("admin", undefined, { ...payload, mode: "publish" }))).status).toBe(409);
    const state = await (await snapshot(request("admin"))).json();
    expect(state.contents.find((item: { id: string }) => item.id === slot.id).value.current).toMatchObject({ seq: 1, value: payload.value });
    const flag = { action: "adminPermission", scope: "user", target: users.admin, permission: "cmsText", value: false };
    expect((await write(request("admin", undefined, flag))).status).toBe(200);
    const limited = await (await snapshot(request("admin"))).json();
    expect(limited.contents.some((item: { id: string }) => item.id === slot.id)).toBe(false);
    expect((await write(request("admin", undefined, { ...payload, base: 1 }))).status).toBe(403);
  });
});
