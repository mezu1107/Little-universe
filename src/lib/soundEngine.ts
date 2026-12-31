// Copyright-safe Web Audio romantic soundscape engine + HTMLAudioElement controller
// Supports uploaded MP3/audio tracks AND built-in synthesized romantic piano/ambient beds.
// Never blocks playback if audio is disallowed or fails.

import type { AudioTrackDoc } from '../types/universe.ts';
import { resolveMediaUrl } from './localMediaStore.ts';

class UniverseSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthTimer: number | null = null;
  private activeTrackId = '';
  private activeMode: 'none' | 'synth' | 'html' = 'none';
  private htmlAudio: HTMLAudioElement | null = null;
  private muted = false;
  private volume = 0.45;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.12);
    }
    if (this.htmlAudio) {
      this.htmlAudio.muted = muted;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.12);
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.volume;
    }
  }

  public stop() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
      } catch {
        // Ignore
      }
      this.htmlAudio = null;
    }
    this.activeMode = 'none';
    this.activeTrackId = '';
  }

  public async playTrack(track: AudioTrackDoc | null | undefined, volumeOverride?: number) {
    if (!track) {
      this.stop();
      return;
    }
    if (this.activeTrackId === track.id && this.activeMode !== 'none') {
      if (volumeOverride !== undefined) this.setVolume(volumeOverride);
      return;
    }
    this.stop();
    this.activeTrackId = track.id;
    const targetVol = volumeOverride !== undefined ? volumeOverride : track.volume;
    this.volume = Math.max(0, Math.min(1, targetVol));

    if (track.storageProvider === 'synthesized' || track.url.startsWith('synth://')) {
      this.startSynthPreset(track.url);
      return;
    }

    try {
      const resolvedUrl = await resolveMediaUrl(track.url);
      if (!resolvedUrl) return;
      const audio = new Audio(resolvedUrl);
      audio.loop = track.loop;
      audio.muted = this.muted;
      audio.volume = 0;
      if (track.startOffsetSec > 0) {
        audio.currentTime = track.startOffsetSec;
      }
      this.htmlAudio = audio;
      this.activeMode = 'html';
      await audio.play();
      // Gentle fade-in
      const fadeMs = Math.max(200, (track.fadeInSec || 1.2) * 1000);
      const start = performance.now();
      const step = () => {
        if (!this.htmlAudio || this.htmlAudio !== audio) return;
        const t = Math.min(1, (performance.now() - start) / fadeMs);
        audio.volume = t * this.volume;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } catch {
      // Never block playback if an external/local audio file fails
      this.activeMode = 'none';
    }
  }

  private startSynthPreset(presetUrl: string) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.activeMode = 'synth';
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, ctx.currentTime, 0.35);

    // Tender romantic chord progressions in F major / D minor (copyright-free procedural arpeggios)
    const chords =
      presetUrl.includes('horizon')
        ? [
            [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
            [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
            [233.08, 293.66, 349.23, 440.0], // Bbmaj7
            [196.0, 261.63, 329.63, 392.0], // C/G
          ]
        : presetUrl.includes('ambient')
        ? [
            [146.83, 220.0, 261.63, 329.63], // Dm7
            [174.61, 220.0, 261.63, 329.63], // Fmaj7
            [130.81, 196.0, 246.94, 329.63], // Cmaj7
            [116.54, 174.61, 220.0, 293.66], // Bbmaj7
          ]
        : [
            [220.0, 261.63, 329.63, 392.0], // Am7
            [174.61, 220.0, 261.63, 329.63], // Fmaj7
            [196.0, 246.94, 293.66, 392.0], // G6
            [261.63, 329.63, 392.0, 493.88], // Cmaj7
          ];

    const playNote = () => {
      if (!this.ctx || !this.masterGain || this.activeMode !== 'synth') return;
      const now = this.ctx.currentTime;
      const chordIdx = Math.floor(this.stepIdx / 4) % chords.length;
      const chord = chords[chordIdx];
      const noteFreq = chord[this.stepIdx % chord.length];
      const isWarmPad = presetUrl.includes('ambient');

      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = isWarmPad ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(noteFreq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isWarmPad ? 620 : 1200, now);

      const peak = isWarmPad ? 0.14 : 0.12;
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.exponentialRampToValueAtTime(peak, now + (isWarmPad ? 0.9 : 0.08));
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + (isWarmPad ? 4.4 : 2.8));

      osc.connect(filter);
      filter.connect(noteGain);
      noteGain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + (isWarmPad ? 4.6 : 3.0));

      // Gentle bass root on beat 0 of each chord
      if (this.stepIdx % 4 === 0) {
        const bass = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(chord[0] / 2, now);
        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.exponentialRampToValueAtTime(0.09, now + 0.3);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
        bass.connect(bassGain);
        bassGain.connect(this.masterGain);
        bass.start(now);
        bass.stop(now + 5.0);
      }

      this.stepIdx += 1;
    };

    playNote();
    const intervalMs = presetUrl.includes('ambient') ? 1900 : 1150;
    this.synthTimer = window.setInterval(playNote, intervalMs);
  }

  public playChime() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.035, now + idx * 0.06 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.1);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 1.2);
    });
  }

  public playSparkle() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      g.gain.setValueAtTime(0.0001, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.022, now + idx * 0.045 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.65);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.7);
    });
  }

  public playHeartbeat() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Soft double lub-dub low pulse
    [0, 0.22].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.16);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.18 : 0.12, now + offset + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    });
  }

  public playPaperOpen() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(0.9, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.045, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.35);
  }

  public playFireworkBurst() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Soft muffled pop + warm shimmer
    const length = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.28);
    this.playSparkle();
  }
}

export const soundEngine = new UniverseSoundEngine();
