import * as THREE from 'three';

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.currentAmbient = null;
    this.musicNodes = [];
    this.ambientNodes = [];
    this.enabled = false;
    this.targetAmbient = 'meadow';
    this.musicInterval = null;
    this._musicOn = true;
    this._ambientOn = true;
  }

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.6;
      this.masterGain.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.masterGain);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.masterGain);
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.05;
      this.ambientGain.connect(this.masterGain);
      this.enabled = true;
      if(this._musicOn) this.startMusic();
      if(this._ambientOn) this.startAmbient(this.targetAmbient);
    } catch (e) { console.warn('فشل تهيئة الصوت:', e); }
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }

  setMusicEnabled(on) {
    this._musicOn = on;
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(on ? 0.25 : 0, this.ctx.currentTime, 0.5);
    if (on && this.musicInterval === null && this.enabled) this.startMusic();
    else if (!on && this.musicInterval) { clearInterval(this.musicInterval); this.musicInterval = null; }
  }

  setAmbientEnabled(on) {
    this._ambientOn = on;
    if (this.ambientGain) this.ambientGain.gain.setTargetAtTime(on ? 0.05 : 0, this.ctx.currentTime, 0.5);
    if (!on) this.stopAmbientNodes();
    else if (this.enabled && this.targetAmbient) this.startAmbient(this.targetAmbient);
  }

  startMusic() {
    if (!this.enabled || this.musicInterval) return;
    const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
    const melody = [0, 2, 4, 2, 3, 5, 4, 2, 0, 2, 4, 5, 4, 3, 2, 0];
    let step = 0;
    const noteDur = 0.5;
    const playNote = () => {
      if (!this.enabled) return;
      const freq = scale[melody[step % melody.length]];
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      const t = this.ctx.currentTime;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + noteDur * 0.9);
      osc.connect(g); g.connect(this.musicGain);
      osc.start(t); osc.stop(t + noteDur);
      if (step % 2 === 0) {
        const bass = this.ctx.createOscillator();
        bass.type = 'sine'; bass.frequency.value = freq / 2;
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.12, t + 0.08);
        bg.gain.exponentialRampToValueAtTime(0.001, t + noteDur * 1.8);
        bass.connect(bg); bg.connect(this.musicGain);
        bass.start(t); bass.stop(t + noteDur * 2);
      }
      step++;
    };
    playNote();
    this.musicInterval = setInterval(playNote, noteDur * 1000);
  }

  setAmbient(type) {
    if (this.targetAmbient === type || !this.enabled) return;
    this.targetAmbient = type;
    if(!this._ambientOn) return;
    const t = this.ctx.currentTime;
    this.ambientGain.gain.setTargetAtTime(0.001, t, 0.5);
    setTimeout(() => {
      this.stopAmbientNodes();
      this.startAmbient(type);
      this.ambientGain.gain.setTargetAtTime(0.05, this.ctx.currentTime, 0.5);
    }, 1000);
  }

  startAmbient(type) {
    if (!this.enabled) return;
    if (type === 'water' || type === 'lake') {
      const noise = this.makeNoise(2);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 600;
      noise.connect(filter); filter.connect(this.ambientGain);
      noise.start(); this.ambientNodes.push(noise);
    } else if (type === 'forest') {
      this.birdInterval = setInterval(() => { if (Math.random() > 0.3) this.chirp(); }, 900);
    } else if (type === 'town') {
      const noise = this.makeNoise(3);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 300;
      noise.connect(filter); filter.connect(this.ambientGain);
      noise.start(); this.ambientNodes.push(noise);
    } else {
      const noise = this.makeNoise(4);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 350;
      noise.connect(filter); filter.connect(this.ambientGain);
      noise.start(); this.ambientNodes.push(noise);
    }
  }

  stopAmbientNodes() {
    this.ambientNodes.forEach(n => { try { n.stop(); } catch(e){} });
    this.ambientNodes = [];
    if (this.birdInterval) { clearInterval(this.birdInterval); this.birdInterval = null; }
  }

  makeNoise(seconds) {
    const bufferSize = this.ctx.sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer; src.loop = true; return src;
  }

  chirp() {
    const osc = this.ctx.createOscillator(); osc.type = 'sine';
    const t = this.ctx.currentTime, base = 1800 + Math.random() * 800;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g); g.connect(this.ambientGain);
    osc.start(t); osc.stop(t + 0.22);
  }

  sfx(type) {
    if (!this.enabled) return;
    switch (type) {
      case 'jump': this.tone(440, 880, 0.15, 'square', 0.18); break;
      case 'ding': this.tone(880, 1320, 0.3, 'sine', 0.2); break;
      case 'hit': this.tone(180, 90, 0.15, 'square', 0.22); break;
      case 'bow': this.tone(200, 800, 0.12, 'triangle', 0.14); break;
      default: this.tone(440, 440, 0.1, 'sine', 0.1);
    }
  }

  tone(f1, f2, dur, type, vol) {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(); osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
}
