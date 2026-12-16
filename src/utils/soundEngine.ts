// Pure Web Audio API focus soundscape & gentle completion chime (zero external dependencies)

class FocusSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioNode | null = null;
  private gainNode: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startAmbient(mode: 'brown' | 'rain'): boolean {
    this.stopAmbient();
    const ctx = this.ensureContext();
    if (!ctx) return false;

    try {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === 'brown') {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          output[i] = lastOut * 3.2;
        } else {
          // Soft filtered pink-like rain hiss
          lastOut = 0.78 * lastOut + 0.22 * white;
          output[i] = lastOut * 0.9;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = mode === 'brown' ? 320 : 1100;

      const gain = ctx.createGain();
      gain.gain.value = mode === 'brown' ? 0.14 : 0.08;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.noiseNode = source;
      this.gainNode = gain;
      return true;
    } catch {
      return false;
    }
  }

  stopAmbient(): void {
    try {
      if (this.noiseNode && 'stop' in this.noiseNode && typeof (this.noiseNode as AudioBufferSourceNode).stop === 'function') {
        (this.noiseNode as AudioBufferSourceNode).stop();
      }
      this.noiseNode?.disconnect();
      this.gainNode?.disconnect();
    } catch {
      // ignore cleanup errors
    } finally {
      this.noiseNode = null;
      this.gainNode = null;
    }
  }

  playCompletionChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);

        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.7);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.75);
      });
    } catch {
      // ignore audio errors
    }
  }
}

export const soundEngine = new FocusSoundEngine();
