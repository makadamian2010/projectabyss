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
