"use client";

import { useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelTable } from "@/components/panel/PanelTable";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { faNumber, field, normalizedSearch } from "@/core/i18n/numbers";
import type { AdminActionFor, AdminPanelData } from "../types";

type Audience = AdminPanelData["audiences"][number];
type Submit = SubmitAction<AdminActionFor<"adminClubAudience">>;

export function ClubAudiences({ data, submit }: { data: AdminPanelData; submit: Submit }) {
  const [selection, setSelection] = useState<Audience | "new">();
  return <section className="clinic-account-card clinic-account-form">
    <div className="clinic-admin-actions"><h2>مخاطبان</h2>{data.access.adminCampaign &&
      <button type="button" className="solid" onClick={() => setSelection("new")}>گروه جدید</button>}</div>
    {data.audiences.length ? <PanelTable headings={["نام گروه", "روش", "تعداد", "اقدام"]} mobileLabels
      rows={data.audiences.map((row) => [row.value.name, "دستی", faNumber(row.value.patientIds.length),
        data.access.adminCampaign ? <button key="edit" type="button" onClick={() => setSelection(row)}>ویرایش</button> : "—"])} />
      : <p className="office-empty">موردی برای نمایش وجود ندارد.</p>}
    {selection && <AudienceEditor group={selection === "new" ? undefined : selection}
      patients={data.patients} submit={submit} close={() => setSelection(undefined)} />}
  </section>;
}

function AudienceEditor({ group, patients, submit, close }: {
  group?: Audience; patients: AdminPanelData["patients"]; submit: Submit; close: () => void;
}) {
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState(group?.value.patientIds.filter((id) => patients.some((patient) => patient.id === id)) ?? []);
  const form = usePanelForm(submit);
  const rows = patients.filter((row) => normalizedSearch(row.name + " " + row.code).includes(normalizedSearch(search)));
  return <PanelDialog title="گروه مخاطبان" className="clinic-thread-dialog" onClose={close}>
    <form className="clinic-account-form clinic-thread-form" onSubmit={async (event) => {
      event.preventDefault();
      if (await form.run({ action: "adminClubAudience", id: group?.id,
        name: field(new FormData(event.currentTarget), "name"), patientIds: members })) close();
    }}>
      <label>نام گروه<input required name="name" maxLength={90} defaultValue={group?.value.name} /></label>
      <label>جست‌وجوی بیمار<input type="search" value={search} placeholder="نام یا کد پرونده"
        onChange={(event) => setSearch(event.target.value)} /></label>
      <div className="clinic-recipient-results">
        {rows.map((row) => <label key={row.id} className="clinic-admin-check">
          <input type="checkbox" checked={members.includes(row.id)} onChange={(event) => {
            setMembers(event.target.checked ? [...members, row.id] : members.filter((id) => id !== row.id));
          }} />{row.name} · <bdi>{row.code}</bdi>
        </label>)}
      </div>
      <p role="status">{faNumber(members.length)} بیمار</p>
      <p className="doctor-error" role="alert">{form.error}</p>
      <footer><button className="solid" disabled={!members.length || form.pending}>ذخیره گروه</button></footer>
    </form>
  </PanelDialog>;
}
