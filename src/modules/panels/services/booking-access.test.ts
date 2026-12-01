// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET, POST } from "@/app/api/panels/route";
import { GET as download } from "@/app/api/panels/files/[id]/route";
import { panelDb as db } from "./db";
import { digest } from "./session";

const prefix = "booking-" + randomUUID();
const doctor = prefix + "-doctor";
const otherDoctor = prefix + "-other";
const secretary = prefix + "-secretary";
const reception = prefix + "-reception";
const roles = { [doctor]: "doctor", [otherDoctor]: "doctor", [secretary]: "secretary", [reception]: "reception" };
const tokens = new Map<string, string>();
const origin = "https://clinic.test";
const body = { action: "book", name: "بیمار آزمایشی", phone: "09123456789", date: "2026-12-01" };
const type = "آب‌مروارید";
const otherType = "ترمیم فتق";
const files: string[] = [];

function request(user: string, path = "/api/panels", payload?: object) {
  return new Request(origin + path, {
    method: payload ? "POST" : "GET",
    headers: { origin, cookie: "__Host-clinic_panel=" + tokens.get(user), "Content-Type": "application/json" },
    body: payload ? JSON.stringify(payload) : undefined,
  });
}

async function createVoice(doctorId: string) {
  const voice = await db.voiceMessage.create({ data: {
    doctor: { connect: { id: doctorId } },
    file: { create: { name: "test.mp3", contentType: "audio/mpeg", content: Buffer.from("ID3") } },
  } });
  files.push(voice.filePath);
  return voice;
}

const voiceDownload = (user: string, id: string) => download(request(user, "/api/panels/files/" + id),
  { params: Promise.resolve({ id }) });

beforeAll(async () => {
  for (const [id, role] of Object.entries(roles)) {
    const token = randomUUID().replaceAll("-", "") + "a".repeat(11);
    tokens.set(id, token);
    await db.user.create({ data: { id, username: id, displayName: id, role, passwordHash: "",
      sessions: { create: { tokenHash: digest(token), expiresAt: new Date(Date.now() + 60_000) } },
    } });
  }
  for (const [id, name] of [[doctor, type], [otherDoctor, otherType]] as const) {
    await db.doctor.create({ data: { id, userId: id, specialty: "", sharePercentage: 0, surgeryTypes: { create: { name } } } });
  }
  await db.secretaryDoctor.create({ data: { doctorId: doctor, secretaryId: secretary } });
});

afterAll(async () => {
  await db.surgery.deleteMany({ where: { doctorId: { in: [doctor, otherDoctor] } } });
  await db.voiceMessage.deleteMany({ where: { doctorId: { in: [doctor, otherDoctor] } } });
  await db.panelFile.deleteMany({ where: { id: { in: files } } });
  await db.doctor.deleteMany({ where: { id: { in: [doctor, otherDoctor] } } });
  await db.user.deleteMany({ where: { id: { in: Object.keys(roles) } } });
});

describe("Panel booking and voice access", () => {
  it("scopes secretary doctor, voice, booking and audio access to assignments", async () => {
    const voice = await createVoice(otherDoctor);
    const snapshot = await (await GET(request(secretary))).json();
    expect(snapshot.doctors).toEqual([{ id: doctor, name: doctor, types: [type] }]);
    expect(snapshot.voices.some((row: { id: string }) => row.id === voice.id)).toBe(false);
    expect((await voiceDownload(secretary, voice.filePath)).status).toBe(404);
    expect((await POST(request(secretary, "/api/panels", { ...body, doctorId: otherDoctor, type: otherType }))).status).toBe(404);
    expect((await POST(request(secretary, "/api/panels", { ...body, voiceId: voice.id, type }))).status).toBe(404);
    expect((await POST(request(secretary, "/api/panels", { ...body, doctorId: doctor, type }))).status).toBe(200);
  });

  it("enforces the selected doctor's catalog on reception bookings", async () => {
    const route = "/api/panels";
    expect((await POST(request(reception, route, { ...body, type }))).status).toBe(400);
    expect((await POST(request(reception, route, { ...body, doctorId: otherDoctor, type }))).status).toBe(400);
    const saved = await POST(request(reception, route, { ...body, doctorId: otherDoctor, type: otherType }));
    expect(saved.status).toBe(200);
    const appointment = (await saved.json()).data.surgeries.find((row: { doctorId: string }) => row.doctorId === otherDoctor);
    expect(appointment).toMatchObject({ status: "confirmed", code: expect.stringMatching(/^ج-[۰-۹]{10}$/) });
  });

  it("archives only linked voices and soft-deletes only eligible owned voices", async () => {
    const voice = await createVoice(doctor);
    const write = (user: string, payload: object) => POST(request(user, "/api/panels", payload));
    const archive = { action: "archiveVoice", id: voice.id, archive: true };
    const removal = { action: "deleteVoice", id: voice.id };
    expect((await write(secretary, archive)).status).toBe(409);
    expect((await write(otherDoctor, removal)).status).toBe(404);
    expect((await write(secretary, removal)).status).toBe(403);
    expect((await write(secretary, { ...body, voiceId: voice.id, type })).status).toBe(200);
    expect((await write(doctor, removal)).status).toBe(409);
    expect((await write(secretary, archive)).status).toBe(200);
    const archived = (await (await GET(request(doctor))).json()).voices.find((row: { id: string }) => row.id === voice.id);
    expect(archived).toMatchObject({ code: expect.stringMatching(/^و-[۰-۹]{10}$/), canDelete: true, resolved: expect.any(String) });
    expect((await voiceDownload(secretary, voice.filePath)).status).toBe(200);
    expect((await write(doctor, removal)).status).toBe(200);
    expect((await voiceDownload(doctor, voice.filePath)).status).toBe(404);
    expect((await voiceDownload(secretary, voice.filePath)).status).toBe(404);
    expect(await db.surgery.count({ where: { voiceId: voice.id } })).toBe(1);
    const unlinked = await createVoice(doctor);
    expect((await write(doctor, { action: "deleteVoice", id: unlinked.id })).status).toBe(200);
  });
});
