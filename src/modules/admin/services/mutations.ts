import { randomUUID } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { panelDb as db } from "@/modules/panels/services/db";
import { allow, need } from "@/modules/panels/services/shared-workflow";
import type { PanelActor } from "@/modules/panels/services/session";
import { isPanelRole } from "@/modules/panels/roles";
import { loanDecide } from "@/modules/accounting/services/mutations";
import { campaignRecord, saveRecord, shiftGroup } from "./records";
import { hasPanelPermission, permissionFlags, permissionKey } from "./permissions";
import { changeCms, deleteCmsVersion } from "./cms";
import { adminActions } from "../schemas/actions";
import type { AdminAction, AdminActionFor } from "../types";
import type { Permission } from "../content/permissions";
import { composeThread } from "@/modules/panels/services/threads";

export { adminActions };

async function updateUser(actor: PanelActor, action: AdminActionFor<"adminUser">) {
  need(action.id !== actor.id, "برای تغییر رمز از حساب کاربری استفاده کنید.");
  const passwordHash = action.password ? await hash(action.password, 12) : undefined;
  await db.$transaction(async (tx) => {
    if (action.id) {
      const target = need(await tx.user.findUnique({ where: { id: action.id }, select: { role: true } }), "کاربر در دسترس نیست.", 404);
      need(target.role !== "admin" && target.role === action.role, "نقش حساب موجود قابل تغییر نیست.");
      await tx.user.update({ where: { id: action.id }, data: {
        displayName: action.name, username: action.username, enabled: action.enabled, passwordHash,
      } });
      if (!action.enabled || passwordHash) await tx.panelSession.deleteMany({ where: { userId: action.id } });
    } else {
      need(action.role !== "admin", "حساب مدیر از مسیر راه‌اندازی ایجاد می‌شود.", 403);
      const user = await tx.user.create({ data: { displayName: action.name, username: action.username,
        role: action.role, enabled: action.enabled, passwordHash: need(passwordHash, "رمز اولیه را وارد کنید.") } });
      if (action.role === "doctor") await tx.doctor.create({ data: { userId: user.id, specialty: "", sharePercentage: 0 } });
      if (action.role === "patient") await tx.patientProfile.create({ data: {
        userId: user.id, nationalCode: need(action.nationalCode, "کد ملی را وارد کنید."),
        mobile: need(action.mobile, "شماره همراه را وارد کنید."), fileCode: need(action.code, "کد پرونده را وارد کنید."),
      } });
      if (action.role === "personnel") await tx.personnelProfile.create({ data: {
        userId: user.id, staffCode: need(action.code, "کد پرسنلی را وارد کنید."), nationalCode: need(action.nationalCode, "کد ملی را وارد کنید."),
        mobile: need(action.mobile, "شماره همراه را وارد کنید."), position: need(action.position, "سمت را وارد کنید."),
        unit: need(action.unit, "واحد را وارد کنید."), employment: "", startDate: need(action.start, "تاریخ شروع را وارد کنید."),
      } });
    }
    await saveRecord(tx, "audit:" + randomUUID(), { actor: actor.id, operation: action.id ? "user-updated" : "user-created",
      target: action.id ?? action.username });
  }, { isolationLevel: "Serializable" });
}

async function updatePermission(action: AdminActionFor<"adminPermission">) {
  if (action.scope === "role") need(isPanelRole(action.target), "نقش معتبر نیست.");
  else need(await db.user.count({ where: { id: action.target } }), "کاربر در دسترس نیست.", 404);
  const key = permissionKey(action.scope, action.target);
  await db.$transaction(async (tx) => {
    const existing = await tx.panelAdminRecord.findUnique({ where: { key } });
    const flags = permissionFlags.safeParse(existing?.data).data ?? {};
    if (action.value === null) delete flags[action.permission];
    else flags[action.permission] = action.value;
    await saveRecord(tx, key, flags);
  }, { isolationLevel: "Serializable" });
}

async function updateAssignments(action: AdminActionFor<"adminAssignment">) {
  const ids = [...new Set(action.doctorIds)];
  await db.$transaction(async (tx) => {
    need(await tx.user.count({ where: { id: action.secretaryId, role: "secretary" } }), "منشی در دسترس نیست.", 404);
    need(await tx.doctor.count({ where: { id: { in: ids }, user: { enabled: true } } }) === ids.length, "پزشک در دسترس نیست.");
    await tx.secretaryDoctor.deleteMany({ where: { secretaryId: action.secretaryId, doctorId: { notIn: ids } } });
    for (const doctorId of ids) await tx.secretaryDoctor.upsert({
      where: { secretaryId_doctorId: { secretaryId: action.secretaryId, doctorId } },
      create: { secretaryId: action.secretaryId, doctorId }, update: {},
    });
  }, { isolationLevel: "Serializable" });
}

async function changePassword(actor: PanelActor, action: AdminActionFor<"panelPassword">) {
  const current = await db.user.findUniqueOrThrow({ where: { id: actor.id }, select: { passwordHash: true } });
  need(await compare(action.current, current.passwordHash), "رمز فعلی صحیح نیست.", 403);
  need(action.current !== action.next, "رمز جدید باید متفاوت باشد.");
  const passwordHash = await hash(action.next, 12);
  await db.$transaction(async (tx) => {
    const changed = await tx.user.updateMany({ where: { id: actor.id, passwordHash: current.passwordHash }, data: { passwordHash } });
    need(changed.count, "رمز عبور تغییر کرده است.", 409);
    await tx.panelSession.deleteMany({ where: { userId: actor.id } });
  });
}

async function respondRequest(action: AdminActionFor<"adminRequest">) {
  need(action.status !== "rejected" || action.response, "علت رد درخواست را بنویسید.");
  await db.$transaction(async (tx) => {
    const row = need(await tx.personnelRequest.findUnique({ where: { id: action.id },
      select: { personnel: { select: { userId: true } } } }), "درخواست در دسترس نیست.", 404);
    const changed = await tx.personnelRequest.updateMany({ where: { id: action.id, status: "pending" },
      data: { status: action.status, adminResponse: action.response } });
    need(changed.count, "وضعیت درخواست تغییر کرده است.", 409);
    await tx.message.create({ data: { userId: row.personnel.userId, sender: "مدیریت کلینیک",
      subject: "پاسخ درخواست پرسنلی", body: action.response || "درخواست شما تأیید شد.", action: "requests" } });
  });
}

async function publishShifts(action: AdminActionFor<"adminShifts">) {
  const ids = [...new Set(action.personnelIds)];
  const work = action.type !== "rest";
  need(!work || (action.start && action.end && action.start !== action.end), "ساعت ورود و خروج را بررسی کنید.");
  await db.$transaction(async (tx) => {
    const staff = await tx.personnelProfile.findMany({ where: { id: { in: ids }, user: { enabled: true } }, select: { id: true, userId: true } });
    need(staff.length === ids.length, "پرسنل در دسترس نیست.");
    const update = { type: action.type, startTime: work ? action.start : null, endTime: work ? action.end : null };
    for (const row of staff) {
      await tx.shift.upsert({ where: { personnelId_date: { personnelId: row.id, date: action.date } },
        create: { personnelId: row.id, date: action.date, ...update }, update });
      await tx.message.create({ data: { userId: row.userId, subject: "به‌روزرسانی برنامه شیفت",
        sender: "مدیریت کلینیک", body: "برنامه شیفت را در پنل پرسنل مشاهده کنید.", action: "shifts" } });
    }
  }, { isolationLevel: "Serializable" });
}

async function saveCampaign(action: AdminActionFor<"adminCampaign">) {
  const { id, title, summary, from, to, kind, points, discount, targetIds, publish } = action;
  need(from <= to, "تاریخ پایان باید برابر یا بعد از تاریخ شروع باشد.");
  const campaignId = id ?? randomUUID();
  await db.$transaction(async (tx) => {
    const key = "campaign:" + campaignId;
    const existing = await tx.panelAdminRecord.findUnique({ where: { key } });
    need(!campaignRecord.safeParse(existing?.data).data?.published, "کمپین ارسال شده است.", 409);
    const targets = [...new Set(targetIds)];
    const patients = await tx.patientProfile.findMany({ where: { ...(targets.length ? { id: { in: targets } } : {}),
      user: { enabled: true } }, select: { userId: true } });
    need(!targets.length || patients.length === targets.length, "بیمار در دسترس نیست.");
    await saveRecord(tx, key, { title, summary, from, to, kind, points, discount, targetIds: targets, published: publish,
      recipientCount: patients.length, ...(publish ? { publishedAt: new Date().toISOString() } : {}) });
    if (publish) await tx.message.createMany({ data: patients.map(({ userId }) => ({
      userId, subject: title, sender: "باشگاه مشتریان", body: summary, action: "reward",
    })) });
  }, { isolationLevel: "Serializable" });
}

export async function mutateAdmin(actor: PanelActor, action: AdminAction, file?: File) {
  if (action.action === "panelPassword") { await changePassword(actor, action); return; }
  allow(actor, "admin");
  const access = async (permission: Permission) => need(await hasPanelPermission(actor, permission), "دسترسی مجاز نیست.", 403);
  switch (action.action) {
    case "adminUser": await access("adminUsers"); await updateUser(actor, action); return;
    case "adminPermission": await access("adminRoles"); await updatePermission(action); return;
    case "adminAssignment": await access("adminUsers"); await updateAssignments(action); return;
    case "adminMessages": return composeThread(actor, action);
    case "adminRequest": await access("adminMessages"); await respondRequest(action); return;
    case "adminShifts": await access("adminShifts"); await publishShifts(action); return;
    case "adminShiftGroup": {
      await access("adminShifts");
      const members = [...new Set(action.members)];
      need(await db.personnelProfile.count({ where: { id: { in: members } } }) === members.length, "پرسنل در دسترس نیست.");
      const key = "shift-group:" + (action.id ?? randomUUID());
      await db.$transaction(async (tx) => {
        if (action.id) {
          const existing = await tx.panelAdminRecord.findUnique({ where: { key } });
          const group = shiftGroup.safeParse(existing?.data).data;
          need(group && !group.deletedAt, "گروه شیفت در دسترس نیست.", 404);
        }
        await saveRecord(tx, key, { name: action.name, members });
      }, { isolationLevel: "Serializable" });
      return;
    }
    case "adminShiftGroupDelete": {
      await access("adminShifts");
      const key = "shift-group:" + action.id;
      await db.$transaction(async (tx) => {
        const row = await tx.panelAdminRecord.findUnique({ where: { key } });
        const group = need(shiftGroup.safeParse(row?.data).data, "گروه شیفت در دسترس نیست.", 404);
        if (!group.deletedAt) await saveRecord(tx, key, { ...group, deletedAt: new Date().toISOString() });
      }, { isolationLevel: "Serializable" });
      return;
    }
    case "adminClubAudience": {
      await access("adminClub");
      await access("adminCampaign");
      const patientIds = [...new Set(action.patientIds)];
      need(await db.patientProfile.count({ where: { id: { in: patientIds }, user: { enabled: true } } }) === patientIds.length,
        "بیمار در دسترس نیست.");
      await saveRecord(db, "audience:" + (action.id ?? randomUUID()), { name: action.name, patientIds });
      return;
    }
    case "adminClubRules": {
      await access("adminClub");
      const { survey, visit, discount } = action;
      await saveRecord(db, "club:rules", { survey, visit, discount });
      return;
    }
    case "adminCampaign":
      await access("adminClub");
      await access(action.publish ? "adminCampaignPublish" : "adminCampaign");
      await saveCampaign(action); return;
    case "adminLoan": await access("adminLoans"); return loanDecide(actor, { ...action, action: "loanDecide" });
    case "adminCms": await changeCms(actor, action, file); return;
    case "adminCmsDelete": await deleteCmsVersion(actor, action); return;
  }
}
