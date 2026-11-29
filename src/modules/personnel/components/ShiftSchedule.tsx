"use client";

// Navigation changes the visible week without changing stored Gregorian dates.
import { useState } from "react";
import { dateShort, shiftDays, tehranDay, weekdays, weekStart } from "@/core/i18n/civil-date";
import { faText } from "@/core/i18n/numbers";
import type { PersonnelPanelData } from "../types";
import { shiftNames } from "../constants/personnel";

export function ShiftSchedule({ shifts, swap }: { shifts: PersonnelPanelData["shifts"]; swap?: () => void }) {
  const [week, setWeek] = useState(0);
  const first = shiftDays(weekStart(tehranDay()), week * 7);
  const byDate = new Map(shifts.map((shift) => [shift.date, shift]));
  return <>
    <section className="office-board staff-week">
      <header><button type="button" onClick={() => setWeek(week - 1)}>هفته قبل</button>
        <h2>برنامه شیفت من <small>{dateShort(first)} تا {dateShort(shiftDays(first, 6))}</small></h2>
        <button type="button" onClick={() => setWeek(week + 1)}>هفته بعد</button>
      </header>
      <div className="staff-week-grid">{weekdays.map((label, index) => {
        const date = shiftDays(first, index);
        const row = byDate.get(date);
        const type = row?.type ?? "rest";
        return <article key={date}><header><strong>{label}</strong><time dateTime={date}>{dateShort(date)}</time></header>
          <div className={"staff-shift " + type}><strong>{shiftNames[type] ?? "استراحت"}</strong>
            {row?.start && <span><bdi>{faText(row.start)}</bdi> تا <bdi>{faText(row.end ?? "")}</bdi></span>}
            {type === "night" && <small>پایان در روز بعد</small>}
          </div></article>;
      })}</div>
    </section>
    {swap && <button type="button" onClick={swap}>درخواست جابه‌جایی شیفت</button>}
  </>;
}
