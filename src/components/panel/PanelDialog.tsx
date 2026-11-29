"use client";

// React mounts and unmounts the dialog. The ref invokes the native top layer and focus trap.
import { useCallback, useId, type ReactNode } from "react";

export function PanelDialog({ title, children, onClose, className = "", plain = false, id }: {
  title: ReactNode; children: ReactNode; onClose: () => void; className?: string; plain?: boolean; id?: string;
}) {
  const titleId = useId();
  const dialogRef = useCallback((node: HTMLDialogElement | null) => {
    if (!node) return;
    if (!node.open) node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  return (
    <dialog ref={dialogRef} id={id} className={"doctor-dialog " + (plain ? "" : "reception-dialog ") + className}
      aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header><h2 id={titleId}>{title}</h2>
        <button type="button" className={plain ? undefined : "reception-close"} aria-label="بستن" onClick={onClose}>
          {plain ? "بستن" : "×"}
        </button>
      </header>
      {children}
    </dialog>
  );
}
