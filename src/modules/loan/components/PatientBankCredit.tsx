"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { PanelMoneyInput } from "@/components/panel/PanelMoneyInput";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faNumber, field, parseAmount } from "@/core/i18n/numbers";
import type { ReferralRecord } from "@/modules/panels/types/records";
import { usePatientServiceCredit, useServiceCreditMutation } from "../queries/serviceCredit";
import { amountSchema } from "../schemas/loanSchemas";
import { serviceCreditAction, serviceCreditStatus as status, type ServiceCreditAction } from "../schemas/serviceCredit";
import { PatientCreditReceipts } from "./ServiceCreditPayments";

export function PatientBankCredit({ referrals }: { referrals: ReferralRecord[] }) {
  const panel = usePatientServiceCredit();
  const { mutate, mutateAsync, error, isPending, isError, reset } = useServiceCreditMutation();
  const active = panel.data?.active;
  const history = panel.data?.history ?? [];
  const id = active?.id;
  const step = active?.status;
  const minimumAmount = amountSchema.minValue ?? 0;
  const usableOffer = active?.offers.find((offer) => offer.balance >= minimumAmount);
  const [validationError, setValidationError] = useState("");
  const [emptyBalance, setEmptyBalance] = useState(false);
  const checks = useRef({ id, count: 0 });

  useEffect(() => {
    if (!id || isPending || isError || (step !== status.purchased && step !== status.confirmRequested)) return;
    if (checks.current.id !== id) checks.current = { id, count: 0 };
    if (checks.current.count >= 5) return;
    const timer = window.setTimeout(() => {
      checks.current.count++;
      mutate({ action: "checkStatus", id });
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [id, isPending, isError, mutate, step]);

  function submit(action: ServiceCreditAction) {
    setValidationError("");
    mutate(action);
  }

  async function checkBalance() {
    setValidationError("");
    setEmptyBalance(false);
    const data = await mutateAsync({ action: "balance" }).catch(() => undefined);
    if (data && !data.active) setEmptyBalance(true);
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = serviceCreditAction.safeParse({
      action: "sendOtp", id, creditId: field(form, "creditId"), serviceName: field(form, "serviceName"),
      amount: parseAmount(field(form, "amount")), referralId: field(form, "referralId") || undefined,
    });
    if (!parsed.success) {
      reset();
      setValidationError("عنوان خدمت و مبلغ پرداخت را بررسی کنید.");
      return;
    }
    submit(parsed.data);
  }

  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = serviceCreditAction.safeParse({ action: "purchase", id, otp: field(new FormData(event.currentTarget), "otp") });
    if (!parsed.success) {
      reset();
      setValidationError("رمز یک‌بارمصرف پیامک‌شده باید ۴ تا ۶ رقم باشد.");
      return;
    }
    submit(parsed.data);
  }

  return <section className="patient-card patient-loan-check patient-bank-credit" aria-labelledby="patient-bank-credit-title">
    <h2 id="patient-bank-credit-title">اعتبار خرید بانک تجارت</h2>
    {panel.isPending && <p role="status">در حال دریافت وضعیت اعتبار</p>}
    {panel.isError && <button type="button" onClick={() => void panel.refetch()}>دریافت دوبارهٔ وضعیت اعتبار</button>}
    {panel.data && !active && <button className="solid" type="button" disabled={isPending} onClick={() => void checkBalance()}>
      {isPending ? "در حال استعلام اعتبار…" : "استعلام موجودی اعتبار"}
    </button>}
    {emptyBalance && !active && <p role="status">اعتبار فعالی برای کد ملی پرونده پیدا نشد.</p>}

    {active?.status === status.inquiry && <form key={active.id} className="patient-request-form" onSubmit={start}>
      <label>عنوان خدمت
        <input name="serviceName" maxLength={120} required />
      </label>
      {referrals.length > 0 && <label>درخواست نوبت مرتبط (اختیاری)
        <select name="referralId" defaultValue="">
          <option value="">انتخاب درخواست نوبت</option>
          {referrals.map((referral) => <option key={referral.dbId} value={referral.dbId}>
            {referral.id}{referral.appointment ? " · " + dateNumeric(referral.appointment.date) : ""}
          </option>)}
        </select>
      </label>}
      <label>اعتبار و موجودی قابل استفاده
        <select name="creditId" required defaultValue={usableOffer?.id ?? ""}>
          <option value="" disabled>انتخاب اعتبار</option>
          {active.offers.map((offer) => <option key={offer.id} value={offer.id} disabled={offer.balance < minimumAmount}>
            {offer.name} · {faNumber(offer.balance)} ریال
          </option>)}
        </select>
      </label>
      <p className="patient-loan-explanation">استعلام موجودی شامل جزئیات اقساط نیست.</p>
      {!usableOffer && <p role="status">موجودی برای پرداخت کافی نیست.</p>}
      <label>مبلغ پرداخت (ریال)<PanelMoneyInput name="amount" required dir="ltr" /></label>
      <button className="solid" disabled={isPending || !usableOffer}>
        ارسال رمز یک‌بارمصرف
      </button>
      <button type="button" disabled={isPending} onClick={() => submit({ action: "cancel", id: active.id })}>لغو استعلام</button>
    </form>}

    {active && (step === status.otpSending || step === status.otpRequested) &&
      <form className="patient-request-form" onSubmit={verify}>
        <p>خدمت <strong>{active.serviceName}</strong> · <strong>{faNumber(active.amount ?? 0)} ریال</strong></p>
        <label>رمز پیامک‌شده از بانک
          <input name="otp" inputMode="numeric" dir="ltr" autoComplete="one-time-code" maxLength={6} required />
        </label>
        <button className="solid" disabled={isPending || step === status.otpSending}>تأیید خرید با اعتبار</button>
        <button type="button" disabled={isPending} onClick={() => submit({ action: "resendOtp", id: active.id })}>ارسال دوبارهٔ رمز</button>
        <button type="button" disabled={isPending} onClick={() => submit({ action: "cancel", id: active.id })}>لغو پرداخت</button>
      </form>}

    {active && (step === status.purchaseRequested || step === status.purchased || step === status.confirmRequested || step === status.review) && <>
      <p role="status">{step === status.review ? "حسابداری باید وضعیت این پرداخت را بررسی کند." : "پرداخت در انتظار تأیید بانک است."}</p>
      {step !== status.review && <button type="button" className="solid" disabled={isPending}
        onClick={() => submit({ action: "checkStatus", id: active.id })}>پیگیری پرداخت</button>}
    </>}
    <p className="doctor-error" role="alert">{validationError || error?.message || panel.error?.message}</p>
    {history.length > 0 && <PatientCreditReceipts rows={history} />}
  </section>;
}
