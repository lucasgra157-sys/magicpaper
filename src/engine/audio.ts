// Procedural Web Audio API synthesizer for kids paper-craft SFX & soft melody.
// Routes both to live speakers and to a MediaStreamAudioDestinationNode for video export!

const PENTATONIC_SCALE = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
  1174.66,// D6
  1318.51,// E6
];

// Gentle cheerful kalimba loop notes (frequencies in Hz, 0 = rest)
const MELODY_PATTERN = [
  523.25, 659.25, 783.99, 659.25,
  880.0, 783.99, 659.25, 587.33,
  523.25, 587.33, 659.25, 783.99,
  659.25, 587.33, 523.25, 0,
];

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;

      this.streamDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getExportAudioTrack(connectSpeakers = true): MediaStreamTrack | null {
    this.ensureContext();
    if (!this.ctx || !this.masterGain || !this.streamDest) return null;

    if (!connectSpeakers) {
      try {
        this.masterGain.disconnect(this.ctx.destination);
      } catch {
        // already disconnected
      }
    } else {
      try {
        this.masterGain.connect(this.ctx.destination);
      } catch {
        // already connected
      }
    }
    return this.streamDest.stream.getAudioTracks()[0] ?? null;
  }

  public restoreSpeakers(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      this.masterGain.connect(this.ctx.destination);
    } catch {
      // ignore
    }
  }

  public playPaperWhoosh(whenOffsetSec = 0): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime + whenOffsetSec;
    const duration = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + duration);
  }

  public playPieceLandPop(index: number, whenOffsetSec = 0): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime + whenOffsetSec;
    const freq = PENTATONIC_SCALE[index % PENTATONIC_SCALE.length];

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.04);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.05, now);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    harmonic.connect(harmGain);
    gain.connect(this.masterGain);
    harmGain.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.25);
    harmonic.stop(now + 0.15);
  }

  public playLetterChime(index: number, whenOffsetSec = 0): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime + whenOffsetSec;
    const freq = PENTATONIC_SCALE[(index + 2) % PENTATONIC_SCALE.length] * 1.5;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playCompleteFanfare(whenOffsetSec = 0): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const ctx = this.ensureContext();
      if (!this.masterGain) return;
      const now = ctx.currentTime + whenOffsetSec + idx * 0.09;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  public playMelodyNote(freq: number, volume: number, whenOffsetSec = 0): void {
    if (freq <= 0) return;
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime + whenOffsetSec;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.5, now); // Warm octave lower kalimba

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public startBackgroundMusic(volume: number): void {
    this.stopBackgroundMusic();
    this.ensureContext();
    this.musicStep = 0;

    const tick = () => {
      const freq = MELODY_PATTERN[this.musicStep % MELODY_PATTERN.length];
      this.playMelodyNote(freq, volume, 0);
      this.musicStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 440);
  }

  public stopBackgroundMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const studioAudio = new StudioAudioEngine();
