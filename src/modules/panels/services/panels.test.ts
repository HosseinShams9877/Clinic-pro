// @vitest-environment node
import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST as login } from "@/app/login/route";
import { POST as logout } from "@/app/login/logout/route";
import { GET as apiRead, POST as apiWrite } from "@/app/api/panels/route";
import { GET as download } from "@/app/api/panels/files/[id]/route";
import { panelTitles, type PanelRole } from "../roles";
import { panelDb as db } from "./db";
import { getPanelAccess } from "./access";
import { readPanel } from "./read";

const roles = Object.keys(panelTitles) as PanelRole[];
const tag = randomUUID().slice(0, 8);
const origin = "https://clinic.test";
const password = "ClinicPanelFixturePassword";
const ids = Object.fromEntries(roles.map((role) => [role, tag + "-" + role])) as Record<PanelRole, string>;
let sessionCookies: Record<PanelRole, string>;
const makeRequest = (path: string, cookie?: string, options?: RequestInit) =>
  new Request(origin + path, { ...options, headers: { origin, ...(cookie ? { cookie } : {}), ...options?.headers } });

async function signIn(role: PanelRole, supplied = password, requestOrigin = origin) {
  return login(makeRequest("/login", undefined, {
    method: "POST", headers: { origin: requestOrigin },
    body: new URLSearchParams({ username: ids[role], password: supplied }),
  }));
}

beforeAll(async () => {
  const passwordHash = await hash(password, 4);
  for (const role of roles) {
    await db.user.create({ data: { id: ids[role], username: ids[role], displayName: panelTitles[role], role, passwordHash } });
  }
  await db.doctor.create({ data: { id: ids.doctor, userId: ids.doctor, specialty: "", sharePercentage: 0 } });
  await db.patientProfile.create({ data: { id: ids.patient, userId: ids.patient,
    nationalCode: String(parseInt(tag, 16)).padStart(10, "0"), fileCode: ids.patient, mobile: "09123456789", points: 320,
  } });
  await db.personnelProfile.create({ data: {
    id: ids.personnel, userId: ids.personnel, staffCode: ids.personnel, nationalCode: "", mobile: "",
    position: "", unit: "", employment: "", startDate: "2024-01-01",
  } });
  sessionCookies = {} as Record<PanelRole, string>;
  for (const role of roles) {
    const response = await signIn(role);
    expect(response.status).toBe(303);
    sessionCookies[role] = response.headers.get("set-cookie")!.split(";")[0]!;
  }
});

afterAll(async () => {
  await db.surgery.deleteMany({ where: { createdBy: ids.doctor } });
  const fileIds = (await db.patientRequest.findMany({ where: { patientId: ids.patient }, select: { imagePath: true } })).map((r) => r.imagePath);
  await db.patientRequest.deleteMany({ where: { patientId: ids.patient } });
  await db.panelFile.deleteMany({ where: { id: { in: fileIds } } });
  await db.pointTransaction.deleteMany({ where: { patientId: ids.patient } });
  await db.patientProfile.deleteMany({ where: { userId: ids.patient } });
  await db.personnelProfile.deleteMany({ where: { userId: ids.personnel } });
  await db.doctor.deleteMany({ where: { userId: ids.doctor } });
  await db.user.deleteMany({ where: { id: { in: Object.values(ids) } } });
});

describe("Panel session and route gates", () => {
  it.each(roles)("requires authentication, verifies the role and restricts the server snapshot for %s", async (role) => {
    const path = "/panel/" + role;
    const anonymous = await getPanelAccess(makeRequest(path).headers, role);
    expect(anonymous.redirectTo).toBe("/login");
    const wrongRole = role === "doctor" ? "patient" : "doctor";
    const wrong = await getPanelAccess(makeRequest(path, sessionCookies[wrongRole]).headers, role);
    expect(wrong.redirectTo).toBe("/panel/" + wrongRole);
    const allowed = await getPanelAccess(makeRequest(path, sessionCookies[role]).headers, role);
    expect(allowed.actor?.role).toBe(role);
    expect(allowed.actor?.displayName).toBe(panelTitles[role]);
    const snapshot = await readPanel(allowed.actor!);
    expect(JSON.stringify(snapshot)).not.toContain("passwordHash");
    const response = await apiRead(makeRequest("/api/panels", sessionCookies[role]));
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("refuses invalid passwords and cross-origin forms", async () => {
    expect((await signIn("doctor", "wrong")).headers.get("location")).toBe("/login?invalid=1");
    expect((await signIn("doctor", password, "https://other.test")).status).toBe(403);
    expect((await apiRead(makeRequest("/api/panels"))).status).toBe(401);
  });

  it("issues a secure cookie and revokes the server record on logout", async () => {
    const response = await signIn("doctor");
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toMatch(/__Host-clinic_panel=.*; Path=\/; HttpOnly; Secure; SameSite=Strict/);
    const header = cookie.split(";")[0]!;
    const result = await logout(makeRequest("/login/logout", header, { method: "POST" }));
    expect(result.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await apiRead(makeRequest("/api/panels", header))).status).toBe(401);
  });

  it("rejects expired and forged credentials", async () => {
    await db.panelSession.create({ data: { tokenHash: "0".repeat(64), userId: ids.doctor, expiresAt: new Date(0) } });
    expect((await apiRead(makeRequest("/api/panels", "__Host-clinic_panel=" + "a".repeat(43)))).status).toBe(401);
    const response = await signIn("reception");
    const cookie = response.headers.get("set-cookie")!.split(";")[0]!;
    await db.panelSession.updateMany({ where: { userId: ids.reception }, data: { expiresAt: new Date(0) } });
    expect((await apiRead(makeRequest("/api/panels", cookie))).status).toBe(401);
    sessionCookies.reception = (await signIn("reception")).headers.get("set-cookie")!.split(";")[0]!;
  });
});

describe("Panel workflow and ownership", () => {
  const write = (role: PanelRole, data: object) => apiWrite(makeRequest("/api/panels", sessionCookies[role], {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
  }));

  it("persists a doctor request and shows a reception decision without a time", async () => {
    expect((await write("doctor", { action: "book", name: "مریم احمدی", phone: "۰۹۱۲۳۴۵۶۷۸۹", type: "", date: "2026-11-28" })).status).toBe(200);
    const row = await db.surgery.findFirstOrThrow({ where: { createdBy: ids.doctor } });
    const decision = { action: "decide", id: row.id, status: "confirmed", date: "2026-11-29" };
    expect((await write("secretary", decision)).status).toBe(403);
    expect((await write("reception", decision)).status).toBe(200);
    expect((await write("reception", decision)).status).toBe(409);
    const result = await apiRead(makeRequest("/api/panels", sessionCookies.doctor));
    expect((await result.json()).surgeries[0]).toMatchObject({ status: "confirmed", date: "2026-11-29", time: "" });
  });

  it("serves uploaded referrals to the patient and reception only", async () => {
    const form = new FormData();
    form.set("payload", JSON.stringify({ action: "referral", description: "آزمایشی" }));
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgAB9HFkpgAAAABJRU5ErkJggg==", "base64");
    form.set("file", new File([png], "referral.png", { type: "image/png" }));
    const response = await apiWrite(makeRequest("/api/panels", sessionCookies.patient, { method: "POST", body: form }));
    expect(response.status).toBe(200);
    const result = await response.json();
    const path: string = result.data.referrals[0].attachment;
    const params = { params: Promise.resolve({ id: path.split("/").at(-1)! }) };
    expect((await download(makeRequest(path), params)).status).toBe(401);
    expect((await download(makeRequest(path, sessionCookies.secretary), params)).status).toBe(404);
    expect((await download(makeRequest(path, sessionCookies.patient), params)).headers.get("content-type")).toBe("image/png");
    expect((await download(makeRequest(path, sessionCookies.reception), params)).status).toBe(200);
  });

  it("records festival points and a discount once", async () => {
    expect((await write("patient", { action: "reward", id: "join" })).status).toBe(200);
    expect((await write("patient", { action: "reward", id: "join" })).status).toBe(409);
    expect((await write("patient", { action: "reward", id: "visit" })).status).toBe(200);
    expect((await db.patientProfile.findUnique({ where: { id: ids.patient } }))?.points).toBe(180);
  });
});
