"use client";

import { useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

export function VoiceRecorder({
  onRecorded,
  disabled,
}: {
  onRecorded: (file: File) => void;
  disabled?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const supported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof window.MediaRecorder !== "undefined";

  if (!supported) return null;

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stream.getTracks().forEach((t) => t.stop());
        if (blob.size > 0) {
          const ext = (recorder.mimeType || "audio/webm").includes("ogg") ? "ogg" : "webm";
          onRecorded(new File([blob], `voice-${Date.now()}.${ext}`, { type: blob.type }));
        }
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      // Permission denied or no mic — silently ignore.
    }
  }

  function stop() {
    recorderRef.current?.stop();
    recorderRef.current = null;
    stopTimer();
    setRecording(false);
  }

  return (
    <button
      type="button"
      onClick={() => (recording ? stop() : void start())}
      disabled={disabled}
      aria-label={recording ? "Stop recording" : "Record voice message"}
      className={
        recording
          ? "flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-danger px-3 text-sm font-medium text-white"
          : "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-soft text-ink-muted transition-colors hover:bg-accent-soft/40 hover:text-ink disabled:opacity-50"
      }
    >
      {recording ? (
        <>
          <Square size={14} />
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </>
      ) : (
        <Mic size={18} />
      )}
    </button>
  );
}
