import { createHash, randomUUID } from "node:crypto";
import { panelDb as db } from "./db";
import { allow, need } from "./shared-workflow";
import type { PanelActor } from "./session";
import { threadState } from "../schemas/threads";
import type { CloseThreadAction, ComposeThreadAction, ReplyThreadAction, ThreadState } from "../types/threads";
import { hasPanelPermission } from "@/modules/admin/services/permissions";

const keyFor = (id: string) => "thread:" + id;
const sender = "مدیریت کلینیک";

export async function getThreadStates(ids: string[]) {
  if (!ids.length) return new Map<string, ThreadState>();
  const rows = await db.panelAdminRecord.findMany({ where: { key: { in: ids.map(keyFor) } }, select: { key: true, data: true } });
  return new Map(rows.flatMap((row) => {
    const parsed = threadState.safeParse(row.data);
    return parsed.success ? [[row.key.slice("thread:".length), parsed.data] as const] : [];
  }));
}

export async function getAdminThreads() {
  const rows = await db.message.findMany({
    where: { sender, OR: [{ action: "thread" }, { action: null }] },
    orderBy: { createdAt: "desc" }, take: 500,
    select: { id: true, subject: true, body: true, createdAt: true, action: true,
      user: { select: { displayName: true, role: true } } },
  });
  const states = await getThreadStates(rows.filter((row) => row.action === "thread").map((row) => row.id));
  return rows.map(({ id, subject, body, user, createdAt }) => {
    const date = createdAt.toISOString();
    const notice: ThreadState = { canReply: false, status: "closed", activity: date, events: [{ side: "admin", text: body, date }] };
    return { id, subject, name: user.displayName, role: user.role, date, ...(states.get(id) ?? notice) };
  });
}

export async function composeThread(actor: PanelActor, message: ComposeThreadAction) {
  allow(actor, "admin");
  need(await hasPanelPermission(actor, "adminMessages"), "دسترسی مجاز نیست.", 403);
  need(Boolean(message.recipientId) !== Boolean(message.position), "گیرنده را مشخص کنید.");
  const batch = message.nonce ?? randomUUID();
  const date = new Date();
  const state: ThreadState = { canReply: message.canReply, status: message.canReply ? "sent" : "closed",
    activity: date.toISOString(), events: [{ side: "admin", text: message.body, date: date.toISOString() }] };
  const count = await db.$transaction(async (tx) => {
    const recipients = await tx.user.findMany({ where: { enabled: true, ...(message.recipientId
      ? { id: message.recipientId, role: { in: ["patient", "personnel"] } }
      : { role: "personnel", personnel: { position: message.position } }),
    }, select: { id: true } });
    need(recipients.length, "گیرنده در دسترس نیست.", 404);
    for (const user of recipients) {
      const id = "thread-" + createHash("sha256").update([actor.id, batch, user.id].join(":")).digest("hex").slice(0, 32);
      if (await tx.message.count({ where: { id } })) continue;
      await tx.message.create({ data: { id, userId: user.id, sender, subject: message.subject, body: message.body,
        action: "thread", createdAt: date } });
      await tx.panelAdminRecord.create({ data: { key: keyFor(id), data: state } });
    }
    return recipients.length;
  }, { isolationLevel: "Serializable" });
  return { code: String(count) };
}

export async function updateThread(actor: PanelActor, action: ReplyThreadAction | CloseThreadAction) {
  const admin = actor.role === "admin";
  if (admin) need(await hasPanelPermission(actor, "adminMessages"), "دسترسی مجاز نیست.", 403);
  else allow(actor, "patient", "personnel");
  if (action.action === "closeThread") allow(actor, "admin");
  await db.$transaction(async (tx) => {
    const message = await tx.message.findFirst({ where: { id: action.id, action: "thread", ...(admin ? {} : { userId: actor.id }) },
      select: { id: true } });
    need(message, "گفت‌وگو در دسترس نیست.", 404);
    const key = keyFor(action.id);
    const saved = need(await tx.panelAdminRecord.findUnique({ where: { key } }), "گفت‌وگو در دسترس نیست.", 404);
    const state = need(threadState.safeParse(saved.data).data, "گفت‌وگو در دسترس نیست.", 404);
    if (action.action === "closeThread" && state.status === "closed") return;
    if (action.action === "replyThread" && state.events.some((event) => event.nonce === action.nonce)) return;
    need(state.canReply && state.status !== "closed", "این گفت‌وگو برای پاسخ در دسترس نیست.", 409);
    const date = new Date().toISOString();
    const next: ThreadState = action.action === "closeThread"
      ? { ...state, status: "closed", activity: date }
      : { ...state, status: admin ? "sent" : "answered", activity: date,
        events: [...state.events, { side: admin ? "admin" : "recipient", text: action.body, date, nonce: action.nonce }] };
    const updated = await tx.panelAdminRecord.updateMany({ where: { key, version: saved.version },
      data: { data: next, version: { increment: 1 } } });
    need(updated.count, "گفت‌وگو تغییر کرده است. دوباره تلاش کنید.", 409);
    if (admin && action.action === "replyThread") await tx.message.update({ where: { id: action.id }, data: { readAt: null } });
  }, { isolationLevel: "Serializable" });
}
