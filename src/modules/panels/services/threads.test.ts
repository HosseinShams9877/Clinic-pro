// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { panelDb as db } from "./db";
import { GET, POST } from "@/app/api/panels/route";
import { digest } from "./session";

const prefix = "thread-test-" + randomUUID();
const ids = { admin: prefix + "-admin", one: prefix + "-one", two: prefix + "-two", other: prefix + "-other" };
const sessions = new Map<string, string>();
const position = "position-" + prefix;
const origin = "https://clinic.test";

function request(id: string, body?: object) {
  return new Request(origin + "/api/panels", { method: body ? "POST" : "GET",
    headers: { origin, cookie: "__Host-clinic_panel=" + sessions.get(id), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined });
}

beforeAll(async () => {
  for (const [key, id] of Object.entries(ids)) {
    const token = randomUUID().replaceAll("-", "") + "a".repeat(11);
    sessions.set(id, token);
    const role = key === "admin" ? "admin" : "personnel";
    await db.user.create({ data: { id, username: id, displayName: id, role, passwordHash: "",
      sessions: { create: { tokenHash: digest(token), expiresAt: new Date(Date.now() + 3_600_000) } },
      ...(role === "personnel" && { personnel: { create: { id, staffCode: id, mobile: "09123456789",
        nationalCode: "", unit: "", employment: "", position: key === "other" ? "other" : position, startDate: "2026-12-01" } } }),
    } });
  }
});

afterAll(async () => {
  const recipients = Object.values(ids);
  const rows = await db.message.findMany({ where: { userId: { in: recipients }, action: "thread" }, select: { id: true } });
  await db.panelAdminRecord.deleteMany({ where: { key: { in: rows.map(({ id }) => "thread:" + id) } } });
  await db.personnelProfile.deleteMany({ where: { userId: { in: recipients } } });
  await db.user.deleteMany({ where: { id: { in: recipients } } });
});

describe("panel conversations", () => {
  it("scopes replies, updates statuses, suppresses duplicate replies and closes a conversation", async () => {
    const compose = { action: "adminMessages", recipientId: ids.one, subject: "Thread lifecycle", body: "First message",
      canReply: true, nonce: randomUUID() };
    expect((await POST(request(ids.one, compose))).status).toBe(403);
    const response = await POST(request(ids.admin, compose));
    expect(response.status).toBe(200);
    const { id, status } = (await response.json()).data.threads.find((row: { subject: string }) => row.subject === compose.subject);
    expect(status).toBe("sent");
    expect((await GET(request(ids.two))).status).toBe(200);
    const reply = { action: "replyThread", id, body: "Recipient reply", nonce: randomUUID() };
    expect((await POST(request(ids.two, reply))).status).toBe(404);
    expect((await POST(request(ids.one, { action: "closeThread", id }))).status).toBe(403);
    for (let attempt = 0; attempt < 2; attempt++) expect((await POST(request(ids.one, reply))).status).toBe(200);
    const inbox = (await (await GET(request(ids.one))).json()).messages.find((row: { id: string }) => row.id === id);
    expect(inbox.thread).toMatchObject({ status: "answered" });
    expect(inbox.thread.events).toHaveLength(2);
    const responseToOwner = await POST(request(ids.admin, { ...reply, body: "Second admin message", nonce: randomUUID() }));
    expect(responseToOwner.status).toBe(200);
    const closed = await POST(request(ids.admin, { action: "closeThread", id }));
    expect(closed.status).toBe(200);
    expect((await closed.json()).data.threads.find((row: { id: string }) => row.id === id).status).toBe("closed");
    expect((await POST(request(ids.one, { ...reply, nonce: randomUUID() }))).status).toBe(409);
  });

  it("sends one notice per eligible position member with repeat-safe dispatch", async () => {
    const compose = { action: "adminMessages", position, subject: "Position notice", body: "Notice", canReply: false, nonce: randomUUID() };
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await POST(request(ids.admin, compose));
      expect(response.status).toBe(200);
      expect((await response.json()).result.code).toBe("2");
    }
    const rows = await db.message.findMany({ where: { subject: compose.subject, userId: { in: Object.values(ids) } },
      select: { userId: true } });
    expect(rows.map(({ userId }) => userId).sort()).toEqual([ids.one, ids.two].sort());
  });
});
