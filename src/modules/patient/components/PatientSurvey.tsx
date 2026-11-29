"use client";

// Responses and the active survey step stay in React state until submission.
import { useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { faNumber } from "@/core/i18n/numbers";
import type { PatientActionFor } from "../types";
import { surveyAction } from "../schemas/actions";
import { questions } from "../content/survey";

const scores = ["1", "2", "3", "4", "5", "unused"] as const;

export function PatientSurvey({ submit, close }: { submit: SubmitAction<PatientActionFor<"survey">>; close: () => void }) {
  const [step, setStep] = useState<0 | 1>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const form = usePanelForm(submit);
  return <PanelDialog title={done ? "نظر شما ثبت شد" : "نظرسنجی تجربه شما"} className="patient-survey-dialog" onClose={close}>
    {done ? <div className="survey-success"><span aria-hidden="true">✓</span><p>از اینکه تجربه‌تان را با ما در میان گذاشتید، سپاسگزاریم.</p>
      <button type="button" className="solid" onClick={close}>بازگشت به داشبورد</button></div> : <>
      <p className="survey-intro">برای بهبود کیفیت خدمات، تجربهٔ خود را پس از جراحی ارزیابی کنید.</p>
      <div className="survey-progress"><strong>مرحله {faNumber(step + 1)} از ۲</strong>
        <progress aria-label="پیشرفت نظرسنجی" max={2} value={step + 1} /></div>
      <p className="survey-scale">۱ خیلی ضعیف · ۵ عالی</p>
      <form className="patient-survey-form" onSubmit={async (event) => {
        event.preventDefault();
        if (step === 0) { setStep(1); return; }
        const payload = surveyAction.safeParse({ action: "survey", answers, comment });
        if (!payload.success) { form.setError("پاسخ‌ها و توضیحات را بررسی کنید."); return; }
        if (await form.run(payload.data)) setDone(true);
      }}>
        {questions[step].map(([key, label, question]) => <fieldset key={key}><legend>{label}</legend><p>{question}</p>
          <div className="survey-score-options">{scores.map((score) => <label key={score}>
            <input type="radio" name={key} value={score} required checked={answers[key] === score}
              onChange={() => setAnswers({ ...answers, [key]: score })} />
            <span>{score === "unused" ? "استفاده نکردم" : faNumber(Number(score))}</span>
          </label>)}</div>
        </fieldset>)}
        {step === 1 && <label>چه کاری می‌توانستیم بهتر انجام دهیم؟ (اختیاری)
          <textarea name="comment" rows={3} maxLength={400} value={comment} onChange={(event) => setComment(event.target.value)} /></label>}
        <p className="doctor-error" role="alert">{form.error}</p>
        <footer>{step === 1 && <button type="button" onClick={() => setStep(0)}>مرحله قبل</button>}
          <button className="solid" disabled={form.pending}>{step === 1 ? "ثبت نظرسنجی" : "مرحله بعد"}</button></footer>
      </form>
    </>}
  </PanelDialog>;
}
