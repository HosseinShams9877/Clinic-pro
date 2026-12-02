"use client";

import { useState } from "react";
import { PersianDateField } from "./PersianDateField";
import { PanelTabs } from "./PanelFilters";
import { PanelTable } from "./PanelTable";
import { usePanelForm, type SubmitAction } from "./use-panel-form";
import { dateShort } from "@/core/i18n/civil-date";
import { faNumber, field, normalizedSearch } from "@/core/i18n/numbers";
import type { LabPublisherData, PublishLabAction } from "@/modules/labs/types";

export function LabPublisher({ data, submit }: { data: LabPublisherData; submit: SubmitAction<PublishLabAction> }) {
  const [tab, setTab] = useState<"compose" | "sent">("compose");
  const [fileName, setFileName] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const form = usePanelForm(submit);
  if (!data.allowed) return <p className="office-empty">دسترسی ثبت جواب آزمایش برای این حساب فعال نیست.</p>;
  const terms = normalizedSearch(search).split(" ").filter(Boolean);
  const rows = data.sent.filter((row) => {
    const candidate = normalizedSearch([row.patient, row.code, row.name].join(" "));
    return terms.every((term) => candidate.includes(term));
  });
  return <section className="clinic-account-page clinic-lab-workspace">
    <PanelTabs tabs={[["compose", "ثبت جواب"], ["sent", "ارسال‌شده‌ها"]]} value={tab}
      setValue={setTab} label="جواب آزمایش‌ها" className="clinic-user-tabs" />
    <form className="clinic-account-card clinic-account-form" hidden={tab !== "compose"} onSubmit={async (event) => {
      event.preventDefault();
      const element = event.currentTarget;
      const body = new FormData(element);
      const date = field(body, "date"), pdf = body.get("pdf");
      setNotice("");
      if (!date || !(pdf instanceof File)) {
        form.setError("تاریخ آزمایش و فایل PDF را انتخاب کنید.");
        return;
      }
      if (await form.run({ action: "publishLab", patientId: field(body, "patient"), name: field(body, "name"), date }, pdf)) {
        element.reset();
        setFileName("");
        setNotice("جواب آزمایش ثبت شد و اعلان در پیام‌های بیمار قرار گرفت.");
      }
    }}>
      <h2>ثبت و ارسال جواب آزمایش</h2>
      <label>بیمار<select name="patient" required><option value="">انتخاب بیمار</option>
        {data.patients.map((row) => <option key={row.id} value={row.id}>{row.name} · {row.code}</option>)}
      </select></label>
      <label>نام آزمایش<input name="name" required maxLength={100} /></label>
      <PersianDateField name="date" label="تاریخ آزمایش" optional={false} />
      <label className="clinic-lab-upload">
        <strong>فایل جواب آزمایش</strong><small>PDF تا ۱ مگابایت</small>
        <span className="clinic-lab-file-row"><span className="clinic-lab-file-action">انتخاب PDF</span>
          <bdi>{fileName || "فایلی انتخاب نشده"}</bdi></span>
        <input type="file" name="pdf" accept=".pdf,application/pdf" required onChange={(event) => {
          setFileName(event.currentTarget.files?.[0]?.name ?? "");
        }} />
      </label>
      {form.error && <p role="alert" className="doctor-error">{form.error}</p>}
      <p role="status">{notice}</p>
      <footer><button className="solid" disabled={form.pending}>ثبت و ارسال به پنل بیمار</button></footer>
    </form>
    {tab === "sent" && <section className="clinic-account-card clinic-account-form">
      <h2>جواب‌های ارسال‌شده</h2>
      <label>جست‌وجو در ارسال‌ها<input type="search" placeholder="نام بیمار، کد پرونده یا نام آزمایش" value={search}
        onChange={(event) => setSearch(event.currentTarget.value)} /></label>
      <p role="status">{faNumber(rows.length)} جواب آزمایش</p>
      {rows.length ? <PanelTable className="clinic-lab-history" mobileLabels
        headings={["بیمار", "کد پرونده", "آزمایش", "تاریخ آزمایش", "تاریخ ارسال"]}
        rows={rows.map((row) => [row.patient, <bdi key="code">{row.code}</bdi>, row.name, dateShort(row.date), dateShort(row.ready)])} />
        : <p className="office-empty">{terms.length ? "نتیجه‌ای برای این جست‌وجو پیدا نشد." : "هنوز جوابی ارسال نشده است."}</p>}
    </section>}
  </section>;
}
