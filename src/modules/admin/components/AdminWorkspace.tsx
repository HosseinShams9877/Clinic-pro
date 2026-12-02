"use client";

import { LabPublisher } from "@/components/panel/LabPublisher";
import { PanelContent } from "@/components/panel/PanelContent";
import { PanelNav, usePanelSection } from "@/components/panel/PanelNav";
import { LoanReview } from "@/components/panel/LoanReview";
import type { SubmitAction } from "@/components/panel/use-panel-form";
import { adminLinks } from "../content/navigation";
import { useAdminMutation, useAdminPanel } from "../queries/panel";
import type { AdminPanelAction } from "../types";
import { AdminUsers } from "./AdminUsers";
import { AdminAccount, AdminClub, AdminShifts } from "./AdminOperations";
import { AdminMessages } from "./AdminMessages";
import { SiteEditor } from "./SiteEditor";

const sections = adminLinks.map((item) => item[2]);

export function AdminWorkspace() {
  const active = usePanelSection("#admin/site", sections);
  const { data, error } = useAdminPanel();
  const mutation = useAdminMutation();
  const submit: SubmitAction<AdminPanelAction> = (payload, file) => mutation.mutateAsync({ payload, file });
  const allowed = {
    "#admin/site": data.access.cmsImage || data.access.cmsVideo || data.access.cmsText,
    "#admin/club": data.access.adminClub, "#admin/loans": data.access.adminLoans, "#admin/messages": data.access.adminMessages,
    "#admin/users": true, "#admin/shifts": data.access.adminShifts, "#admin/labs": data.labs.allowed, "#admin/account": true,
  };
  return <div className="office-layout">
    <PanelNav role="ادمین" links={adminLinks.filter((item) => allowed[item[2]])} active={active} />
    <PanelContent className="office-main" section={active}>
      <header className="office-title"><h1 tabIndex={-1}>{adminLinks.find((item) => item[2] === active)?.[1]}</h1></header>
      {error && <p className="doctor-error" role="alert">{error.message}</p>}
      {!allowed[active as keyof typeof allowed] ? <p className="office-empty">دسترسی مجاز نیست.</p> : <>
        {active === "#admin/site" && <SiteEditor data={data} submit={submit} />}
        {active === "#admin/users" && <AdminUsers data={data} submit={submit} />}
        {active === "#admin/messages" && <AdminMessages data={data} submit={submit} />}
        {active === "#admin/shifts" && <AdminShifts data={data} submit={submit} />}
        {active === "#admin/loans" && <LoanReview rows={data.loans} submit={(action) => submit({ ...action, action: "adminLoan" })} />}
        {active === "#admin/labs" && <LabPublisher data={data.labs} submit={submit} />}
        {active === "#admin/club" && <AdminClub data={data} submit={submit} />}
        {active === "#admin/account" && <AdminAccount data={data} />}
      </>}
    </PanelContent>
  </div>;
}
