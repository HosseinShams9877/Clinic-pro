"use client";

import { useSyncExternalStore } from "react";
import { PanelIcon, type PanelIconName } from "./PanelIcon";
import { PanelSidebar } from "./PanelSidebar";
import { PanelPassword } from "./PanelPassword";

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

export function PanelNav({ role, links, active, patient = false }: {
  role: string; links: readonly PanelLink[]; active: string; patient?: boolean;
}) {
  const brand = patient
    ? <a className="patient-brand" href={links[0]?.[2]}>مرکز جراحی <strong>خیرخواه</strong></a>
    : <a className="reception-brand" href={links[0]?.[2]} aria-label="داشبورد کلینیک خیرخواه">
      <span className="reception-brand-mark"><PanelIcon name="clinic" /></span>
      <span><strong>کلینیک خیرخواه</strong><small>{role}</small></span>
    </a>;
  return <PanelSidebar label={"منوی " + role} brand={brand} patient={patient}>
    {links.map(([icon, label, href]) => <a key={href} href={href} aria-current={active === href ? "page" : undefined}>
      <PanelIcon name={icon} />{patient ? label : <span>{label}</span>}</a>)}
    {!patient && role !== "ادمین" && <PanelPassword />}
    <PanelSignOut />
  </PanelSidebar>;
}
