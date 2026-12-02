import { readFile } from "node:fs/promises";
import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const password = process.env.PANELS_SEED_PASSWORD;
const adminPassword = process.env.PANELS_ADMIN_PASSWORD;
if (!process.env.DATABASE_URL || !password ||
    Buffer.byteLength(password) < 12 || Buffer.byteLength(password) > 72) {
  throw new Error("Supply a SQLite DATABASE_URL and a PANELS_SEED_PASSWORD of 12–72 bytes.");
}
if (!adminPassword || Buffer.byteLength(adminPassword) < 16 || Buffer.byteLength(adminPassword) > 72 ||
    adminPassword === password) {
  throw new Error("Supply a distinct PANELS_ADMIN_PASSWORD of 16–72 bytes.");
}
const db = new PrismaClient();
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tehran" }).format(new Date());
const shiftDay = (base, delta) => new Date(Date.parse(base + "T12:00:00Z") + delta * 86_400_000).toISOString().slice(0, 10);
const stamp = (d) => new Date(d + "T08:00:00Z");
const asset = async (name, contentType = "application/pdf") => ({
  name, contentType, content: await readFile(new URL("../src/modules/panels/content/" + name, import.meta.url)),
});
const passwordHash = await hash(password, 12);

async function once(table, id, values) {
  return table.upsert({ where: { id }, create: { id, ...values }, update: {} });
}
async function user(username, role, displayName) {
  return db.user.upsert({
    where: { username }, create: { id: "demo-" + username, username, role, displayName, passwordHash }, update: {},
  });
}

try {
  const existingAdmin = await db.user.findUnique({ where: { username: "admin" }, select: { role: true } });
  if (existingAdmin && existingAdmin.role !== "admin") throw new Error("The admin username is already assigned to another role.");
  if (!existingAdmin) await db.user.create({ data: {
    username: "admin", role: "admin", displayName: "مدیر کلینیک", passwordHash: await hash(adminPassword, 12),
  } });
  const doctor = await user("doctor", "doctor", "دکتر تبرایی");
  const secretary = await user("secretary", "secretary", "منشی مطب");
  await user("reception", "reception", "پذیرش");
  await user("accounting", "accounting", "حسابداری");
  const patient = await user("patient", "patient", "مریم احمدی");
  const personnel = await user("personnel", "personnel", "سارا محمدی");
  const surgeries = [
    ["آرش بهرامی", "آب‌مروارید", -1], ["مریم احمدی", "آب‌مروارید", -2], ["مهسا باقری", "جراحی پلک", -3],
    ["علی رضایی", "لاپاراسکوپی کیسه صفرا", -4], ["رضا کاظمی", "آرتروسکوپی زانو", -5],
    ["زهرا موسوی", "برداشت کیست تخمدان", -6], ["ندا احمدی", "جراحی پلک", -8],
  ];
  const doctorProfile = await once(db.doctor, "demo-doctor-profile", { userId: doctor.id, specialty: "", sharePercentage: 0 });
  await db.secretaryDoctor.upsert({
    where: { secretaryId_doctorId: { secretaryId: secretary.id, doctorId: doctorProfile.id } },
    create: { secretaryId: secretary.id, doctorId: doctorProfile.id }, update: {},
  });
  for (const type of new Set(surgeries.map(([, type]) => type))) {
    await db.doctorSurgeryType.upsert({
      where: { doctorId_name: { doctorId: doctorProfile.id, name: type } },
      create: { doctorId: doctorProfile.id, name: type }, update: {},
    });
  }
  const voice = await once(db.voiceMessage, "1031", {
    doctor: { connect: { id: doctorProfile.id } },
    createdAt: stamp(shiftDay(day, -1)), description: "ویس آزمایشی",
    file: { create: await asset("voice-sample.mp3", "audio/mpeg") },
  });
  const archived = await once(db.voiceMessage, "1032", {
    doctor: { connect: { id: doctorProfile.id } },
    secretary: { connect: { id: secretary.id } },
    status: "archived", createdAt: stamp(shiftDay(day, -3)), archivedAt: stamp(shiftDay(day, -2)),
    description: "نوبت جراحی برای بررسی به پذیرش ارجاع شد.", file: { create: await asset("voice-sample.mp3", "audio/mpeg") },
  });
  const saturday = shiftDay(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 1) % 7));
  const schedule = [
    ["آوا یوسفی", "آب‌مروارید", 0, "08:30", voice.id], ["سامان بهشتی", "ترمیم فتق", 1, null, voice.id],
    ["نیلوفر فرهمند", "جراحی پلک", 2, "10:00", archived.id], ["پارسا سهرابی", "گوش، حلق و بینی", 3, null, null],
    ["رها امینی", "ارتوپدی", 4, "11:15", archived.id], ["کاوه نادری", "اورولوژی", 5, null, voice.id],
    ["سارا شایان", "جراحی زنان", 6, "09:00", null], ["نوید رستگار", "آب‌مروارید", 8, null, voice.id],
  ];
  for (const [i, [name, type, offset, time, voiceId]] of schedule.entries()) {
    const date = shiftDay(saturday, offset);
    await once(db.surgery, "DEMO-AP-" + (i + 1), {
      patientName: name, patientPhone: "", surgeryType: type, proposedDate: date, confirmedDate: time ? date : null,
      confirmedTime: time, status: time ? "confirmed" : "waiting", doctorId: doctorProfile.id,
      createdBy: voiceId ? secretary.id : doctor.id, voiceId,
    });
  }
  for (const [i, [name, type, offset]] of surgeries.entries()) {
    const date = shiftDay(day, offset);
    await once(db.surgery, "SUR-" + (101 + i), {
      patientName: name, patientPhone: "", surgeryType: type, proposedDate: date, confirmedDate: date,
      completedDate: date, status: "completed", doctorId: doctorProfile.id, createdBy: doctor.id,
    });
  }
  for (const [i, [ids, total, paid, date]] of [
    [["SUR-104", "SUR-105"], 28_000_000n, 10_000_000n, shiftDay(day, -4)],
    [["SUR-106"], 24_000_000n, 0n, shiftDay(day, -6)],
    [["SUR-107"], 35_000_000n, 35_000_000n, shiftDay(day, -8)],
  ].entries()) {
    const id = "demo-share-" + i;
    const existing = await db.surgeryShareItem.count({ where: { surgeryId: { in: ids } } });
    if (!existing) await once(db.surgeryShare, id, {
      surgeryId: ids[0], doctor: { connect: { id: doctorProfile.id } }, amount: total, paidAmount: paid,
      status: total === paid ? "settled" : "balance", createdAt: stamp(date), paidAt: paid ? stamp(date) : null,
      items: { create: ids.map((surgeryId) => ({ surgeryId })) },
      payments: paid ? { create: { method: "حواله", amount: paid, date, referenceNumber: "784321" } } : undefined,
    });
  }

  const patientProfile = await once(db.patientProfile, "demo-patient-profile", {
    userId: patient.id, nationalCode: "0000001239", fileCode: "KH-DEMO001", mobile: "09123456789", points: 320,
    transactions: { create: { eventKey: "welcome", amount: 320, reason: "امتیاز آغاز عضویت" } },
  });
  const labRows = [
    ["blood", "آزمایش خون", "2026-11-25", "2026-11-26"], ["urine", "آزمایش ادرار", "2026-11-26"],
    ["glucose", "قند خون (نمونه)", "2026-11-24", "2026-11-25"], ["thyroid", "آزمایش تیروئید (نمونه)", "2026-11-26"],
    ["vitamin", "ویتامین D (نمونه)", "2026-11-27"],
  ];
  for (const [id, testName, tested, readyDate] of labRows) {
    await once(db.labResult, id, {
      patient: { connect: { id: patientProfile.id } }, testName, date: tested, readyDate, status: readyDate ? "ready" : "preparing",
      file: readyDate ? { create: await asset("sample-lab-result.pdf") } : undefined,
    });
  }
  for (const [username, displayName, nationalCode, status, total, approved] of [
    ["patient-review", "مریم احمدی", "0000001234", "review", 52_000_000n],
    ["patient-approved", "رضا صادقی", "0000001236", "approved", 44_000_000n, 40_000_000n],
    ["patient-rejected", "سارا محمدی", "0000001237", "rejected", 38_000_000n],
    ["patient-deposited", "احسان کاظمی", "0000001238", "deposited", 60_000_000n, 60_000_000n],
  ]) {
    const patientUser = await user(username, "patient", displayName);
    const profile = await once(db.patientProfile, "demo-profile-" + username, {
      userId: patientUser.id, nationalCode, fileCode: "KH-DEMO-" + nationalCode.slice(-4), mobile: "09123456789",
      points: 100, transactions: { create: { eventKey: "welcome", amount: 100, reason: "امتیاز آغاز عضویت" } },
    });
    await once(db.loanRequest, "demo-loan-" + status, {
      nationalCode: "", amount: total, status, creditId: "", requestId: "LN-" + nationalCode.slice(-4),
      panelCase: { create: { patientId: profile.id, approvedAmount: approved,
        depositedAt: status === "deposited" ? "2026-11-14" : undefined,
        depositReference: status === "deposited" ? "TR-784531" : undefined,
      } },
    });
  }
  for (const [id, userId, subject, sender, body, date, action, actionId] of [
    ["demo-followup", patient.id, "یادآوری پیگیری پس از جراحی", "پذیرش خیرخواه",
      "برای هماهنگی پیگیری پس از جراحی، با پذیرش مرکز تماس بگیرید.", "2026-11-27"],
    ["demo-lab-message", patient.id, "جواب آزمایش شما آماده است", "آزمایشگاه خیرخواه",
      "نتیجه آزمایش خون شما آماده است و از بخش آزمایش‌های من قابل مشاهده است.", "2026-11-26", "lab", "blood"],
    ["demo-shift-message", personnel.id, "به‌روزرسانی برنامه شیفت", "مسئول شیفت",
      "برنامه شیفت هفته آینده به‌روزرسانی شد. روزها و ساعت‌های جدید را در بخش برنامه شیفت ببینید.", "2026-11-26", "shifts"],
    ["demo-payroll-message", personnel.id, "فیش حقوقی آبان منتشر شد", "واحد مالی",
      "فیش حقوقی آبان در سامانه پرسنلی منتشر شده است.", "2026-11-25", "payroll"],
  ]) await once(db.message, id, { userId, subject, sender, body, createdAt: stamp(date), action, actionId });

  const personnelProfile = await once(db.personnelProfile, "demo-personnel-profile", {
    userId: personnel.id, staffCode: "1024", nationalCode: "0000001237", mobile: "09123456789",
    position: "پرستار", unit: "اتاق عمل", employment: "تمام‌وقت", startDate: "2024-07-22",
  });
  const shifts = [
    ["morning", "07:00", "15:00"], ["morning", "07:00", "15:00"], ["evening", "15:00", "23:00"],
    ["night", "23:00", "07:00"], ["rest"], ["morning", "07:00", "15:00"], ["rest"],
  ];
  for (let i = -7; i < 21; i++) {
    const date = shiftDay(saturday, i);
    const [type, startTime, endTime] = shifts[(i + 7) % 7];
    await once(db.shift, "demo-shift-" + date, { personnelId: personnelProfile.id, date, type, startTime, endTime });
  }
  for (const [year, month, paymentDate, income, deductions] of [
    [1405, 8, "2026-11-26", [18_000_000n, 4_000_000n, 2_000_000n], [2_000_000, 1_000_000, 1_000_000]],
    [1405, 7, "2026-10-27", [18_000_000n, 3_000_000n, 2_000_000n], [2_000_000, 1_000_000, 1_000_000]],
    [1404, 12, "2026-03-18", [16_000_000n, 3_000_000n, 2_000_000n], [1_800_000, 800_000, 1_000_000]],
  ]) {
    const total = BigInt(deductions.reduce((sum, value) => sum + value, 0));
    await once(db.payslip, `demo-pay-${year}-${month}`, {
      personnelId: personnelProfile.id, year, month, paymentDate, baseSalary: income[0], overtime: income[1],
      shiftBonus: income[2], deductions: total, netPay: income.reduce((a, b) => a + b, 0n) - total,
    });
  }
  for (const [id, type, status, dataJson, adminResponse] of [
    ["1058", "مرخصی", "pending", { from: "2026-11-28", to: "2026-11-30" }],
    ["1049", "مساعده", "confirmed", { amount: 5_000_000 }, "مبلغ درخواستی تأیید شد."],
    ["1032", "جابه‌جایی شیفت", "rejected", { from: "2026-11-27", to: "2026-11-27" }, "برای شیفت جایگزین نیروی کافی در دسترس نبود."],
  ]) await once(db.personnelRequest, "demo-request-" + id, {
    trackingCode: id, personnelId: personnelProfile.id, type, status, dataJson, adminResponse, createdAt: stamp("2026-11-26"),
  });
  for (const [id, title, date, filename] of [
    ["contract", "قرارداد همکاری", "2024-07-22", "sample-staff-contract.pdf"],
    ["education", "مدرک تحصیلی", "2021-09-06", "sample-staff-education.pdf"],
  ]) await once(db.personnelDocument, "demo-document-" + id, {
    personnel: { connect: { id: personnelProfile.id } }, title, date, file: { create: await asset(filename) },
  });
  for (const [number, title, date, unit, kind, body, filename] of [
    ["1042", "نحوه ثبت درخواست مرخصی", "2026-11-26", "منابع انسانی", "circular",
      "برای ثبت مرخصی، از بخش درخواست‌های من نوع «مرخصی» را انتخاب کنید.", "staff-leave-form.pdf"],
    ["1038", "به‌روزرسانی برنامه شیفت", "2026-11-24", "امور پرسنل", "circular",
      "برنامه هفتگی شیفت‌ها به‌روزرسانی شده است. جزئیات روز و ساعت را در بخش برنامه شیفت بررسی کنید.", "staff-shift-notice.pdf"],
    ["file-leave", "فرم درخواست مرخصی", "2026-11-26", "منابع انسانی", "file", "", "staff-leave-form.pdf"],
    ["file-guide", "راهنمای ثبت درخواست", "2026-11-24", "امور پرسنل", "file", "", "staff-request-guide.pdf"],
  ]) await once(db.personnelCircular, "demo-circular-" + number, { number, title, date, unit, kind, body, file: { create: await asset(filename) } });
  console.log("Seeded six role accounts and four loan-state patient accounts in PostgreSQL.");
} finally {
  await db.$disconnect();
}
