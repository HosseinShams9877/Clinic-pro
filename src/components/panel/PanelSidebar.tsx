"use client";

import { useEffect, useId, useState, type MouseEvent, type ReactNode } from "react";
import { PanelDialog } from "./PanelDialog";

export function PanelSidebar({ label, brand, children, patient = false, navClassName = "" }: {
  label: string;
  brand: ReactNode;
  children: ReactNode;
  patient?: boolean;
  navClassName?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const closeFromLink = (event: MouseEvent<HTMLElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const fragment = event.target instanceof Element ? event.target.closest("a[href^='#']")?.getAttribute("href") : null;
    if (!fragment) return;
    event.preventDefault();
    window.location.hash = fragment;
    setOpen(false);
  };
  const navigationClass = (patient ? "patient-navigation" : "reception-nav") + " " + navClassName;
  return <>
    <aside className={"panel-sidebar " + (patient ? "patient-side" : "reception-sidebar")}>
      {brand}
      <nav className={navigationClass} aria-label={label}>{children}</nav>
    </aside>
    <div className="panel-mobile-bar">
      {brand}
      <button type="button" className="panel-menu-toggle" aria-label={label} aria-haspopup="dialog"
        aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(true)}>☰</button>
    </div>
    {open && <PanelDialog id={id} title={label} className="panel-drawer" onClose={() => setOpen(false)}>
      <nav className={navigationClass} aria-label={label} onClick={closeFromLink}>{children}</nav>
    </PanelDialog>}
  </>;
}
