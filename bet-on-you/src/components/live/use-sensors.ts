"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SensorKind = "mic" | "camera";

const FRAME = { w: 32, h: 24 };
const SAMPLE_MS = 400;
/** Average change per pixel (0-255) and loudness (0-1) that count as signs of life. */
const MOTION_MIN = 4;
const SOUND_MIN = 0.02;

/**
 * Turns the camera and mic into one number: when we last noticed you. Frames and
 * sound are compared in memory and dropped. Nothing is recorded or sent.
 */
export function useSensors(onActivity: () => void) {
  const [on, setOn] = useState<Record<SensorKind, boolean>>({ mic: false, camera: false });
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stops = useRef<Partial<Record<SensorKind, () => void>>>({});
  const notify = useRef(onActivity);
  useEffect(() => { notify.current = onActivity; });

  const stop = useCallback((kind: SensorKind) => {
    stops.current[kind]?.();
    delete stops.current[kind];
    setOn((s) => ({ ...s, [kind]: false }));
    if (kind === "mic") setLevel(0);
  }, []);

  const start = useCallback(async (kind: SensorKind) => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(kind === "mic" ? { audio: true } : { video: { facingMode: "user", width: 640 } });
    } catch {
      setError(`Couldn't turn on the ${kind === "mic" ? "microphone" : "camera"}. Check your browser's permissions. Live mode works without it.`);
      return;
    }
    // A second tap while the permission prompt was open would leave two streams.
    stops.current[kind]?.();
    const watch = kind === "mic" ? watchMic(stream, setLevel, () => notify.current()) : watchCamera(stream, videoRef.current, () => notify.current());
    stops.current[kind] = () => {
      watch();
      stream.getTracks().forEach((t) => t.stop());
    };
    setOn((s) => ({ ...s, [kind]: true }));
  }, []);

  // Leaving the page switches everything off.
  useEffect(() => () => { stop("mic"); stop("camera"); }, [stop]);

  return { on, error, level, videoRef, toggle: (kind: SensorKind) => (on[kind] ? stop(kind) : start(kind)) };
}

function watchMic(stream: MediaStream, setLevel: (n: number) => void, onActivity: () => void) {
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    const rms = Math.sqrt(buf.reduce((n, v) => n + v * v, 0) / buf.length);
    setLevel(Math.min(1, rms * 8));
    if (rms > SOUND_MIN) onActivity();
  }, 150);
  return () => {
    clearInterval(timer);
    void ctx.close();
  };
}

function watchCamera(stream: MediaStream, video: HTMLVideoElement | null, onActivity: () => void) {
  if (!video) return () => {};
  video.srcObject = stream;
  void video.play().catch(() => {});
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.w;
  canvas.height = FRAME.h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let last: Uint8ClampedArray | null = null;
  const timer = setInterval(() => {
    if (!ctx || video.readyState < 2) return;
    ctx.drawImage(video, 0, 0, FRAME.w, FRAME.h);
    const { data } = ctx.getImageData(0, 0, FRAME.w, FRAME.h);
    if (last) {
      let diff = 0;
      for (let i = 1; i < data.length; i += 4) diff += Math.abs(data[i] - last[i]);
      if (diff / (data.length / 4) > MOTION_MIN) onActivity();
    }
    last = data;
  }, SAMPLE_MS);
  return () => {
    clearInterval(timer);
    video.srcObject = null;
  };
}
