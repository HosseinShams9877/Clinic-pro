import { createHash, randomBytes } from "node:crypto";
import { compare } from "bcryptjs";
import { z } from "zod";
import { isPanelRole, type PanelRole } from "../roles";
import { panelDb } from "./db";

const cookieName = "__Host-clinic_panel";
const sessionSeconds = 8 * 60 * 60;
const dummyHash = "$2b$12$PTQrsC9BfxnDu.jAk9aScOjqFkXWThcrjENlF62kgPpf2RFh.4ZAy";
export const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const cookieAttributes = "Path=/; HttpOnly; Secure; SameSite=Strict";
export const expiredCookie = `${cookieName}=; ${cookieAttributes}; Max-Age=0`;
export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export type PanelActor = {
  id: string;
  displayName: string;
  role: PanelRole;
  doctorId?: string;
  patientId?: string;
  personnelId?: string;
};

function cookieToken(request: Request) {
  const cookie = request.headers.get("cookie")?.split(/;\s*/).find((part) => part.startsWith(cookieName + "="));
  const token = cookie?.slice(cookieName.length + 1);
  return token && /^[\w-]{43}$/.test(token) ? digest(token) : undefined;
}

export async function sessionActor(request: Request): Promise<PanelActor | null> {
  const tokenHash = cookieToken(request);
  if (!tokenHash) return null;
  const session = await panelDb.panelSession.findUnique({
    where: { tokenHash },
    select: { expiresAt: true, user: { select: {
      id: true, displayName: true, role: true, enabled: true,
      doctor: { select: { id: true } }, patient: { select: { id: true } }, personnel: { select: { id: true } },
    } } },
  });
  const user = session?.user;
  if (!session || !user?.enabled || session.expiresAt <= new Date() || !isPanelRole(user.role)) return null;
  const doctorId = user.doctor?.id;
  const patientId = user.patient?.id;
  const personnelId = user.personnel?.id;
  if ((user.role === "doctor" && !doctorId) || (user.role === "patient" && !patientId) ||
      (user.role === "personnel" && !personnelId)) return null;
  return { id: user.id, displayName: user.displayName, role: user.role, doctorId, patientId, personnelId };
}

const credentials = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{1,64}$/),
  password: z.string().min(1).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

export async function signIn(request: Request, form: FormData) {
  const input = credentials.safeParse(Object.fromEntries(form));
  if (!input.success) return null;
  const { username, password } = input.data;
  const now = new Date();
  // Fixed buckets keep concurrent attempts atomic and restrict password guessing.
  const windowMs = 15 * 60_000;
  const bucket = Math.floor(now.getTime() / windowMs);
  const key = digest(`${username}:${bucket}`);
  const rate = await panelDb.panelLoginAttempt.upsert({
    where: { key },
    create: { key, count: 1, expiresAt: new Date((bucket + 1) * windowMs) },
    update: { count: { increment: 1 } },
  });
  if (rate.count > 8) return null;
  const user = await panelDb.user.findUnique({ where: { username } });
  const valid = await compare(password, user?.passwordHash ?? dummyHash);
  if (!valid || !user?.enabled || !isPanelRole(user.role)) return null;
  const value = randomBytes(32).toString("base64url");
  const previous = cookieToken(request);
  await panelDb.$transaction([
    panelDb.panelLoginAttempt.deleteMany({ where: { OR: [{ key }, { expiresAt: { lte: now } }] } }),
    panelDb.panelSession.deleteMany({ where: { OR: [{ tokenHash: previous ?? "" }, { expiresAt: { lte: now } }] } }),
    panelDb.panelSession.create({
      data: { userId: user.id, tokenHash: digest(value), expiresAt: new Date(now.getTime() + 1000 * sessionSeconds) },
    }),
  ]);
  return { role: user.role, cookie: `${cookieName}=${value}; ${cookieAttributes}; Max-Age=${sessionSeconds}` };
}

export async function signOut(request: Request) {
  const tokenHash = cookieToken(request);
  if (tokenHash) await panelDb.panelSession.deleteMany({ where: { tokenHash } });
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || request.headers.get("sec-fetch-site") === "cross-site") return false;
  try {
    const parsed = new URL(origin);
    const expectedOrigin = process.env.PANELS_ORIGIN;
    if (expectedOrigin) return parsed.origin === new URL(expectedOrigin).origin;
    return (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch { return false; }
}
