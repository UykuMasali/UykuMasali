import { useCallback, useEffect, useRef, useState } from 'react';
import { LullabyTrackId } from '../types/story';

interface NoteStep {
  freq: number;
  bass?: number;
  beats: number;
}

export const LULLABY_TRACKS: Array<{ id: LullabyTrackId; label: string; emoji: string }> = [
  { id: 'yildiz', label: 'Yıldız Ninnisi', emoji: '✨' },
  { id: 'ayisigi', label: 'Ay Işığı', emoji: '🌙' },
  { id: 'kutusu', label: 'Müzik Kutusu', emoji: '🎶' },
];

// Nota frekansları (yumuşak orta-üst oktav, uyku dostu)
const N = {
  C3: 130.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

const MELODIES: Record<LullabyTrackId, { tempoMs: number; notes: NoteStep[] }> = {
  // Klasik sakin ninni esintili yumuşak melodi
  yildiz: {
    tempoMs: 680,
    notes: [
      { freq: N.E4, bass: N.C3, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.G4, beats: 2 },
      { freq: N.E4, bass: N.C3, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.G4, beats: 2 },
      { freq: N.E4, bass: N.G3, beats: 1 },
      { freq: N.G4, beats: 1 },
      { freq: N.C5, beats: 2 },
      { freq: N.B4, bass: N.G3, beats: 1 },
      { freq: N.A4, beats: 1 },
      { freq: N.A4, beats: 1 },
      { freq: N.G4, beats: 1 },
      { freq: N.D4, bass: N.G3, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.F4, beats: 1.5 },
      { freq: N.D4, beats: 1.5 },
      { freq: N.E4, bass: N.C3, beats: 2 },
      { freq: N.C4, beats: 2 },
    ],
  },
  // Yumuşak Fa majör arpejli rüya ninnisi
  ayisigi: {
    tempoMs: 760,
    notes: [
      { freq: N.F4, bass: N.F3, beats: 1.5 },
      { freq: N.A4, beats: 1.5 },
      { freq: N.C5, beats: 2 },
      { freq: N.A4, beats: 1 },
      { freq: N.Bb4, bass: N.Bb3, beats: 1.5 },
      { freq: N.G4, beats: 1.5 },
      { freq: N.D5, beats: 2 },
      { freq: N.Bb4, beats: 1 },
      { freq: N.A4, bass: N.F3, beats: 1.5 },
      { freq: N.F4, beats: 1.5 },
      { freq: N.C5, beats: 2 },
      { freq: N.G4, beats: 1 },
      { freq: N.F4, bass: N.C3, beats: 2 },
      { freq: N.E4, beats: 1 },
      { freq: N.F4, bass: N.F3, beats: 3 },
    ],
  },
  // İnce müzik kutusu melodisi
  kutusu: {
    tempoMs: 620,
    notes: [
      { freq: N.C5, bass: N.C3, beats: 1 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.G4, beats: 1 },
      { freq: N.A4, bass: N.F3, beats: 1 },
      { freq: N.F4, beats: 1 },
      { freq: N.C5, beats: 2 },
      { freq: N.G4, bass: N.G3, beats: 1 },
      { freq: N.E4, beats: 1 },
      { freq: N.D4, beats: 1 },
      { freq: N.G4, beats: 1 },
      { freq: N.E4, bass: N.C3, beats: 1 },
      { freq: N.C4, beats: 3 },
      { freq: N.D5, bass: N.G3, beats: 1 },
      { freq: N.C5, bass: N.C3, beats: 3 },
    ],
  },
};

export function useLullabyAudio(enabled: boolean, volume: number, trackId: LullabyTrackId) {
  const [isPlaying, setIsPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);
  const enabledRef = useRef(enabled);
  const trackRef = useRef(trackId);
  const volumeRef = useRef(volume);

  enabledRef.current = enabled;
  trackRef.current = trackId;
  volumeRef.current = volume;

  const ensureContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.value = 1400; // Sıcak, yumuşak tını (sert tizleri keser)
      filter.Q.value = 0.7;

      master.gain.value = 0.0001;
      filter.connect(master);
      master.connect(ctx.destination);

      ctxRef.current = ctx;
      masterGainRef.current = master;
      // filter node'u master üzerinden erişmek için sakla
      (master as any)._filterNode = filter;
    }

    return ctxRef.current;
  }, []);

  const playNote = useCallback((freq: number, durationSec: number, isBass = false) => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return;
    const filter: BiquadFilterNode = (master as any)._filterNode || master;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = isBass ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const peak = isBass ? 0.32 : 0.48;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + (isBass ? 0.14 : 0.04));
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(filter);

    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }, []);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    setIsPlaying(false);
  }, []);

  const scheduleNext = useCallback(() => {
    if (!enabledRef.current) {
      stop();
      return;
    }
    const melody = MELODIES[trackRef.current] || MELODIES.yildiz;
    const step = melody.notes[stepRef.current % melody.notes.length];
    stepRef.current = (stepRef.current + 1) % melody.notes.length;

    const durMs = Math.max(420, step.beats * melody.tempoMs);
    const durSec = durMs / 1000;

    playNote(step.freq, durSec * 1.35, false);
    if (step.bass) {
      playNote(step.bass, durSec * 2.2, true);
    }

    timerRef.current = window.setTimeout(scheduleNext, durMs);
  }, [playNote, stop]);

  const start = useCallback(async () => {
    if (!enabledRef.current) return;
    const ctx = ensureContext();
    const master = masterGainRef.current;
    if (!ctx || !master) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(Math.max(0.02, Math.min(0.45, volumeRef.current)), now, 0.25);

    if (timerRef.current === null) {
      setIsPlaying(true);
      scheduleNext();
    }
  }, [ensureContext, scheduleNext]);

  // Ses seviyesi değişince yumuşak geçiş yap
  useEffect(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (ctx && master && isPlaying) {
      master.gain.setTargetAtTime(Math.max(0.01, Math.min(0.45, volume)), ctx.currentTime, 0.15);
    }
  }, [volume, isPlaying]);

  // Kapatıldığında durdur
  useEffect(() => {
    if (!enabled && isPlaying) {
      stop();
    }
  }, [enabled, isPlaying, stop]);

  // Parça değiştiğinde baştan yumuşak başlat
  useEffect(() => {
    stepRef.current = 0;
  }, [trackId]);

  useEffect(() => {
    return () => {
      stop();
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, [stop]);

  return { isPlaying, start, stop };
}
