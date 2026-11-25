import { useCallback, useRef } from "react";

type SoundKind = "success" | "error";

export function useSoundNotification() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playSound = useCallback((kind: SoundKind = "success") => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (!AudioContextClass) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContextClass();
      }

      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }

      const now = ctx.currentTime;


      const notes =
        kind === "success"
          ? [
              { freq: 523.25, start: 0, duration: 0.14 },
              { freq: 659.25, start: 0.09, duration: 0.16 },
              { freq: 783.99, start: 0.18, duration: 0.24 },
            ]
          : [
              { freq: 329.63, start: 0, duration: 0.16 },
              { freq: 261.63, start: 0.14, duration: 0.24 },
            ];

      notes.forEach(({ freq, start, duration }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + start);

        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(0.12, now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + start);
        osc.stop(now + start + duration + 0.02);
      });
    } catch {
      // sistema do usuário não tem áudio configurado
    }
  }, []);

  return { playSound };
}
