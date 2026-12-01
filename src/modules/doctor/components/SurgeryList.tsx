"use client";

// Filters, pagination, and the surgery detail popup preserve the dashboard controls.
import { useState } from "react";
import { dateLong } from "@/core/i18n/civil-date";
import { faNumber, normalizedSearch } from "@/core/i18n/numbers";
import { DateFilters, emptyRange, inRange } from "@/components/panel/PanelFilters";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelFacts } from "@/components/panel/PanelFacts";
import type { SurgeryRecord } from "@/modules/panels/types/records";
import { shareLabels } from "../constants/status";

const defaults = { ...emptyRange, q: "", type: "" };
const pageSize = 10;

export function SurgeryList({ rows }: { rows: SurgeryRecord[] }) {
  const [filters, setFilters] = useState(defaults);
  const [applied, setApplied] = useState(defaults);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SurgeryRecord>();
  const [error, setError] = useState("");
  const completed = rows.filter((row) => row.completed);
  const types = [...new Set(completed.map((row) => row.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fa"));
  const query = normalizedSearch(applied.q);
  const matches = completed.filter((row) => normalizedSearch([row.name, row.code, row.id].join(" ")).includes(query) &&
    (!applied.type || row.type === applied.type) && inRange(row.completed!, applied))
    .toSorted((a, b) => b.completed!.localeCompare(a.completed!) || a.id.localeCompare(b.id));
  const lastPage = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, lastPage);
  const start = (current - 1) * pageSize;
  return <>
    <section className="surgery-panel">
      <form className="surgery-filters" onSubmit={(event) => {
        event.preventDefault();
        if (filters.from && filters.to && filters.from > filters.to) { setError("تاریخ شروع باید قبل از تاریخ پایان یا برابر آن باشد."); return; }
        setApplied(filters); setPage(1); setError("");
      }} onReset={() => { setFilters(defaults); setApplied(defaults); setPage(1); setError(""); }}>
        <label>نام بیمار یا شناسه<input type="search" name="q" placeholder="مثلاً آرش یا SUR-101"
          value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} /></label>
        <label>نوع عمل<select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
          <option value="">همه عمل‌ها</option>{types.map((type) => <option key={type}>{type}</option>)}
        </select></label>
        <DateFilters range={filters} setRange={(range) => setFilters({ ...filters, ...range })} fromLabel="از تاریخ عمل" toLabel="تا تاریخ عمل" />
        <div className="surgery-filter-actions"><button className="solid">اعمال فیلتر</button><button type="reset">پاک‌کردن</button></div>
        <p className="doctor-error" role="alert">{error}</p>
      </form>
    </section>
    <section className="surgery-panel surgery-results">
      <header><h2>فهرست عمل‌های انجام‌شده</h2><span role="status">{faNumber(matches.length)} جراحی</span></header>
      {matches.length ? <>
        <PanelTable tableClassName="surgery-table" headings={["بیمار", "نوع عمل", "تاریخ واقعی جراحی", "وضعیت سهم", "پرونده"]} mobileLabels
          rows={matches.slice(start, start + pageSize).map((row) => [
            <span key="name"><strong>{row.name}</strong><small><bdi>{row.code}</bdi></small></span>,
            row.type, dateLong(row.completed), <span key="status" className={"surgery-status " + row.share}>{shareLabels[row.share]}</span>,
            <button key="details" type="button" onClick={() => setSelected(row)}>جزئیات</button>,
          ])} />
        <footer><span>نمایش {faNumber(start + 1)} تا {faNumber(Math.min(start + pageSize, matches.length))} از {faNumber(matches.length)}</span>
          <div><button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>قبلی</button>
            <span>صفحه {faNumber(current)} از {faNumber(lastPage)}</span>
            <button type="button" disabled={current === lastPage} onClick={() => setPage(current + 1)}>بعدی</button></div>
        </footer>
      </> : <p className="surgery-empty">جراحی‌ای با فیلترهای انتخاب‌شده پیدا نشد.</p>}
    </section>
    {selected && <PanelDialog plain title="جزئیات جراحی انجام‌شده" onClose={() => setSelected(undefined)}>
      <PanelFacts simple items={[["بیمار", selected.name], ["کد جراحی", <bdi key="code">{selected.code}</bdi>],
        ["نوع عمل", selected.type], ["تاریخ واقعی جراحی", dateLong(selected.completed)], ["وضعیت سهم", shareLabels[selected.share]]]} />
    </PanelDialog>}
  </>;
}
