// @vitest-environment node
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/panels/bank-credit/route";
import { panelDb as db } from "@/modules/panels/services/db";
import { digest } from "@/modules/panels/services/session";
import { patientServiceCreditSchema, serviceCreditStatus as status } from "../schemas/serviceCredit";
import { JetPayError } from "./jetpay";
import { getClinicServiceCreditPayments } from "./serviceCreditViews";

const bank = vi.hoisted(() => ({
  token: vi.fn(), accountBalance: vi.fn(), sendOtp: vi.fn(), purchase: vi.fn(),
  inquiry: vi.fn(), confirm: vi.fn(), transactionList: vi.fn(),
}));
vi.mock("./jetpay", async (importOriginal) => ({
  ...await importOriginal<typeof import("./jetpay")>(), getJetPayClient: () => bank,
}));

const origin = "https://clinic.test";
const uid = "service-credit-" + randomBytes(6).toString("hex");
const patient = uid + "-patient";
const other = uid + "-other";
const receptionist = uid + "-reception";
const ownReferral = uid + "-own-referral";
const otherReferral = uid + "-other-referral";
const nationalId = String(randomBytes(4).readUInt32BE()).padStart(10, "0");
const amount = 125_000;
const serviceName = "خدمت آزمایشی";
const creditId = "156-2379-2222";
const referenceNumber = "credit-ref-" + uid;
const bankRequestId = "CR-" + uid;
const cookies = new Map<string, string>();

function request(id?: string, body?: unknown, requestOrigin = origin) {
  return new Request(origin + "/api/panels/bank-credit", {
    method: body ? "POST" : "GET",
    headers: { origin: requestOrigin, cookie: id ? cookies.get(id)! : "", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const post = (data: unknown, user = patient) => POST(request(user, data));

async function snapshot(response: Response) {
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  return patientServiceCreditSchema.parse(await response.json());
}

async function startPayment() {
  const { active } = await snapshot(await post({ action: "balance" }));
  expect(active?.offers).toEqual([{ id: creditId, name: "اعتبار آزمایشی", balance: 1_000_000 }]);
  return active!.id;
}

const sendOtp = (id: string, referralId = ownReferral) => post({ action: "sendOtp", id, referralId, amount, creditId, serviceName });
const buy = (id: string, otp = "۱۲۳۴۵") => post({ action: "purchase", id, otp });
const checkStatus = (id: string) => post({ action: "checkStatus", id });

beforeAll(async () => {
  for (const [id, role] of [[patient, "patient"], [other, "patient"], [receptionist, "reception"]] as const) {
    await db.user.create({ data: { id, username: id, displayName: id, role, passwordHash: "fixture" } });
    const token = randomBytes(32).toString("base64url");
    await db.panelSession.create({ data: { tokenHash: digest(token), userId: id, expiresAt: new Date(Date.now() + 600_000) } });
    cookies.set(id, "__Host-clinic_panel=" + token);
  }
  for (const [patientId, code, referral] of [
    [patient, nationalId, ownReferral], [other, "9" + nationalId.slice(1), otherReferral],
  ] as const) {
    await db.patientProfile.create({
      data: { id: patientId, userId: patientId, nationalCode: code, fileCode: patientId, mobile: "09121234567" },
    });
    await db.panelFile.create({ data: { id: referral, name: "fixture.png", contentType: "image/png", content: Buffer.from([0]) } });
    await db.patientRequest.create({ data: { id: referral, patientId, trackingCode: referral, imagePath: referral } });
  }
});

beforeEach(async () => {
  await db.serviceCreditPayment.deleteMany({ where: { patientId: patient } });
  vi.resetAllMocks();
  bank.accountBalance.mockResolvedValue({
    requestId: bankRequestId,
    credits: [{ credit_balance: 1_000_000, credit_info: { credit_id: creditId, credit_name: "اعتبار آزمایشی" } }],
  });
  bank.purchase.mockResolvedValue({ referenceNumber, transactionId: 10, status: "PENDING", creditInfo: { creditId, usedAmount: amount } });
  bank.inquiry.mockResolvedValue([[{ step: "PURCHASE", status: "COMPLETED", amount: "125000.00" }]]);
  bank.confirm.mockResolvedValue({ referenceNumber, transactionId: 11, status: "CONFIRMED", creditInfo: { confirmedAmount: "125000.00" } });
});

afterAll(async () => {
  await db.serviceCreditPayment.deleteMany({ where: { patientId: patient } });
  await db.patientRequest.deleteMany({ where: { id: { in: [ownReferral, otherReferral] } } });
  await db.panelFile.deleteMany({ where: { id: { in: [ownReferral, otherReferral] } } });
  await db.patientProfile.deleteMany({ where: { id: { in: [patient, other] } } });
  await db.user.deleteMany({ where: { id: { in: [patient, other, receptionist] } } });
});

describe("patient service credit", () => {
  it("binds the chosen credit, service and amount to the patient through asynchronous bank approval", async () => {
    expect((await GET(request())).status).toBe(401);
    expect((await GET(request(receptionist))).status).toBe(403);
    expect((await POST(request(patient, { action: "balance" }, "https://outside.test"))).status).toBe(403);
    expect((await post({ action: "balance", nationalCode: "0000000000" })).status).toBe(400);
    const id = await startPayment();
    expect(bank.accountBalance).toHaveBeenCalledWith(nationalId);
    expect((await post({ action: "cancel", id }, other)).status).toBe(404);
    expect((await sendOtp(id, otherReferral)).status).toBe(404);
    expect((await post({ action: "sendOtp", id, amount: 1_000_001, creditId, serviceName })).status).toBe(400);
    expect(bank.sendOtp).not.toHaveBeenCalled();
    expect((await snapshot(await sendOtp(id))).active?.status).toBe(status.otpRequested);
    expect(bank.sendOtp).toHaveBeenCalledWith({ nationalCode: nationalId, requestId: bankRequestId, amount, creditId });

    const purchases = await Promise.all([buy(id), buy(id)]);
    expect(purchases.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(bank.purchase).toHaveBeenCalledTimes(1);
    expect(bank.purchase).toHaveBeenCalledWith(
      { nationalCode: nationalId, requestId: bankRequestId, amount, creditId, otp: "12345" }, { retryNetwork: false },
    );

    bank.inquiry.mockResolvedValueOnce([[{ step: "PURCHASE", status: "PENDING" }]]);
    expect((await snapshot(await checkStatus(id))).active?.status).toBe(status.purchased);
    expect(bank.confirm).not.toHaveBeenCalled();
    bank.confirm.mockResolvedValueOnce({ referenceNumber, transactionId: 11, status: "PENDING" });
    expect((await snapshot(await checkStatus(id))).active?.status).toBe(status.confirmRequested);
    expect((await getClinicServiceCreditPayments(false)).find((row) => row.id === id)).toBeUndefined();
    expect((await getClinicServiceCreditPayments(true)).find((row) => row.id === id)?.status).toBe(status.confirmRequested);
    bank.inquiry.mockResolvedValueOnce([[{ step: "CONFIRM", status: "CONFIRMED", amount: "125000.00" }]]);

    const receipt = { id, status: status.confirmed, amount, serviceName, referenceNumber, referralCode: ownReferral };
    expect(await snapshot(await checkStatus(id))).toMatchObject({ active: null, history: [receipt] });
    expect(await snapshot(await GET(request(other)))).toEqual({ active: null, history: [] });
    expect((await snapshot(await GET(request(patient)))).history).toMatchObject([receipt]);
    expect((await getClinicServiceCreditPayments(false)).find((row) => row.id === id)).toMatchObject({ ...receipt, fileCode: patient });
    expect((await getClinicServiceCreditPayments(true)).find((row) => row.id === id)).toMatchObject(receipt);
    expect(bank.confirm).toHaveBeenCalledTimes(1);
  });

  it("allows a documented OTP retry and recovers a lost purchase response by the bank request ID", async () => {
    const id = await startPayment();
    expect((await sendOtp(id)).status).toBe(200);
    bank.purchase.mockRejectedValueOnce(new JetPayError(500001, "رمز اشتباه", "otp code is wrong"));
    expect((await buy(id, "87654")).status).toBe(502);
    expect((await snapshot(await GET(request(patient)))).active?.status).toBe(status.otpRequested);

    bank.purchase.mockRejectedValueOnce(new JetPayError(0, "پاسخ دریافت نشد", "timeout"));
    expect((await buy(id)).status).toBe(503);
    expect((await snapshot(await GET(request(patient)))).active?.status).toBe(status.purchaseRequested);
    expect((await buy(id)).status).toBe(409);
    expect((await post({ action: "cancel", id })).status).toBe(409);
    bank.transactionList.mockResolvedValue({ list: [
      { requestId: "another-request", referenceNumber: "unrelated-reference", totalAmount: amount },
      { requestId: bankRequestId, referenceNumber, totalAmount: amount, creditAmount: amount, cashAmount: 0 },
    ], total: 2 });
    expect((await snapshot(await checkStatus(id))).history).toMatchObject([{ id, referenceNumber, status: status.confirmed }]);
    expect(bank.purchase).toHaveBeenCalledTimes(2);
    expect(bank.confirm).toHaveBeenCalledTimes(1);
    expect(bank.confirm).toHaveBeenCalledWith(referenceNumber, { retryNetwork: false });
  });

  it("does not mark a mismatched confirmation as a bank guarantee", async () => {
    const id = await startPayment();
    expect((await sendOtp(id)).status).toBe(200);
    expect((await buy(id)).status).toBe(200);
    bank.confirm.mockResolvedValueOnce({
      referenceNumber, transactionId: 11, status: "CONFIRMED", creditInfo: { confirmedAmount: "120000.00" },
    });
    expect(await snapshot(await checkStatus(id))).toMatchObject({ active: { status: status.review }, history: [] });
    expect((await getClinicServiceCreditPayments(false)).find((row) => row.id === id)).toBeUndefined();
    expect((await getClinicServiceCreditPayments(true)).find((row) => row.id === id)?.status).toBe(status.review);
  });
});
