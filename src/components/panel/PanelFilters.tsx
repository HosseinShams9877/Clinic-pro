"use client";

import { useState, type ReactNode } from "react";
import { PersianDateField } from "./PersianDateField";

export type FilterRange = { from: string; to: string };
export const emptyRange: FilterRange = { from: "", to: "" };
export const inRange = (date: string, { from, to }: FilterRange) => (!from || date >= from) && (!to || date <= to);

export function DateFilters({ range, setRange, fromLabel = "از تاریخ", toLabel = "تا تاریخ" }: {
  range: FilterRange; setRange: (range: FilterRange) => void; fromLabel?: string; toLabel?: string;
}) {
  return <>
    <PersianDateField name="from" label={fromLabel} value={range.from} onChange={(from) => setRange({ ...range, from })} />
    <PersianDateField name="to" label={toLabel} value={range.to} onChange={(to) => setRange({ ...range, to })} />
  </>;
}

export function PanelTabs<K extends string>({ tabs, value, setValue, label, className, solid = true }: {
  tabs: readonly (readonly [K, ReactNode])[]; value: K; setValue: (value: K) => void;
  label: string; className: string; solid?: boolean;
}) {
  return <div className={className} role="group" aria-label={label}>{tabs.map(([id, title]) =>
    <button key={id} type="button" aria-pressed={value === id} className={solid && value === id ? "solid" : undefined}
      onClick={() => setValue(id)}>{title}</button>)}</div>;
}

export function useDateRange() {
  const [range, setRange] = useState(emptyRange);
  return { range, setRange, invalid: Boolean(range.from && range.to && range.to < range.from) };
}
