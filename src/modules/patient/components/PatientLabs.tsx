"use client";

// Lab filtering and the PDF result dialog run in the patient island.
import { useState } from "react";
import { dateShort } from "@/core/i18n/civil-date";
import { PanelIcon } from "@/components/panel/PanelIcon";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import type { PatientPanelData } from "../types";

type Lab = PatientPanelData["labs"][number];

export function PatientLabs({ labs, dashboard = false, activeId }: { labs: Lab[]; dashboard?: boolean; activeId?: string }) {
  const [filter, setFilter] = useState("all");
  const [selection, setSelection] = useState<{ id?: string; dismissedId?: string }>({});
  const selected = labs.find((row) => row.ready && row.id === (selection.id ?? (selection.dismissedId === activeId ? undefined : activeId)));
  const rows = labs.filter((row) => filter === "all" || Boolean(row.ready) === (filter === "ready"));
  const status = (row: Lab) => <span className={"patient-test-status " + (row.ready ? "ready" : "waiting")}>
    {row.ready ? "آماده مشاهده" : "در حال آماده‌سازی"}</span>;
  const link = (row: Lab) => row.ready && <a className="patient-lab-button" href={"#patient-tests/" + row.id} onClick={(event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); setSelection({ id: row.id });
  }}>مشاهده نتیجه</a>;
  return <>
    <section className="patient-card">
      {dashboard ? <><h2><span className="patient-icon"><PanelIcon name="flask" /></span> آزمایش‌های من</h2>
        {labs.map((row) => <div className="patient-test-row" key={row.id}>
          <p><strong>{row.name}</strong> <time dateTime={row.date}>{dateShort(row.date)}</time></p>{status(row)}{link(row)}
        </div>)}
      </> : <>
        <label className="patient-lab-filter">وضعیت آزمایش<select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">همه وضعیت‌ها</option><option value="ready">آماده مشاهده</option><option value="waiting">در حال آماده‌سازی</option>
        </select></label>
        {rows.length ? <>
          <div className="patient-lab-table"><table><thead><tr>{["نام آزمایش", "تاریخ", "وضعیت", "عملیات"].map((label) =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}><td>{row.name}</td><td>{dateShort(row.date)}</td><td>{status(row)}</td><td>{link(row) || "—"}</td></tr>)}</tbody>
          </table></div>
          <div className="patient-lab-cards">{rows.map((row) => <article key={row.id}>
            <h2>{row.name}</h2><p>{dateShort(row.date)}</p>{status(row)}{link(row)}
          </article>)}</div>
        </> : <p className="office-empty">آزمایشی مطابق فیلترها پیدا نشد.</p>}
      </>}
    </section>
    {selected && <PanelDialog title={"نتیجه " + selected.name} onClose={() => setSelection({ dismissedId: activeId })}>
      <PanelFacts items={[["تاریخ آزمایش", dateShort(selected.date)], ["تاریخ آماده‌شدن جواب", dateShort(selected.ready)]]} />
      <div className="patient-pdf-preview"><strong dir="ltr">PDF</strong><span>فایل جواب آزمایش</span></div>
      <div className="patient-lab-actions">
        <a className="patient-lab-button" href={selected.pdf} target="_blank" rel="noopener">مشاهده PDF</a>
        <a className="patient-lab-button" href={selected.pdf} download>دانلود جواب آزمایش</a>
      </div>
    </PanelDialog>}
  </>;
}
