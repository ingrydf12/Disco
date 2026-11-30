import { useCallback, useEffect, useRef } from "react";

type SoundKind = "success" | "error";

type Note = { freq: number; start: number; duration: number };

const SOUNDS: Record<SoundKind, Note[]> = {
  success: [
    { freq: 523.25, start: 0, duration: 0.14 },
    { freq: 659.25, start: 0.09, duration: 0.16 },
    { freq: 783.99, start: 0.18, duration: 0.24 },
  ],
  error: [
    { freq: 329.63, start: 0, duration: 0.16 },
    { freq: 261.63, start: 0.14, duration: 0.24 },
  ],
};

const PEAK_GAIN = 0.12;
const SILENT_GAIN = 0.0001;

function getAudioContextClass(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  );
}

type Options = {
  enabled?: boolean;
};

export function useSoundNotification({ enabled = true }: Options = {}) {
  const ctxRef = useRef<AudioContext | null>(null);

  const getContext = useCallback((): AudioContext | null => {
    const AudioContextClass = getAudioContextClass();
    if (!AudioContextClass) return null;

    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = new AudioContextClass();
    }
    return ctxRef.current;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const events = ["pointerdown", "keydown"] as const;

    const removeListeners = () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
    };

    const unlock = () => {
      try {
        const ctx = getContext();
        if (!ctx) return;
        if (ctx.state === "running") {
          removeListeners();
          return;
        }
        ctx
          .resume()
          .then(() => {
            if (ctx.state === "running") removeListeners();
          })
          .catch(() => {});
      } catch {
        // sem necessidade de audio
      }
    };

    events.forEach((e) =>
      window.addEventListener(e, unlock, { passive: true }),
    );

    return removeListeners;
  }, [enabled, getContext]);

  useEffect(() => {
    return () => {
      const ctx = ctxRef.current;
      ctxRef.current = null;
      if (ctx && ctx.state !== "closed") {
        void ctx.close().catch(() => {});
      }
    };
  }, []);

  const playSound = useCallback(
    (kind: SoundKind = "success") => {
      if (!enabled) return;

      try {
        const ctx = getContext();
        if (!ctx) return;

        if (ctx.state !== "running") {
          void ctx.resume().catch(() => {});
          return;
        }

        const now = ctx.currentTime;

        SOUNDS[kind].forEach(({ freq, start, duration }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + start);

          gain.gain.setValueAtTime(SILENT_GAIN, now + start);
          gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, now + start + 0.02);
          gain.gain.exponentialRampToValueAtTime(
            SILENT_GAIN,
            now + start + duration,
          );

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };

          osc.start(now + start);
          osc.stop(now + start + duration + 0.02);
        });
      } catch {
        // sem erro explicito (só opcional mesmo)
      }
    },
    [enabled, getContext],
  );

  return { playSound };
}
