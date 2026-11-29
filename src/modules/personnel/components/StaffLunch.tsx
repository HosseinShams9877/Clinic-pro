"use client";

// Choice state is local. The authenticated service enforces the Tehran-time window.
import { useEffect, useState } from "react";
import { dateShort, tehranDay, tehranHour } from "@/core/i18n/civil-date";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import type { PersonnelActionFor } from "../types";
import type { PersonnelPanelData } from "../types";
import { lunchMenu } from "../constants/personnel";
import { lunchAction } from "../schemas/actions";

export function StaffLunch({ selection, submit }: {
  selection: PersonnelPanelData["lunch"]; submit: SubmitAction<PersonnelActionFor<"lunch">>;
}) {
  const [now, setNow] = useState(() => new Date());
  const day = tehranDay(now);
  const hour = tehranHour(now);
  const open = hour >= 10 && hour < 14;
  const saved = selection?.day === day ? selection : null;
  const [attendance, setAttendance] = useState(saved?.attendance ?? "");
  const [meal, setMeal] = useState<string>(saved?.meal ?? "");
  const [notice, setNotice] = useState("");
  const form = usePanelForm(submit);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const chosen = saved?.meal ? lunchMenu[saved.meal as keyof typeof lunchMenu] : undefined;
  const summary = saved?.attendance === "yes" && chosen ? "حضور برای ناهار · " + chosen :
    saved?.attendance === "no" ? "عدم حضور برای ناهار" : "انتخابی ثبت نشده است.";
  return <>
    <section className="office-board staff-lunch">
      <header><div><h2>ناهار امروز</h2><time dateTime={day}>{dateShort(day)}</time></div>
        <span className={"staff-lunch-status" + (open ? " is-open" : "")}>{open ? "ثبت باز است" : "ثبت بسته است"}</span></header>
      <p>مهلت ثبت و تغییر انتخاب: ۱۰:۰۰ تا ۱۴:۰۰ به وقت تهران</p>
      <p className="staff-lunch-summary"><strong>انتخاب ثبت‌شده</strong><span>{summary}</span></p>
      {open ? <form onSubmit={async (event) => {
        event.preventDefault();
        const parsed = lunchAction.safeParse({ action: "lunch", attendance, meal: attendance === "yes" ? meal : null });
        if (!parsed.success) { form.setError("انتخاب ناهار را بررسی کنید."); return; }
        if (await form.run(parsed.data)) setNotice("انتخاب ناهار ثبت شد.");
      }}>
        <fieldset><legend>برای ناهار حضور دارید؟</legend><div className="staff-lunch-choices">
          <label><input name="attendance" type="radio" value="yes" required checked={attendance === "yes"} onChange={() => setAttendance("yes")} /> حضور دارم</label>
          <label><input name="attendance" type="radio" value="no" checked={attendance === "no"} onChange={() => setAttendance("no")} /> حضور ندارم</label>
        </div></fieldset>
        {attendance === "yes" && <fieldset className="staff-lunch-meals"><legend>غذایتان را انتخاب کنید</legend><div>
          {Object.entries(lunchMenu).map(([id, label]) => <label key={id} className="staff-lunch-meal">
            <input type="radio" name="meal" value={id} required checked={meal === id} onChange={() => setMeal(id)} /><span>{label}</span>
          </label>)}
        </div></fieldset>}
        <button className="solid" disabled={form.pending}>ثبت انتخاب</button>
      </form> : <p>{hour < 10 ? "ثبت انتخاب امروز از ساعت ۱۰:۰۰ شروع می‌شود." : "مهلت ثبت و تغییر انتخاب امروز تمام شده است."}</p>}
      <p role="status">{notice}</p><p className="doctor-error" role="alert">{form.error}</p>
    </section>
    <details className="office-board staff-lunch"><summary>نمونه‌های تست ناهار</summary><ul>
      <li>حضور · زرشک‌پلو با مرغ</li><li>عدم حضور</li><li>حضور · چلو خورش قیمه</li>
      <li>حضور · عدس‌پلو (بدون گوشت)</li><li>انتخاب ثبت نشده</li>
    </ul></details>
  </>;
}
