"use client";

// Interactive reward actions update the shared patient snapshot.
import { useState } from "react";
import { faNumber, money } from "@/core/i18n/numbers";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { PatientActionFor } from "../types";
import type { PatientPanelData } from "../types";
import { rewards } from "../constants/rewards";
import { dateShort } from "@/core/i18n/civil-date";

const offers = [["visit", 100_000], ["lab", 150_000], ["dressing", 75_000], ["checkup", 125_000], ["consult", 175_000]] as const;

export function PatientRewards({ points, rows, submit, rules, campaigns }: {
  points: number; rows: PatientPanelData["points"]; submit: SubmitAction<PatientActionFor<"reward">>;
  rules: PatientPanelData["clubRules"]; campaigns: PatientPanelData["campaigns"];
}) {
  const [notice, setNotice] = useState("");
  const form = usePanelForm(submit);
  const joined = rows.some((row) => row.event === "join");
  async function redeem(id: PatientActionFor<"reward">["id"]) {
    if (await form.run({ action: "reward", id })) setNotice(id === "join" ? "عضویت در جشنواره ثبت شد." : "کد تخفیف صادر شد.");
  }
  return <div className="patient-rewards-view">
    <p className="rewards-notice" role="status">{notice}</p>
    <p className="doctor-error" role="alert">{form.error}</p>
    <section className="rewards-balance" aria-label="موجودی امتیاز">
      <div><p>موجودی قابل استفاده</p><strong>{faNumber(points)}</strong> <span>امتیاز</span></div>
      <a className="panel-reward-link" href="#patient-reward-offers">مشاهده تخفیف‌ها</a>
    </section>
    <p className="rewards-demo">امتیازها، جشنواره و کدهای تخفیف این صفحه آزمایشی‌اند.</p>
    <section className="rewards-section">
      <h2>جشنواره فعال</h2><article className="rewards-campaign">
        <div><h3>{rewards.join[1]}</h3><p>با ثبت‌نام در جشنواره، {faNumber(rewards.join[0])} امتیاز هدیه بگیرید.</p></div>
        <button type="button" disabled={joined || form.pending} onClick={() => redeem("join")}>{joined ? "شرکت کرده‌اید" : "شرکت در جشنواره"}</button>
      </article>
      {campaigns.map((campaign) => <article className="rewards-campaign" key={campaign.id}>
        <div><h3>{campaign.title}</h3><p>{campaign.summary}</p><p>{dateShort(campaign.from)} تا {dateShort(campaign.to)}</p></div>
      </article>)}
    </section>
    <section className="rewards-section" id="patient-reward-offers" tabIndex={-1}>
      <h2>تبدیل امتیاز به تخفیف</h2>
      <div className="rewards-offers">{offers.map(([id, amount]) => {
        const [standard, title] = rewards[id];
        const delta = id === "visit" ? -rules.discount : standard;
        const code = rows.find((row) => row.event === id)?.code;
        return <article className="rewards-offer" key={id}>
          <h3>{title}</h3><strong>{money(amount)}</strong><p>{faNumber(-delta)} امتیاز</p>
          {code ? <p>کد تخفیف <bdi className="rewards-code">{code}</bdi></p>
            : <button type="button" disabled={points < -delta || form.pending} onClick={() => redeem(id)}>
              {points < -delta ? "امتیاز کافی نیست" : "دریافت کد تخفیف"}</button>}
        </article>;
      })}</div>
    </section>
    <section className="rewards-section"><h2>راه‌های کسب امتیاز</h2><ul className="rewards-list">
      <li><a href="#patient">تکمیل نظرسنجی تجربه بیمار</a><strong>{rows.some((row) => row.event === "survey") ? "دریافت شد" : faNumber(rules.survey) + " امتیاز"}</strong></li>
      <li><a href="#patient-appointments">نوبت تأییدشده از پنل بیمار</a><strong>{rows.some((row) => row.event === "appointment") ? "دریافت شد" : faNumber(rules.visit) + " امتیاز"}</strong></li>
    </ul></section>
    <section className="rewards-section"><h2>تاریخچه امتیاز</h2><ul className="rewards-list">{rows.map((row) => <li key={row.event}>
      <span>{row.title}</span><strong className={row.points < 0 ? "spent" : undefined}>
        <bdi>{row.points > 0 ? "+" : "−"}{faNumber(Math.abs(row.points))}</bdi> امتیاز</strong>
    </li>)}</ul></section>
  </div>;
}
