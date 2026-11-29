"use client";

// MediaRecorder and the preview URL are browser resources managed by the dialog lifecycle.
import { useEffect, useRef, useState } from "react";
import { PanelDialog } from "@/components/panel/PanelDialog";
import { usePanelForm, type SubmitAction } from "@/components/panel/use-panel-form";
import { field } from "@/core/i18n/numbers";
import type { DoctorActionFor } from "../types";

export function VoiceRecorder({ submit, close, saved }: {
  submit: SubmitAction<DoctorActionFor<"voice">>; close: () => void; saved: () => void;
}) {
  const form = usePanelForm(submit);
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState("");
  const [recording, setRecording] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const recorder = useRef<MediaRecorder>(null);
  const stream = useRef<MediaStream>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function toggleRecording() {
    if (recorder.current?.state === "recording") { recorder.current.stop(); return; }
    form.setError("");
    setRequesting(true);
    try {
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { audio.getTracks().forEach((track) => track.stop()); return; }
      stream.current = audio;
      const capture = new MediaRecorder(audio);
      recorder.current = capture;
      const parts: Blob[] = [];
      capture.ondataavailable = (event) => parts.push(event.data);
      capture.onstop = () => {
        audio.getTracks().forEach((track) => track.stop());
        if (!mounted.current) return;
        setRecording(false);
        const type = capture.mimeType || parts[0]?.type || "audio/webm";
        setFile(new File(parts, "voice." + (type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm"), { type }));
      };
      capture.start();
      setRecording(true);
    } catch {
      stream.current?.getTracks().forEach((track) => track.stop());
      form.setError("دسترسی به میکروفون ممکن نیست. می‌توانی فایل صوتی انتخاب کنی.");
    } finally { if (mounted.current) setRequesting(false); }
  }
  return <PanelDialog title="ارسال ویس" onClose={close} plain>
    <form className="voice-upload-form" onSubmit={async (event) => {
      event.preventDefault();
      if (!file?.size) { form.setError("ابتدا صدا را ضبط کن یا فایل صوتی انتخاب کن."); return; }
      if (file.size > 1_500_000) { form.setError("حجم فایل بیشتر از ۱٫۵ مگابایت است."); return; }
      if (await form.run({ action: "voice", description: field(new FormData(event.currentTarget), "voice-note") }, file)) saved();
    }}>
      <div className="doctor-audio-actions">
        <button type="button" disabled={requesting || form.pending} onClick={toggleRecording}>{recording ? "پایان ضبط" : "شروع ضبط"}</button>
        <label className="panel-file-button">انتخاب ویس<input type="file" accept="audio/*" disabled={recording}
          onChange={(event) => { setFile(event.target.files?.[0]); form.setError(""); }} /></label>
      </div>
      <div className="doctor-audio-preview">{preview && <audio src={preview} controls aria-label="پیش‌نمایش ویس" />}</div>
      <label className="doctor-voice-note">توضیح کوتاه (اختیاری)
        <textarea name="voice-note" rows={3} maxLength={250} placeholder="توضیح کوتاهی درباره ویس بنویسید" />
      </label>
      <p className="doctor-error" role="alert">{form.error}</p>
      <div className="doctor-voice-footer"><button className="solid" disabled={recording || form.pending}>ارسال ویس</button></div>
    </form>
  </PanelDialog>;
}
