"use client";

import { useState } from "react";
import { PanelSignOut, usePanelSection } from "@/components/panel/PanelNav";
import { PanelContent } from "@/components/panel/PanelContent";
import { PanelSidebar } from "@/components/panel/PanelSidebar";
import { PanelPassword } from "@/components/panel/PanelPassword";
import { accountingSections } from "../content/navigation";
import { useAccountingMutation, useAccountingPanel } from "../queries/panel";
import type { AccountingAction } from "../types";
import { AccountReview } from "./AccountReview";
import { AccountingLedger } from "./AccountingLedger";
import { LoanReview } from "@/components/panel/LoanReview";
import { ClinicCreditPayments } from "@/modules/loan/components/ServiceCreditPayments";

const routes = ["#accounting", "#accounting/review", "#accounting/payables", "#accounting/history", "#accounting/loans"];

export function AccountingWorkspace() {
  const section = usePanelSection("#accounting", routes);
  const active = section === "#accounting/payables" ? "payables" : section === "#accounting/history" ? "history"
    : section === "#accounting/loans" ? "loans" : "review";

  const { data, error } = useAccountingPanel();
  const mutation = useAccountingMutation();
  const submit = (payload: AccountingAction, file?: File) => mutation.mutateAsync({ payload, file });
  const [search, setSearch] = useState("");

  const link = (tab: keyof typeof accountingSections) => (
    <a href={"#accounting/" + tab} aria-current={active === tab ? "page" : undefined}>{accountingSections[tab]}</a>
  );

  return <div className="office-layout">
    <PanelSidebar label="منوی حسابداری" navClassName="accounting-nav" brand={
      <a className="reception-brand" href="#accounting">
        <span><strong>کلینیک خیرخواه</strong><small>پنل حسابداری</small></span>
      </a>
    }>
      <span aria-disabled="true">داشبورد</span>
      {link("review")}
      <div className="accounting-subnav">
        <strong>حسابداری</strong>
        {link("payables")}
        {link("history")}
      </div>
      {link("loans")}
      <PanelPassword />
      <PanelSignOut />
    </PanelSidebar>
    <PanelContent className="office-main" section={active}>
      <header className="office-title"><h1 tabIndex={-1}>{accountingSections[active]}</h1></header>
      <section className="office-board">
        {error && <p className="doctor-error" role="alert">{error.message}</p>}
        {active !== "loans" && <label className="accounting-search">جست‌وجوی پزشک
          <input type="search" placeholder="نام پزشک" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>}
        {active === "review" ? <AccountReview data={data} search={search} submit={submit} />
          : active === "loans" ? <LoanReview rows={data.loans} submit={submit} />
          : <AccountingLedger key={active} shares={data.shares} search={search} history={active === "history"} submit={submit} />}
      </section>
      {active === "loans" && <ClinicCreditPayments rows={data.creditPayments} accounting />}
    </PanelContent>
  </div>;
}
