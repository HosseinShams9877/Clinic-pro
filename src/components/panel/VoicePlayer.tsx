"use client";

// Playback state follows native media events; React renders the controls and wave.
import { useRef, useState } from "react";
import { faText } from "@/core/i18n/numbers";

const wave = [7, 11, 18, 10, 21, 13, 25, 17, 30, 22, 34, 19, 24, 11, 19, 13, 8];
function duration(time: number) {
  if (!Number.isFinite(time)) return "—";
  return faText(String(Math.floor(time / 60)).padStart(2, "0") + ":" + String(Math.floor(time % 60)).padStart(2, "0"));
}

export function VoicePlayer({ url, label, native = false }: { url: string; label: string; native?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [length, setLength] = useState("—");
  const [error, setError] = useState(false);
  if (native) return <audio src={url} controls preload="metadata" aria-label={label} />;
  return <div className="voice-player">
    <button type="button" aria-label={playing ? "مکث ویس" : "پخش ویس"} onClick={() => {
      const node = audio.current;
      if (!node) return;
      if (node.paused) void node.play().catch(() => setError(true));
      else node.pause();
    }}>{playing ? "❚❚" : "▶"}</button>
    <span className="voice-duration" dir="ltr">{length}</span>
    <span className="voice-wave" aria-hidden="true">{wave.map((height, index) => <i key={index} style={{ height }} />)}</span>
    <audio ref={audio} src={url} preload="metadata" onLoadedMetadata={(event) => setLength(duration(event.currentTarget.duration))}
      onPlay={() => { setError(false); setPlaying(true); }} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
      onError={() => setError(true)} />
    {error && <span role="status">پخش ویس ممکن نیست.</span>}
  </div>;
}
