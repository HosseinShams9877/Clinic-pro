"use client";

// Only picker visibility, the visible month, and the selected ISO date are interactive.
import { useEffect, useId, useRef, useState } from "react";
import { dateLong, monthName, monthStart, nextMonth, parseDay, previousMonth, shiftDays, tehranDay } from "@/core/i18n/civil-date";
import { toLocaleDigits } from "@/core/i18n/digits";

export function PersianDateField({ name, label, value, onChange, defaultValue = "", optional = true }: {
  name: string; label: string; value?: string; onChange?: (value: string) => void;
  defaultValue?: string; optional?: boolean;
}) {
  const [local, setLocal] = useState(defaultValue);
  const chosen = value ?? local;
  const [month, setMonth] = useState<string>();
  const popupId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const today = tehranDay();
  const close = (focus = false) => {
    setMonth(undefined);
    if (focus) trigger.current?.focus();
  };
  useEffect(() => {
    if (!month) return;
    const away = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setMonth(undefined);
    };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [month]);
  useEffect(() => {
    const form = trigger.current?.form;
    const reset = () => { setLocal(defaultValue); setMonth(undefined); };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);
  const select = (date: string) => {
    setLocal(date);
    onChange?.(date);
    close(true);
  };
  const offset = month ? (parseDay(month).getUTCDay() + 1) % 7 : 0;
  const length = month ? Math.round((+parseDay(nextMonth(month)) - +parseDay(month)) / 86_400_000) : 0;
  return <div ref={wrapper} className="persian-date" onKeyDown={(event) => {
    if (event.key === "Escape" && month) { event.preventDefault(); event.stopPropagation(); close(true); }
  }}>
    <span className="persian-date-label">{label}</span>
    <input type="hidden" name={name} value={chosen} />
    <button ref={trigger} type="button" className="persian-date-trigger" aria-label={label}
      aria-expanded={Boolean(month)} aria-controls={month ? popupId : undefined}
      onClick={() => month ? close() : setMonth(monthStart(chosen || today))}>
      {chosen ? dateLong(chosen) : "انتخاب تاریخ"}
    </button>
    {month && <div id={popupId} className="persian-calendar-popup" role="group" aria-label="تقویم شمسی">
      <div className="calendar-heading">
        <button type="button" aria-label="ماه قبل" onClick={() => setMonth(previousMonth(month))}>‹</button>
        <strong aria-live="polite">{monthName(month)}</strong>
        <button type="button" aria-label="ماه بعد" onClick={() => setMonth(nextMonth(month))}>›</button>
      </div>
      <div className="calendar-grid">
        {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day) => <span key={day}>{day}</span>)}
        {Array.from({ length: offset }, (_, index) => <span key={"offset-" + index} />)}
        {Array.from({ length }, (_, index) => {
          const date = shiftDays(month, index);
          return <button key={date} type="button" aria-label={dateLong(date)} aria-pressed={date === chosen}
            aria-current={date === today ? "date" : undefined} onClick={() => select(date)}>{toLocaleDigits("fa", index + 1)}</button>;
        })}
      </div>
      <div className="calendar-footer">
        <button type="button" onClick={() => select(today)}>امروز</button>
        {optional && <button type="button" onClick={() => select("")}>پاک‌کردن</button>}
        <button type="button" onClick={() => close(true)}>بستن</button>
      </div>
    </div>}
  </div>;
}
