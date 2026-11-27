"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { LocalBackup } from "@/features/workspace/local-record";
import { useUndo } from "@/features/workspace/undo";
import { useStudyRecord } from "./study";

const topics = [
  "Describe a place where you enjoy learning. Say where it is, how you use it and what helps you concentrate there.",
  "Describe a skill you learned from someone. Say who taught you, what was difficult and how you improved.",
  "Describe a trip that changed your plans. Say where you were going, what happened and what you learned.",
];

export function SpeakingPractice() {
  const storage = useStudyRecord();
  const [topic, setTopic] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [duration, setDuration] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [microphone, setMicrophone] = useState<"idle" | "requesting" | "recording" | "saving">("idle");
  const [message, setMessage] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const active = useRef(false);
  const { record, save } = storage;
  const undo = useUndo();

  function removeRecording() {
    const recording = record?.recording;
    if (!recording || !save((previous) => ({ ...previous, recording: undefined }))) return;
    undo.offer({ message: "Recording removed.", restore: () => save((previous) =>
      ({ ...previous, recording: previous.recording ?? recording })) });
  }

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") recorder.stop();
      recorder?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!deadline) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) setDeadline(0);
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  function startTimer(duration: number) {
    setDuration(duration);
    setDeadline(Date.now() + duration * 1000);
    setSeconds(duration);
  }

  function resetTimer() {
    setDuration(0);
    setDeadline(0);
    setSeconds(0);
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessage("Recording is unavailable in this browser. You can still use the timers.");
      return;
    }
    if (record?.recording && !window.confirm("Replace your saved recording?")) return;
    let stream: MediaStream | undefined;
    setMicrophone("requesting");
    setMessage("");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const type = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"]
        .find((value) => MediaRecorder.isTypeSupported(value));
      const recorder = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 48000 });
      const chunks: Blob[] = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        window.clearTimeout(limit);
        recorder.stream.getTracks().forEach((track) => track.stop());
        if (!active.current) return;
        resetTimer();
        const audio = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type });
        if (!audio.size || audio.size > 1_000_000) {
          setMessage("This recording could not be saved. Try a shorter response.");
          setMicrophone("idle");
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          if (!active.current) return;
          if (typeof reader.result === "string") save((previous) => ({ ...previous, recording: reader.result as string }));
          else setMessage("This recording could not be read.");
          setMicrophone("idle");
        };
        reader.readAsDataURL(audio);
      };
      recorder.start();
      const limit = window.setTimeout(() => {
        if (recorder.state === "recording") {
          setMicrophone("saving");
          recorder.stop();
        }
      }, 120_000);
      setMicrophone("recording");
      startTimer(120);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setMicrophone("idle");
      setMessage("Microphone access failed. Check your browser permissions or use the timers on their own.");
    }
  }

  return <section className="detail-section workspace-narrow">
    <h2>Speaking practice</h2>
    <div className="workspace-panel workspace-form">
      <div className="speaking-prompt"><h3>Practice prompt</h3><p>{topics[topic]}</p></div>
      <Button variant="outline" disabled={microphone !== "idle"} onClick={() => {
        setTopic((topic + 1) % topics.length);
        resetTimer();
      }}>Next topic</Button>
      <div className="workspace-links">
        <Button variant="outline" onClick={() => startTimer(60)}>Prepare for 1 minute</Button>
        <Button variant="outline" onClick={() => startTimer(120)}>Speak for 2 minutes</Button>
        <Button variant="outline" disabled={!seconds || microphone === "recording"} onClick={resetTimer}>Reset timer</Button>
      </div>
      <div className="speaking-timer">
        <strong>{!duration ? "Ready" : !seconds ? "Time finished" : duration === 60 ? "Preparation" : "Speaking"}</strong>
        <p role="timer" aria-label="Seconds remaining">{seconds} seconds remaining</p>
        <progress aria-label="Time remaining" value={seconds} max={duration || 1} />
      </div>
      <p>Record with your microphone and play back your most recent saved response.</p>
      {microphone === "recording" ? <Button onClick={() => {
        setMicrophone("saving");
        recorderRef.current?.stop();
      }}>Stop recording</Button> : <Button disabled={!record || microphone !== "idle"} onClick={startRecording}>Record response</Button>}
      <p role="status">{message || ({ idle: "", requesting: "Waiting for microphone permission…", recording: "Microphone recording is active.", saving: "Saving recording…" })[microphone]}</p>
      {record?.recording && <>
        <audio controls src={record.recording} aria-label="Your saved response" />
        <Button disabled={microphone !== "idle"} variant="outline" onClick={removeRecording}>Remove recording</Button>
      </>}
      {!record?.recording && undo.notice}
      <p>On playback, check whether you answered each cue, linked your ideas, and spoke clearly.</p>
    </div>
    <LocalBackup storage={storage} name="gradmeridian-ielts" />
  </section>;
}
