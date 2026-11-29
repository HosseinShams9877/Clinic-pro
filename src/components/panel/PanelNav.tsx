"use client";

// Only the mobile menu and active URL fragment require hydration.
import { useId, useState, useSyncExternalStore } from "react";
import { PanelIcon, type PanelIconName } from "./PanelIcon";

export type PanelLink = readonly [PanelIconName, string, string];

function subscribe(callback: () => void) {
  // pushState and replaceState change the current entry without firing hashchange.
  const navigation = (window as Window & { navigation?: EventTarget }).navigation;
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  navigation?.addEventListener("currententrychange", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
    navigation?.removeEventListener("currententrychange", callback);
  };
}

function currentFragment() {
  return window.location.hash;
}

export function usePanelSection(home: string, sections: readonly string[], detailSections: readonly string[] = []) {
  const fragment = useSyncExternalStore(subscribe, currentFragment, () => home);
  return sections.includes(fragment) || detailSections.some((section) => fragment.startsWith(section + "/"))
    ? fragment : home;
}

export function PanelSignOut() {
  return <form action="/login/logout" method="post" className="panel-sign-out">
    <button type="submit"><span aria-hidden="true">↩</span><span>خروج از حساب</span></button>
  </form>;
}

export function PanelNav({ role, links, active, patient = false, reception = false }: {
  role: string; links: readonly PanelLink[]; active: string; patient?: boolean; reception?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <aside className={patient ? "patient-side" : "reception-sidebar" + (reception ? "" : " clinic-panel-sidebar")}>
      {patient
        ? <a className="patient-brand" href={links[0]?.[2]}>مرکز جراحی <strong>خیرخواه</strong></a>
        : <a className="reception-brand" href={links[0]?.[2]} aria-label="داشبورد کلینیک خیرخواه">
          <span className="reception-brand-mark"><PanelIcon name="clinic" /></span>
          <span><strong>کلینیک خیرخواه</strong><small>{role}</small></span>
        </a>}
      {patient && <button type="button" className="patient-menu-toggle" aria-controls={id}
        aria-expanded={open} aria-label="منوی پنل بیمار" onClick={() => setOpen(!open)}>☰</button>}
      <div id={id} className={patient ? "patient-navigation" : "reception-nav"} role="navigation" aria-label={"منوی " + role}>
        {links.map(([icon, label, href]) => <a key={href} href={href} onClick={() => setOpen(false)}
          aria-current={active === href ? "page" : undefined}><PanelIcon name={icon} />{patient ? label : <span>{label}</span>}</a>)}
        <PanelSignOut />
      </div>
    </aside>
  );
}
