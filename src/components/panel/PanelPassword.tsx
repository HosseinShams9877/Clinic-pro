"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { requestJson } from "@/core/api/client";
import { PanelDialog } from "./PanelDialog";

export function PanelPassword({ label = "تغییر رمز عبور" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="panel-password-button" onClick={() => setOpen(true)}>{label}</button>
    {open && <PasswordDialog close={() => setOpen(false)} />}
  </>;
}

function PasswordDialog({ close }: { close: () => void }) {
  const [validation, setValidation] = useState("");
  const mutation = useMutation({
    mutationFn: async ({ current, next }: { current: string; next: string }) => requestJson("/api/panels", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "panelPassword", current, next }),
    }),
    onSuccess: () => window.location.assign("/login"),
    gcTime: 0,
  });
  return <PanelDialog title="تغییر رمز عبور" onClose={close}>
    <form onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const current = String(data.get("current") ?? ""), next = String(data.get("next") ?? "");
      if (next !== data.get("repeat") || new TextEncoder().encode(next).length > 72) {
        setValidation("رمز جدید و تکرار آن را بررسی کنید.");
        return;
      }
      setValidation("");
      mutation.mutate({ current, next });
    }}>
      <label>رمز فعلی<input name="current" type="password" autoComplete="current-password" required maxLength={72} /></label>
      <label>رمز جدید<input name="next" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></label>
      <label>تکرار رمز جدید<input name="repeat" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></label>
      <p role="alert" className="doctor-error">{validation || mutation.error?.message}</p>
      <button className="solid" disabled={mutation.isPending}>ذخیره رمز</button>
    </form>
  </PanelDialog>;
}
