"use client";

// Profile tabs switch between server-provided values and private attachments.
import { useState } from "react";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faText } from "@/core/i18n/numbers";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelTabs } from "@/components/panel/PanelFilters";
import type { PersonnelPanelData } from "../types";

export function StaffProfile({ profile, documents, correct }: {
  profile: PersonnelPanelData["profile"]; documents: PersonnelPanelData["documents"]; correct: () => void;
}) {
  const [active, setActive] = useState<"personal" | "job" | "docs">("personal");
  return <>
    <PanelTabs tabs={[["personal", "اطلاعات فردی"], ["job", "اطلاعات شغلی"], ["docs", "مدارک من"]]}
      value={active} setValue={setActive} className="staff-profile-tabs" label="بخش‌های پرونده" solid={false} />
    <div className="staff-profile-content">
      {active === "docs" ? <div className="staff-profile-docs">{documents.map((row) => <article key={row.file} className="office-board">
        <h2>{row.name}</h2><p>تاریخ بارگذاری: <bdi>{dateNumeric(row.date)}</bdi></p>
        <div className="patient-lab-actions">
          <a className="patient-message-link" href={row.file} target="_blank" rel="noopener">مشاهده</a>
          <a className="patient-message-link" href={row.file} download>دانلود</a>
        </div>
      </article>)}</div> : <section className="office-board">
        <PanelFacts className="staff-profile-fields" items={active === "personal" ? [
          ["نام و نام خانوادگی", <bdi key="name">{profile.name}</bdi>], ["کد پرسنلی", <bdi key="code">{faText(profile.code)}</bdi>],
          ["کد ملی", <bdi key="national">{faText(profile.nationalId)}</bdi>], ["شماره همراه", <bdi key="mobile">{faText(profile.phone)}</bdi>],
        ] : [["سمت", profile.position], ["واحد", profile.unit], ["نوع همکاری", profile.employment], ["تاریخ شروع همکاری", dateNumeric(profile.start)]]} />
        {active === "personal" && <button type="button" onClick={correct}>درخواست اصلاح اطلاعات</button>}
      </section>}
    </div>
  </>;
}
