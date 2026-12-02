"use client";

// Mobile verification uses a mutation for each stage; the challenge display is transient UI state.
import { useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelPassword } from "@/components/panel/PanelPassword";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { faText, field } from "@/core/i18n/numbers";
import type { PatientActionFor } from "../types";
import type { PatientPanelData } from "../types";
import { maskMobile } from "../lib/presentation";
import { mobileConfirmAction, mobileStartAction } from "../schemas/actions";

export function PatientAccount({ data, submit }: {
  data: PatientPanelData; submit: SubmitAction<PatientActionFor<"mobileStart" | "mobileConfirm">>;
}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const { profile } = data;
  return <>
    <section className="patient-card patient-account-card">
      <h2>اطلاعات بیمار</h2>
      <PanelFacts className="reception-info patient-account-info" items={[
        ["نام و نام خانوادگی", profile.displayName], ["کد ملی", <bdi key="national">{faText(profile.nationalId)}</bdi>],
        ["کد اختصاصی بیمار", <div key="code" className="patient-code-line">
          <input aria-label="کد اختصاصی بیمار" readOnly dir="ltr" value={profile.code} onFocus={(event) => event.currentTarget.select()} />
          <button type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(profile.code); setNotice("کد اختصاصی کپی شد."); }
            catch { setNotice("می‌توانید کد اختصاصی را از کادر کپی کنید."); }
          }}>کپی کد</button>
        </div>],
      ]} />
    </section>
    <section className="patient-card patient-account-card"><h2>شماره همراه</h2><div className="patient-code-line">
      <bdi>{maskMobile(profile.phone)}</bdi><button type="button" onClick={() => setOpen(true)}>تغییر شماره همراه</button>
    </div></section>
    <p className="patient-account-status" role="status">{notice}</p>
    <PanelPassword />
    <form action="/login/logout" method="post"><button type="submit">خروج از حساب</button></form>
    {open && <MobileChange submit={submit} current={profile.phone} close={() => setOpen(false)} onSaved={() => {
      setOpen(false); setNotice("شماره همراه جدید ذخیره شد.");
    }} />}
  </>;
}

function MobileChange({ submit, current, close, onSaved }: {
  submit: SubmitAction<PatientActionFor<"mobileStart" | "mobileConfirm">>; current: string; close: () => void; onSaved: () => void;
}) {
  const [challenge, setChallenge] = useState<{ phone: string; code?: string }>();
  const form = usePanelForm(submit);
  async function issue(mobile: string) {
    const parsed = mobileStartAction.safeParse({ action: "mobileStart", mobile });
    if (!parsed.success) { form.setError("شماره همراه ۱۱ رقمی معتبر وارد کنید."); return; }
    if (parsed.data.mobile === current) { form.setError("این شماره هم‌اکنون در پرونده ثبت شده است."); return; }
    const result = await form.run(parsed.data);
    if (result) setChallenge({ phone: parsed.data.mobile, code: result.code });
  }
  return <PanelDialog className="patient-account-dialog" title={challenge ? "تأیید شماره همراه" : "تغییر شماره همراه"} onClose={close}>
    {challenge ? <form key="verify" onSubmit={async (event) => {
      event.preventDefault();
      const parsed = mobileConfirmAction.safeParse({ action: "mobileConfirm", code: field(new FormData(event.currentTarget), "otp") });
      if (!parsed.success) { form.setError("کد تأیید معتبر نیست."); return; }
      if (await form.run(parsed.data)) onSaved();
    }}>
      <p>شماره جدید: <bdi>{faText(challenge.phone)}</bdi></p>
      {challenge.code && <p className="patient-demo-code">کد تأیید آزمایشی: <bdi>{faText(challenge.code)}</bdi></p>}
      <label className="patient-otp-label">کد تأیید<input name="otp" dir="ltr" inputMode="numeric" maxLength={6} autoComplete="one-time-code" required /></label>
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button type="button" onClick={() => issue(challenge.phone)} disabled={form.pending}>ارسال دوباره کد</button>
        <button className="solid" disabled={form.pending}>تأیید و ذخیره</button></footer>
    </form> : <form key="change" onSubmit={(event) => { event.preventDefault(); void issue(field(new FormData(event.currentTarget), "phone")); }}>
      <label>شماره همراه جدید<input name="phone" dir="ltr" type="tel" inputMode="tel" required maxLength={11} /></label>
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button type="button" onClick={close}>انصراف</button><button className="solid" disabled={form.pending}>ارسال کد تأیید</button></footer>
    </form>}
  </PanelDialog>;
}
