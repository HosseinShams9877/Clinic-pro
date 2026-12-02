import { panelDb as db } from "@/modules/panels/services/db";
import { allow, need } from "@/modules/panels/services/shared-workflow";
import type { PanelActor } from "@/modules/panels/services/session";
import { tehranDay } from "@/core/i18n/civil-date";
import { fileUrl } from "@/modules/panels/services/views";
import { hasPanelPermission } from "@/modules/admin/services/permissions";
import type { PublishLabAction } from "../types";

export { publishLabAction } from "../schemas/actions";

export async function readLabPublisher(actor: PanelActor) {
  const allowed = (actor.role === "admin" || actor.role === "reception") && await hasPanelPermission(actor, "publishLab");
  if (!allowed) return { allowed, patients: [], sent: [] };
  const [patients, labs] = await Promise.all([
    db.patientProfile.findMany({ where: { user: { enabled: true } }, orderBy: { user: { displayName: "asc" } },
      select: { id: true, fileCode: true, user: { select: { displayName: true } } } }),
    db.labResult.findMany({ where: { publishedById: { not: null }, status: "ready" },
      orderBy: [{ readyDate: "desc" }, { id: "desc" }],
      select: { id: true, testName: true, date: true, readyDate: true, filePath: true,
        patient: { select: { fileCode: true, user: { select: { displayName: true } } } } } }),
  ]);
  return { allowed, patients: patients.map((p) => ({ id: p.id, code: p.fileCode, name: p.user.displayName })),
    sent: labs.map((r) => ({ id: r.id, name: r.testName, date: r.date, ready: r.readyDate, code: r.patient.fileCode,
      patient: r.patient.user.displayName, url: r.filePath ? fileUrl(r.filePath) : null })) };
}

export async function publishLab(actor: PanelActor, action: PublishLabAction, file?: File) {
  allow(actor, "admin", "reception");
  need(await hasPanelPermission(actor, "publishLab"), "دسترسی ثبت جواب آزمایش برای این حساب فعال نیست.", 403);
  const readyDate = tehranDay();
  need(action.date <= readyDate, "بیمار، نام آزمایش و تاریخ معتبر را وارد کنید.");
  const pdf = need(file, "یک فایل PDF حداکثر ۱ مگابایتی انتخاب کنید.");
  need(pdf.size > 0 && pdf.size <= 1_048_576 && /\.pdf$/i.test(pdf.name), "یک فایل PDF حداکثر ۱ مگابایتی انتخاب کنید.");
  const content = Buffer.from(await pdf.arrayBuffer());
  need(content.subarray(0, 5).toString("ascii") === "%PDF-", "فایل انتخاب‌شده PDF معتبر نیست.");

  await db.$transaction(async (tx) => {
    const patient = need(await tx.patientProfile.findFirst({ where: { id: action.patientId, user: { enabled: true } },
      select: { userId: true } }), "بیمار در دسترس نیست.", 404);
    const sameTest = { patientId: action.patientId, testName: action.name, date: action.date };
    const identical = await tx.labResult.count({ where: { ...sameTest, status: "ready", file: { content } } });
    need(!identical, "این جواب قبلاً برای همین بیمار ثبت شده است.", 409);
    const pending = await tx.labResult.findFirst({ where: { ...sameTest, status: "preparing", filePath: null }, select: { id: true } });
    const stored = await tx.panelFile.create({ data: { name: pdf.name.slice(0, 160), contentType: "application/pdf", content } });
    const result = { ...sameTest, readyDate, status: "ready", filePath: stored.id, publishedById: actor.id };
    const lab = pending ? await tx.labResult.update({ where: { id: pending.id }, data: result })
      : await tx.labResult.create({ data: result });
    await tx.message.create({ data: { userId: patient.userId, subject: "جواب آزمایش شما آماده است", sender: "آزمایشگاه خیرخواه",
      body: "نتیجه «" + action.name + "» در بخش آزمایش‌های من قابل مشاهده است.", action: "lab", actionId: lab.id } });
  }, { isolationLevel: "Serializable" });
}
