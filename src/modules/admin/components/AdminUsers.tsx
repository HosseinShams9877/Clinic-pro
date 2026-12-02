"use client";

import { useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { PanelTable } from "@/components/panel/PanelTable";
import { PanelTabs } from "@/components/panel/PanelFilters";
import { PersianDateField } from "@/components/panel/PersianDateField";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { faNumber, field, normalizedSearch } from "@/core/i18n/numbers";
import { isPanelRole, panelTitles, type PanelRole } from "@/modules/panels/roles";
import { permissions, type Permission } from "../content/permissions";
import { userAction } from "../schemas/actions";
import type { AdminPanelAction, AdminPanelData } from "../types";

type User = AdminPanelData["users"][number];
type Props = { data: AdminPanelData; submit: SubmitAction<AdminPanelAction> };
const roles = Object.keys(panelTitles) as PanelRole[];

export function AdminUsers({ data, submit }: Props) {
  const [tab, setTab] = useState<"users" | "roles">("users");
  const [filter, setFilter] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<User | "new">();
  const [assignment, setAssignment] = useState<User>();
  const [access, setAccess] = useState<User>();
  const [policy, setPolicy] = useState<PanelRole>("reception");
  const query = normalizedSearch(filter);
  const rows = data.users.filter((row) => (!role || row.role === role) && (!status || row.enabled === (status === "active")) &&
    [row.displayName, row.phone, row.username].some((value) => normalizedSearch(value).includes(query)));
  return <section className="clinic-account-page clinic-users">
    <div className="clinic-admin-actions">
      <button type="button" className="solid" onClick={() => setEditing("new")}>＋ کاربر جدید</button>
    </div>
    <PanelTabs tabs={[["users", "کاربران"], ["roles", "نقش‌ها و دسترسی‌ها"]]} value={tab}
      setValue={setTab} className="clinic-user-tabs" label="مدیریت کاربران" />
    {tab === "users" ? <section className="clinic-account-card">
      <div className="clinic-user-filters clinic-account-form">
        <label>جست‌وجو<input type="search" placeholder="نام یا شماره همراه" value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
        <label>نقش<select value={role} onChange={(event) => setRole(event.target.value)}><option value="">همه نقش‌ها</option>
          {roles.map((key) => <option key={key} value={key}>{panelTitles[key]}</option>)}</select></label>
        <label>وضعیت<select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">همه وضعیت‌ها</option><option value="active">فعال</option><option value="inactive">غیرفعال</option>
        </select></label>
      </div>
      <p role="status">{faNumber(rows.length)} کاربر</p>
      {rows.length ? <PanelTable mobileLabels headings={["نام و نام خانوادگی", "نام کاربری", "نقش", "وضعیت", "عملیات"]}
        rows={rows.map((row) => [row.displayName, <bdi key="username">{row.username}</bdi>, isPanelRole(row.role) ? panelTitles[row.role] : row.role,
          row.enabled ? "فعال" : "غیرفعال", <div key="actions" className="clinic-admin-actions">
            {row.role !== "admin" && <button type="button" onClick={() => setEditing(row)}>ویرایش</button>}
            <button type="button" onClick={() => setAccess(row)}>دسترسی‌ها</button>
            {row.role === "secretary" && <button type="button" onClick={() => setAssignment(row)}>پزشکان</button>}
          </div>])} /> : <p className="office-empty">کاربری پیدا نشد.</p>}
    </section> : <section className="clinic-account-card clinic-account-form">
      <label>نقش<select value={policy} onChange={(event) => { if (isPanelRole(event.target.value)) setPolicy(event.target.value); }}>
        {roles.map((key) => <option key={key} value={key}>{panelTitles[key]}</option>)}</select></label>
      <PermissionEditor key={policy} scope="role" target={policy} data={data} submit={submit} />
    </section>}
    {editing && <UserEditor user={editing === "new" ? undefined : editing} submit={submit} close={() => setEditing(undefined)} />}
    {assignment && <AssignmentEditor user={assignment} data={data} submit={submit} close={() => setAssignment(undefined)} />}
    {access && <PanelDialog title={"دسترسی‌های " + access.displayName} onClose={() => setAccess(undefined)}>
      <PermissionEditor scope="user" target={access.id} data={data} submit={submit} />
    </PanelDialog>}
  </section>;
}

function PermissionEditor({ scope, target, data, submit }: Props & { scope: "role" | "user"; target: string }) {
  const current = data.flags.find((row) => row.id === scope + ":" + target)?.value ?? {};
  const form = usePanelForm(submit);
  return <>
    <div className="clinic-permission-grid">{(Object.keys(permissions) as Permission[]).map((permission) => {
      const value = current[permission];
      return <label key={permission}>{permissions[permission]}
        <select disabled={form.pending || permission === "adminUsers" || permission === "adminRoles"}
          value={value === undefined ? "" : String(value)}
          onChange={(event) => {
            const next = event.target.value;
            void form.run({ action: "adminPermission", scope, target, permission, value: next === "" ? null : next === "true" });
          }}>
          <option value="">{scope === "user" ? "پیش‌فرض نقش" : "پیش‌فرض"}</option>
          <option value="true">مجاز</option><option value="false">غیرمجاز</option>
        </select>
      </label>;
    })}</div>
    {form.error && <p role="alert" className="doctor-error">{form.error}</p>}
  </>;
}

function UserEditor({ user, submit, close }: { user?: User; submit: Props["submit"]; close: () => void }) {
  const [role, setRole] = useState<PanelRole>(user && isPanelRole(user.role) ? user.role : "secretary");
  const form = usePanelForm(submit);
  const profile = !user && (role === "patient" || role === "personnel");
  return <PanelDialog title={user ? "ویرایش کاربر" : "کاربر جدید"} onClose={close}>
    <form onSubmit={async (event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const get = (key: string) => field(values, key) || undefined;
      const parsed = userAction.safeParse({ action: "adminUser", id: user?.id, name: get("name"), username: get("username"),
        role, enabled: values.has("enabled"), password: get("password"), mobile: get("mobile"), nationalCode: get("nationalCode"),
        code: get("code"), position: get("position"), unit: get("unit"), start: get("start") });
      if (!parsed.success) { form.setError("اطلاعات کاربر و رمز عبور را بررسی کنید."); return; }
      if (await form.run(parsed.data)) close();
    }}>
      <label>نام و نام خانوادگی<input name="name" required maxLength={90} defaultValue={user?.displayName} /></label>
      <label>نام کاربری<input name="username" required maxLength={64} dir="ltr" defaultValue={user?.username} /></label>
      <label>نقش<select disabled={Boolean(user)} value={role} onChange={(event) => {
        if (isPanelRole(event.target.value)) setRole(event.target.value);
      }}>{roles.filter((key) => key !== "admin").map((key) => <option key={key} value={key}>{panelTitles[key]}</option>)}</select></label>
      <label>{user ? "رمز جدید (اختیاری)" : "رمز اولیه"}<input name="password" type="password" autoComplete="new-password"
        required={!user} minLength={12} maxLength={72} /></label>
      {profile && <>
        <label>کد ملی<input name="nationalCode" inputMode="numeric" maxLength={10} required /></label>
        <label>شماره همراه<input name="mobile" inputMode="tel" maxLength={11} required /></label>
        <label>{role === "patient" ? "کد پرونده" : "کد پرسنلی"}<input name="code" maxLength={40} required /></label>
      </>}
      {profile && role === "personnel" && <>
        <label>سمت<input name="position" required maxLength={80} /></label>
        <label>واحد<input name="unit" required maxLength={80} /></label>
        <PersianDateField name="start" label="تاریخ شروع" optional={false} />
      </>}
      <label className="clinic-admin-check"><input type="checkbox" name="enabled" defaultChecked={user?.enabled ?? true} /> فعال</label>
      <p role="alert" className="doctor-error">{form.error}</p>
      <button className="solid" disabled={form.pending}>ذخیره</button>
    </form>
  </PanelDialog>;
}

function AssignmentEditor({ user, data, submit, close }: Props & { user: User; close: () => void }) {
  const form = usePanelForm(submit);
  return <PanelDialog title={"پزشکان " + user.displayName} onClose={close}>
    <form onSubmit={async (event) => {
      event.preventDefault();
      const doctorIds = new FormData(event.currentTarget).getAll("doctor").map(String);
      if (await form.run({ action: "adminAssignment", secretaryId: user.id, doctorIds })) close();
    }}>
      {data.doctors.map((doctor) => <label key={doctor.id} className="clinic-admin-check">
        <input type="checkbox" name="doctor" value={doctor.id} defaultChecked={user.doctorAssignments.some((row) => row.doctorId === doctor.id)} />
        {doctor.name}</label>)}
      <p role="alert" className="doctor-error">{form.error}</p>
      <button className="solid" disabled={form.pending}>ذخیره دسترسی پزشکان</button>
    </form>
  </PanelDialog>;
}
