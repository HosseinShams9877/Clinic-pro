"use client";

import { useEffect, useState } from "react";

export function usePanelToast() {
  const [notice, setNotice] = useState<{ message: string }>();
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(undefined), 3_000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  return { notice: notice?.message, show: (message: string) => setNotice({ message }) };
}

export function PanelToast({ message }: { message?: string }) {
  return message ? <p role="status" className="doctor-toast">{message}</p> : null;
}
