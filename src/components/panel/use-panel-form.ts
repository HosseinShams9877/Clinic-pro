"use client";

import { useRef, useState } from "react";
import type { PanelAction } from "@/modules/panels/types/actions";

export type SubmitAction<A extends PanelAction = PanelAction> =
  (payload: A, file?: File) => Promise<{ code?: string }>;

export function usePanelForm<A extends PanelAction>(submit: SubmitAction<A>) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function run(payload: A, file?: File) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    setPending(true);
    try {
      return await submit(payload, file);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "ثبت تغییر انجام نشد.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { run, error, setError, pending };
}
