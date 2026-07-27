import * as THREE from 'three';

/**
 * Procedural spatial audio engine for Project Abyss.
 * All sounds are synthesized with the Web Audio API (no asset downloads).
 * Positional sources use PannerNode (HRTF) with the listener synced to the
 * Three.js camera every frame from SpatialAudio.tsx.
 */

export interface SpatialSource {
  panner: PannerNode;
  setPosition: (x: number, y: number, z: number) => void;
}

const VOLUME_KEY = 'abyss-audio-volume';
const MUTED_KEY = 'abyss-audio-muted';
const BASE_MASTER_GAIN = 0.9;

function loadStoredVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (raw === null) return 1;
    const v = parseFloat(raw);
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
  } catch {
    return 1;
  }
}

function loadStoredMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  whaleSource: SpatialSource | null = null;
  ventSources: SpatialSource[] = [];

  /** User volume preference, 0..1 (multiplied into the base master gain). */
  volume = loadStoredVolume();
  muted = loadStoredMuted();
  private listeners = new Set<() => void>();

  get initialized() {
    return this.ctx !== null;
  }

  /** Subscribe to volume/mute changes. Returns an unsubscribe function. */
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach(fn => fn());
  }

  private applyMasterGain() {
    if (!this.ctx || !this.master) return;
    const target = this.muted ? 0 : BASE_MASTER_GAIN * this.volume;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v));
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch { /* private mode — preference just won't persist */ }
    this.applyMasterGain();
    this.notify();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
    } catch { /* private mode — preference just won't persist */ }
    this.applyMasterGain();
    this.notify();
  }

  toggleMuted() {
    this.setMuted(!this.muted);
  }

  init() {
    if (this.ctx) return;
    const Ctor = window.AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctor();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : BASE_MASTER_GAIN * this.volume;
    this.master.connect(ctx.destination);

    this.startAmbientRumble();
    this.startEngineHum();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  private noiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** Deep layered underwater rumble: brown-ish noise through lowpass + slow LFO swell. */
  private startAmbientRumble() {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;

    // Two-stage lowpass for a deeper, smoother rumble than plain white noise
    const lp1 = ctx.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = 160;
    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 400;
    lp2.Q.value = 0.5;

    const gain = ctx.createGain();
    gain.gain.value = 0.06;

    // Slow swell LFO so the ocean "breathes"
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    src.connect(lp1);
    lp1.connect(lp2);
    lp2.connect(gain);
    gain.connect(this.master!);
    src.start();
    lfo.start();
  }

  /** Sub engine hum — two slightly detuned low sines. Pitch modulated for Doppler feel. */
  private startEngineHum() {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.gain.value = 0.02;

    this.humOsc = ctx.createOscillator();
    this.humOsc.type = 'sine';
    this.humOsc.frequency.value = 58;
    this.humOsc2 = ctx.createOscillator();
    this.humOsc2.type = 'triangle';
    this.humOsc2.frequency.value = 87.5; // near-fifth, slightly detuned

    const g2 = ctx.createGain();
    g2.gain.value = 0.35;

    this.humOsc.connect(gain);
    this.humOsc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.master!);
    this.humOsc.start();
    this.humOsc2.start();
  }

  /** Called each frame with camera speed (units/sec) for a subtle Doppler-like pitch shift. */
  setEngineSpeed(speed: number) {
    if (!this.ctx || !this.humOsc || !this.humOsc2) return;
    const t = this.ctx.currentTime;
    const shift = Math.min(speed * 0.15, 6); // cap at +6 Hz
    this.humOsc.frequency.setTargetAtTime(58 + shift, t, 0.15);
    this.humOsc2.frequency.setTargetAtTime(87.5 + shift * 1.5, t, 0.15);
  }

  private createPanner(refDistance: number, maxDistance: number, rolloff = 1): SpatialSource {
    const ctx = this.ctx!;
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = refDistance;
    panner.maxDistance = maxDistance;
    panner.rolloffFactor = rolloff;
    panner.connect(this.master!);
    const setPosition = (x: number, y: number, z: number) => {
      if ((panner.positionX as AudioParam | undefined)?.setTargetAtTime) {
        const t = ctx.currentTime;
        panner.positionX.setTargetAtTime(x, t, 0.05);
        panner.positionY.setTargetAtTime(y, t, 0.05);
        panner.positionZ.setTargetAtTime(z, t, 0.05);
      } else {
        (panner as any).setPosition(x, y, z);
      }
    };
    return { panner, setPosition };
  }

  updateListener(camera: THREE.Camera) {
    if (!this.ctx) return;
    const l = this.ctx.listener;
    const p = camera.position;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    const up = camera.up;
    if ((l.positionX as AudioParam | undefined)?.setTargetAtTime) {
      const t = this.ctx.currentTime;
      l.positionX.setTargetAtTime(p.x, t, 0.03);
      l.positionY.setTargetAtTime(p.y, t, 0.03);
      l.positionZ.setTargetAtTime(p.z, t, 0.03);
      l.forwardX.setTargetAtTime(fwd.x, t, 0.03);
      l.forwardY.setTargetAtTime(fwd.y, t, 0.03);
      l.forwardZ.setTargetAtTime(fwd.z, t, 0.03);
      l.upX.setTargetAtTime(up.x, t, 0.03);
      l.upY.setTargetAtTime(up.y, t, 0.03);
      l.upZ.setTargetAtTime(up.z, t, 0.03);
    } else {
      (l as any).setPosition(p.x, p.y, p.z);
      (l as any).setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
    }
  }

  ensureWhaleSource(): SpatialSource {
    if (!this.whaleSource) {
      this.whaleSource = this.createPanner(30, 600, 1);
    }
    return this.whaleSource;
  }

  /** Synthesized whale call: slow gliding sine with vibrato, ~4s. Routed through the whale panner. */
  playWhaleCall() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const source = this.ensureWhaleSource();
    const now = ctx.currentTime;
    const dur = 4;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + dur * 0.4);
    osc.frequency.exponentialRampToValueAtTime(70, now + dur);

    // Vibrato
    const vib = ctx.createOscillator();
    vib.frequency.value = 5;
    const vibGain = ctx.createGain();
    vibGain.gain.value = 6;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.5, now + 0.8);
    gain.gain.setValueAtTime(0.5, now + dur * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    // Soft lowpass to keep it muffled/underwater
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 800;

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(source.panner);
    osc.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.1);
    vib.stop(now + dur + 0.1);
  }

  /** Continuous bubbling from a vent position: bandpassed noise + random blips. */
  addVentSource(x: number, y: number, z: number): SpatialSource {
    const ctx = this.ctx!;
    const source = this.createPanner(8, 200, 1.4);
    source.setPosition(x, y, z);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.value = 0.5;

    // Burbling amplitude LFO
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 2.3;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.2;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(source.panner);
    src.start();
    lfo.start();

    this.ventSources.push(source);
    return source;
  }

  // ------------------------------------------------------------------
  // Region ambience: per-region synthesized layers crossfaded on travel
  // ------------------------------------------------------------------

  /** Per-region mix weights for each ambience layer (0..1). */
  private static REGION_LAYER_MIX: Record<string, { creaks: number; chimes: number; rumble: number }> = {
    'ship-graveyard': { creaks: 1.0, chimes: 0, rumble: 0.15 },
    'sunken-city': { creaks: 0.7, chimes: 0, rumble: 0.1 },
    'bioluminescent-zone': { creaks: 0, chimes: 1.0, rumble: 0 },
    'deep-trench': { creaks: 0, chimes: 0.35, rumble: 1.0 },
    'volcanic-area': { creaks: 0, chimes: 0, rumble: 0.6 },
    'kelp-forest': { creaks: 0, chimes: 0.2, rumble: 0 },
    'coral-reef': { creaks: 0, chimes: 0.15, rumble: 0 },
    'open-ocean': { creaks: 0, chimes: 0, rumble: 0 },
  };

  private regionLayers: {
    creaks: GainNode;
    chimes: GainNode;
    rumble: GainNode;
  } | null = null;
  private regionLowPower = false;
  private creakTimer: ReturnType<typeof setTimeout> | null = null;
  private chimeTimer: ReturnType<typeof setTimeout> | null = null;
  private creakTarget = 0;
  private chimeTarget = 0;

  /** Lazily build the three region layers (bus gains + continuous rumble source). */
  private ensureRegionLayers() {
    if (this.regionLayers || !this.ctx || !this.master) return;
    const ctx = this.ctx;

    const mkBus = () => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.master!);
      return g;
    };

    const creaks = mkBus();
    const chimes = mkBus();
    const rumble = mkBus();

    // Trench rumble: continuous very-low sine + heavily lowpassed noise with a slow swell
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 32;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.12;
    osc.connect(oscGain);
    oscGain.connect(rumble);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(4);
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 90;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.18;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain);
    lfoGain.connect(noiseGain.gain);
    noise.connect(lp);
    lp.connect(noiseGain);
    noiseGain.connect(rumble);
    osc.start();
    noise.start();
    lfo.start();

    this.regionLayers = { creaks, chimes, rumble };
    this.scheduleCreak();
    this.scheduleChime();
  }

  /** One metallic hull groan: detuned saws through a resonant bandpass with a slow pitch bend. */
  private playCreak() {
    if (!this.ctx || !this.regionLayers) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = 2 + Math.random() * 2.5;
    const base = 55 + Math.random() * 45;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = base * (4 + Math.random() * 4);
    bp.Q.value = 6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12 + Math.random() * 0.08, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const oscs: OscillatorNode[] = [];
    for (const detune of [0, 7 + Math.random() * 8]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base + detune, now);
      // Slow downward groan bend
      o.frequency.linearRampToValueAtTime((base + detune) * (0.82 + Math.random() * 0.1), now + dur);
      o.connect(bp);
      o.start(now);
      o.stop(now + dur + 0.1);
      oscs.push(o);
    }
    bp.connect(gain);
    gain.connect(this.regionLayers.creaks);
    setTimeout(() => {
      bp.disconnect();
      gain.disconnect();
    }, (dur + 0.3) * 1000);
  }

  /** One sparse bioluminescent chime: pentatonic sine ping with long shimmering decay. */
  private playChime() {
    if (!this.ctx || !this.regionLayers) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880]; // C major pentatonic (5th octave)
    const freq = scale[Math.floor(Math.random() * scale.length)] * (Math.random() < 0.3 ? 2 : 1);
    const dur = 3 + Math.random() * 2;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = freq * 2.01; // slightly off octave for shimmer beating
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08 + Math.random() * 0.05, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;

    osc.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(lp);
    lp.connect(this.regionLayers.chimes);
    osc.start(now);
    shimmer.start(now);
    osc.stop(now + dur + 0.1);
    shimmer.stop(now + dur + 0.1);
    setTimeout(() => {
      gain.disconnect();
      lp.disconnect();
    }, (dur + 0.3) * 1000);
  }

  /** Event schedulers: only synthesize when their layer is audible (saves CPU when inactive). */
  private scheduleCreak() {
    const base = this.regionLowPower ? 12000 : 7000;
    this.creakTimer = setTimeout(() => {
      if (this.creakTarget > 0.01) this.playCreak();
      this.scheduleCreak();
    }, base + Math.random() * 8000);
  }

  private scheduleChime() {
    const base = this.regionLowPower ? 7000 : 4000;
    this.chimeTimer = setTimeout(() => {
      if (this.chimeTarget > 0.01) this.playChime();
      this.scheduleChime();
    }, base + Math.random() * 6000);
  }

  /**
   * Crossfade region ambience layers toward the mix for the given region id.
   * Smooth (setTargetAtTime, ~2s time constant) so travel between regions never clicks.
   */
  setRegion(regionId: string, lowPower = false) {
    if (!this.ctx) return;
    this.regionLowPower = lowPower;
    this.ensureRegionLayers();
    if (!this.regionLayers) return;
    const mix =
      AudioEngine.REGION_LAYER_MIX[regionId] ?? { creaks: 0, chimes: 0, rumble: 0 };
    // Low-power devices get a slightly quieter, sparser mix
    const scale = lowPower ? 0.7 : 1;
    const t = this.ctx.currentTime;
    this.creakTarget = mix.creaks * scale;
    this.chimeTarget = mix.chimes * scale;
    this.regionLayers.creaks.gain.setTargetAtTime(mix.creaks * scale, t, 2);
    this.regionLayers.chimes.gain.setTargetAtTime(mix.chimes * scale, t, 2);
    this.regionLayers.rumble.gain.setTargetAtTime(mix.rumble * scale, t, 2);
  }

  /** Sonar ping with distinctive echo decay (feedback delay). Non-positional (comes from the sub itself). */
  playSonarPing() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(1050, now + 0.25);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    // Echo: feedback delay with lowpass in the loop for underwater decay
    const delay = ctx.createDelay(2);
    delay.delayTime.value = 0.45;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.45;
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 1200;

    osc.connect(gain);
    gain.connect(this.master);
    gain.connect(delay);
    delay.connect(echoLp);
    echoLp.connect(feedback);
    feedback.connect(delay);
    echoLp.connect(this.master);

    osc.start(now);
    osc.stop(now + 0.35);
    // Let the echo tail ring, then disconnect to avoid node buildup
    setTimeout(() => {
      delay.disconnect();
      feedback.disconnect();
      echoLp.disconnect();
      gain.disconnect();
    }, 4000);
  }
}

export const audioEngine = new AudioEngine();
