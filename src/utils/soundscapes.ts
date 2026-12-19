/**
 * Inans Web Audio Procedural Soundscape Synthesizer
 * 100% Client-side synthetic generative audio using AudioContext.
 * Zero external audio files or network requests required. Works entirely offline.
 */

export type SoundscapeId = 'theta_432' | 'forest_rain' | 'cosmic_drone' | 'hearth_embers';

export interface SoundscapePreset {
  id: SoundscapeId;
  name: string;
  tagline: string;
  iconName: string;
  color: string;
}

export const SOUNDSCAPE_PRESETS: SoundscapePreset[] = [
  {
    id: 'theta_432',
    name: '432 Hz Theta Wave',
    tagline: 'Harmonic frequency for deep focus, calm & meditation',
    iconName: 'Wind',
    color: 'from-amber-500 to-orange-500'
  },
  {
    id: 'forest_rain',
    name: 'Warm Summer Rain',
    tagline: 'Gentle raindrops & brownian noise frequency curtain',
    iconName: 'CloudRain',
    color: 'from-blue-500 to-cyan-500'
  },
  {
    id: 'cosmic_drone',
    name: 'Cosmic Starlight',
    tagline: 'Deep ambient celestial harmonic drones with subtle LFO',
    iconName: 'Sparkles',
    color: 'from-purple-500 to-indigo-500'
  },
  {
    id: 'hearth_embers',
    name: 'Hearthside Embers',
    tagline: 'Soothing warm hearth crackles & comforting room glow',
    iconName: 'Flame',
    color: 'from-rose-500 to-amber-600'
  }
];

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeId: SoundscapeId | null = null;
  private currentVolume: number = 0.45;
  private activeNodes: { stop?: () => void; disconnect: () => void }[] = [];
  private rainTimer: number | null = null;
  private emberTimer: number | null = null;
  private stopTimer: number | null = null;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.currentVolume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public getActiveTrack(): SoundscapeId | null {
    return this.activeId;
  }

  public isPlaying(): boolean {
    return this.activeId !== null;
  }

  public setVolume(vol: number) {
    this.currentVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.currentVolume;
  }

  private cleanupNodes(nodes: { stop?: () => void; disconnect: () => void }[]) {
    nodes.forEach(node => {
      try {
        if (node.stop) node.stop();
        node.disconnect();
      } catch {}
    });
  }

  public stop() {
    if (this.stopTimer) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.rainTimer) {
      window.clearInterval(this.rainTimer);
      this.rainTimer = null;
    }
    if (this.emberTimer) {
      window.clearInterval(this.emberTimer);
      this.emberTimer = null;
    }

    const nodesToStop = [...this.activeNodes];
    this.activeNodes = [];
    this.activeId = null;

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }

    if (nodesToStop.length > 0) {
      this.stopTimer = window.setTimeout(() => {
        this.stopTimer = null;
        this.cleanupNodes(nodesToStop);
      }, 150);
    }
  }

  public ensurePlaying(id: SoundscapeId) {
    if (this.activeId === id) {
      this.initContext();
      return;
    }
    this.startSoundscape(id);
  }

  public play(id: SoundscapeId) {
    if (this.activeId === id) {
      this.stop();
      return;
    }
    this.startSoundscape(id);
  }

  private startSoundscape(id: SoundscapeId) {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    if (this.stopTimer) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.rainTimer) {
      window.clearInterval(this.rainTimer);
      this.rainTimer = null;
    }
    if (this.emberTimer) {
      window.clearInterval(this.emberTimer);
      this.emberTimer = null;
    }
    if (this.activeNodes.length > 0) {
      const previousNodes = [...this.activeNodes];
      this.activeNodes = [];
      this.cleanupNodes(previousNodes);
    }

    this.activeId = id;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setValueAtTime(this.currentVolume, this.ctx.currentTime);

    switch (id) {
      case 'theta_432':
        this.startTheta432();
        break;
      case 'forest_rain':
        this.startForestRain();
        break;
      case 'cosmic_drone':
        this.startCosmicDrone();
        break;
      case 'hearth_embers':
        this.startHearthEmbers();
        break;
    }
  }

  /**
   * 432 Hz + 438 Hz binaural beat (6 Hz theta frequency)
   */
  private startTheta432() {
    if (!this.ctx || !this.masterGain) return;

    // Left Ear: 432 Hz
    const oscLeft = this.ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.setValueAtTime(432, this.ctx.currentTime);

    const pannerLeft = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pannerLeft) pannerLeft.pan.setValueAtTime(-0.8, this.ctx.currentTime);

    // Right Ear: 438 Hz (produces 6 Hz theta entrainment)
    const oscRight = this.ctx.createOscillator();
    oscRight.type = 'sine';
    oscRight.frequency.setValueAtTime(438, this.ctx.currentTime);

    const pannerRight = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pannerRight) pannerRight.pan.setValueAtTime(0.8, this.ctx.currentTime);

    // Subharmonic grounding drone: 108 Hz (432 / 4)
    const oscSub = this.ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(108, this.ctx.currentTime);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    oscSub.connect(subGain);

    const mainToneGain = this.ctx.createGain();
    mainToneGain.gain.setValueAtTime(0.22, this.ctx.currentTime);

    if (pannerLeft && pannerRight) {
      oscLeft.connect(pannerLeft);
      pannerLeft.connect(mainToneGain);

      oscRight.connect(pannerRight);
      pannerRight.connect(mainToneGain);
    } else {
      oscLeft.connect(mainToneGain);
      oscRight.connect(mainToneGain);
    }

    mainToneGain.connect(this.masterGain);
    subGain.connect(this.masterGain);

    oscLeft.start();
    oscRight.start();
    oscSub.start();

    this.activeNodes.push(
      { stop: () => oscLeft.stop(), disconnect: () => oscLeft.disconnect() },
      { stop: () => oscRight.stop(), disconnect: () => oscRight.disconnect() },
      { stop: () => oscSub.stop(), disconnect: () => oscSub.disconnect() }
    );
  }

  /**
   * Generative Pink/Brown Rain with randomized raindrop droplets
   */
  private startForestRain() {
    if (!this.ctx || !this.masterGain) return;

    // 1. Continuous filtered noise for gentle continuous rain background
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      output[i] = (b0 + b1 + b2) * 0.12;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, this.ctx.currentTime);

    const rainGain = this.ctx.createGain();
    rainGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    whiteNoise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(this.masterGain);

    whiteNoise.start();
    this.activeNodes.push({
      stop: () => whiteNoise.stop(),
      disconnect: () => whiteNoise.disconnect()
    });

    // 2. Randomized droplet micro-bursts
    this.rainTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.activeId !== 'forest_rain') return;
      const dropOsc = this.ctx.createOscillator();
      const dropGain = this.ctx.createGain();
      
      const startFreq = 800 + Math.random() * 1200;
      dropOsc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
      dropOsc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.08);

      dropGain.gain.setValueAtTime(0.04 + Math.random() * 0.05, this.ctx.currentTime);
      dropGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

      dropOsc.connect(dropGain);
      dropGain.connect(this.masterGain);

      dropOsc.start();
      dropOsc.stop(this.ctx.currentTime + 0.09);
    }, 180);
  }

  /**
   * Deep Cosmic Drone with undulating harmonic overtones and LFO
   */
  private startCosmicDrone() {
    if (!this.ctx || !this.masterGain) return;

    const freqs = [65.41, 98.00, 130.81, 196.00]; // C2, G2, C3, G3
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      // Subtle detune for shimmer
      osc.detune.setValueAtTime((Math.random() * 8) - 4, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12 / (idx + 1), this.ctx.currentTime);

      // Slow LFO for organic breath-like swell
      const lfo = this.ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.08 + idx * 0.03, this.ctx.currentTime);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(0.04, this.ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start();
      lfo.start();

      this.activeNodes.push(
        { stop: () => osc.stop(), disconnect: () => osc.disconnect() },
        { stop: () => lfo.stop(), disconnect: () => lfo.disconnect() }
      );
    });
  }

  /**
   * Warm Hearthside Fireplace with low rumble and crackle pops
   */
  private startHearthEmbers() {
    if (!this.ctx || !this.masterGain) return;

    // Warm low-frequency ambient bed (rumble)
    const rumbleOsc = this.ctx.createOscillator();
    rumbleOsc.type = 'triangle';
    rumbleOsc.frequency.setValueAtTime(55, this.ctx.currentTime);

    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(140, this.ctx.currentTime);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.25, this.ctx.currentTime);

    rumbleOsc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);

    rumbleOsc.start();
    this.activeNodes.push({
      stop: () => rumbleOsc.stop(),
      disconnect: () => rumbleOsc.disconnect()
    });

    // Randomized ember crackle micro-bursts
    this.emberTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || this.activeId !== 'hearth_embers') return;
      if (Math.random() > 0.45) return; // realistic irregular timing

      const crackleBuffer = this.ctx.createBuffer(1, 800, this.ctx.sampleRate);
      const data = crackleBuffer.getChannelData(0);
      for (let i = 0; i < 800; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 140);
      }

      const crackleSource = this.ctx.createBufferSource();
      crackleSource.buffer = crackleBuffer;

      const crackleFilter = this.ctx.createBiquadFilter();
      crackleFilter.type = 'highpass';
      crackleFilter.frequency.setValueAtTime(1200 + Math.random() * 800, this.ctx.currentTime);

      const crackleGain = this.ctx.createGain();
      crackleGain.gain.setValueAtTime(0.06 + Math.random() * 0.08, this.ctx.currentTime);

      crackleSource.connect(crackleFilter);
      crackleFilter.connect(crackleGain);
      crackleGain.connect(this.masterGain);

      crackleSource.start();
    }, 120);
  }
}

export const soundscapeEngine = new SoundscapeEngine();
