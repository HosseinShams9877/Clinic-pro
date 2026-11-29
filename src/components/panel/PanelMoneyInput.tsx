"use client";

import { useState, type ComponentProps } from "react";
import { amountText } from "@/core/i18n/numbers";

export function PanelMoneyInput({ initial, onAmount, ...props }: Omit<ComponentProps<"input">, "value" | "type"> & {
  initial?: number; onAmount?: (value: string) => void;
}) {
  const [value, setValue] = useState(initial ? amountText(String(initial)) : "");
  return <input {...props} type="text" inputMode="numeric" data-grouped-number value={value} onChange={(event) => {
    const next = amountText(event.target.value);
    setValue(next);
    onAmount?.(next);
  }} />;
}
