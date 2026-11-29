"use client";

// Circular search, filters, and the opened circular are local view state.
import { useState } from "react";
import { dateNumeric } from "@/core/i18n/civil-date";
import { faText, normalizedSearch } from "@/core/i18n/numbers";
import { PanelTabs } from "@/components/panel/PanelFilters";
import { PanelFacts } from "@/components/panel/PanelFacts";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { UnreadDot } from "@/components/panel/MessageInbox";
import type { PersonnelPanelData } from "../types";

type StaffFile = PersonnelPanelData["circulars"][number];
export function StaffFiles({ rows }: { rows: StaffFile[] }) {
  const [tab, setTab] = useState<"circular" | "file">("circular");
  const [search, setSearch] = useState("");
  const [unit, setUnit] = useState("");
  const [read, setRead] = useState<string[]>([]);
  const [selected, setSelected] = useState<StaffFile>();
  const circular = tab === "circular";
  const visible = rows.filter((row) => row.kind === tab && (!circular || !unit || row.unit === unit) &&
    normalizedSearch(row.name + " " + row.id).includes(normalizedSearch(search)));
  const actions = (row: StaffFile) => <div className="patient-lab-actions">
    {circular && <button type="button" onClick={() => { setSelected(row); setRead([...read, row.id]); }}>مشاهده</button>}
    {row.file && <a className="patient-message-link" href={row.file} download>{circular ? "دانلود پیوست" : "دانلود"}</a>}
  </div>;
  const title = (row: StaffFile) => <>{circular && !read.includes(row.id) && <UnreadDot />}{row.name}</>;
  return <>
    <PanelTabs tabs={[["circular", "بخشنامه‌ها"], ["file", "فایل‌ها"]]} value={tab} setValue={setTab}
      className="staff-profile-tabs staff-files-tabs" label="نوع سند" solid={false} />
    <section className="office-board">
      <div className="loan-filters staff-files-filters">
        <label>جست‌وجو<input type="search" placeholder="عنوان یا شماره بخشنامه" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        {circular && <label>واحد منتشرکننده<select value={unit} onChange={(event) => setUnit(event.target.value)}>
          <option value="">همه واحدها</option>{[...new Set(rows.filter((row) => row.kind === "circular").map((row) => row.unit))].map((value) =>
            <option key={value}>{value}</option>)}
        </select></label>}
      </div>
      {visible.length ? <>
        <PanelTable className="patient-lab-table" headings={circular ? ["عنوان", "شماره", "واحد", "تاریخ انتشار", "اقدام"] : ["نام فایل", "تاریخ", "نوع فایل", "اقدام"]}
          rows={visible.map((row) => [title(row), ...(circular ? [faText(row.id), row.unit] : []), dateNumeric(row.date),
            ...(!circular ? ["PDF"] : []), actions(row)])} />
        <div className="patient-lab-cards">{visible.map((row) => <article key={row.id}><h2>{title(row)}</h2>
          <p>{circular && row.unit + " · "}{dateNumeric(row.date)}</p>{actions(row)}</article>)}</div>
      </> : <p className="office-empty">سندی مطابق فیلترها پیدا نشد.</p>}
    </section>
    {selected && <PanelDialog className="staff-dialog" title={selected.name} onClose={() => setSelected(undefined)}>
      <section className="office-board">
        <PanelFacts items={[["شماره بخشنامه", faText(selected.id)], ["واحد منتشرکننده", selected.unit], ["تاریخ انتشار", dateNumeric(selected.date)]]} />
        <p className="staff-message-body">{selected.text}</p>
      </section>
      {selected.file && <><h3>پیوست بخشنامه</h3><p>PDF</p>
        <a className="patient-message-link" href={selected.file} download>دانلود پیوست</a></>}
    </PanelDialog>}
  </>;
}
