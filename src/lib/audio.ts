// Web Audio API Synthesizer for 8-bit Retro Sounds and Chip-tune Music

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  private bgmIntervalId: any = null;
  private currentTrack: 'none' | 'retro-wave' | 'space-orbit' = 'none';
  private sfxVolumeLevel: number = 0.5;
  private bgmVolumeLevel: number = 0.3;
  private isMuted: boolean = false;

  constructor() {
    // AudioContext is initialized lazily on first user interaction
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 1, this.ctx.currentTime);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.connect(this.masterGain);
      this.bgmGain.gain.setValueAtTime(this.bgmVolumeLevel, this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.sfxGain.gain.setValueAtTime(this.sfxVolumeLevel, this.ctx.currentTime);
    } catch (e) {
      console.warn("Web Audio API not supported:", e);
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    this.init();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
  }

  public setBGMVolume(volume: number) {
    this.bgmVolumeLevel = volume;
    this.init();
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
  }

  public setSFXVolume(volume: number) {
    this.sfxVolumeLevel = volume;
    this.init();
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
  }

  // Plays custom SFX using Web Audio synthesis
  public playSFX(type: 'blip' | 'select' | 'jump' | 'shoot' | 'hit' | 'gameover' | 'victory') {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    // Resume context if suspended (browser security)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(this.sfxGain);

    switch (type) {
      case 'blip': // Retro menu navigation
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now); // A4
        osc.frequency.setValueAtTime(880, now + 0.05); // A5
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;

      case 'select': // Menu select
        osc.type = 'square';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
        osc.frequency.setValueAtTime(1046.50, now + 0.24); // C6
        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
        break;

      case 'jump': // Retro jump sound
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.18);
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;

      case 'shoot': // Retro laser/pew pew
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(900, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);
        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
        break;

      case 'hit': // Retro explosion / hit sound
        // Generate noise-like sound using low square wave or fast pitch drop
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.25);
        
        // Add a secondary oscillator for more rumble/noise
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(90, now);
        subOsc.frequency.linearRampToValueAtTime(10, now + 0.3);
        
        subOsc.connect(subGain);
        subGain.connect(this.sfxGain);
        subGain.gain.setValueAtTime(0.25, now);
        subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        
        osc.start(now);
        subOsc.start(now);
        osc.stop(now + 0.25);
        subOsc.stop(now + 0.3);
        break;

      case 'gameover': // Melancholy descending chime
        osc.type = 'sine';
        const notes = [392.00, 349.23, 311.13, 261.63]; // G4, F4, Eb4, C4
        const duration = 0.15;
        gainNode.gain.setValueAtTime(0.2, now);
        
        notes.forEach((freq, idx) => {
          osc.frequency.setValueAtTime(freq, now + idx * duration);
        });
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.setValueAtTime(0.2, now + 0.4);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration * notes.length);
        
        osc.start(now);
        osc.stop(now + duration * notes.length);
        break;

      case 'victory': // Uplifting major chord arpeggio
        osc.type = 'square';
        const vicNotes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.00]; // C5 to C7
        const step = 0.08;
        
        vicNotes.forEach((freq, idx) => {
          osc.frequency.setValueAtTime(freq, now + idx * step);
        });
        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.setValueAtTime(0.12, now + step * (vicNotes.length - 2));
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + step * vicNotes.length + 0.3);
        
        osc.start(now);
        osc.stop(now + step * vicNotes.length + 0.3);
        break;
    }
  }

  // Synthesizes looping 8-bit synth tracks
  public startBGM(track: 'retro-wave' | 'space-orbit') {
    this.init();
    if (!this.ctx || !this.bgmGain) return;

    if (this.currentTrack === track) return;
    this.stopBGM();

    this.currentTrack = track;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    let tempo = 125; // BPM
    let melody: number[] = [];
    let bass: number[] = [];

    if (track === 'retro-wave') {
      tempo = 130;
      // High-energy 8-bit synthwave chord arpeggio
      // C minor, Eb major, G minor, F major chords
      melody = [
        261.63, 311.13, 392.00, 523.25, // Cm
        311.13, 392.00, 466.16, 622.25, // Eb
        392.00, 466.16, 587.33, 783.99, // Gm
        349.23, 440.00, 523.25, 698.46  // F
      ];
      bass = [
        130.81, 130.81, 130.81, 130.81, // C3
        155.56, 155.56, 155.56, 155.56, // Eb3
        196.00, 196.00, 196.00, 196.00, // G3
        174.61, 174.61, 174.61, 174.61  // F3
      ];
    } else if (track === 'space-orbit') {
      tempo = 110;
      // Cosmic spacelike slow arpeggio
      melody = [
        293.66, 349.23, 440.00, 587.33, // Dm
        329.63, 392.00, 493.88, 659.25, // Em
        349.23, 440.00, 523.25, 698.46, // F
        440.00, 554.37, 659.25, 880.00  // A maj
      ];
      bass = [
        146.83, 146.83, 146.83, 146.83, // D3
        164.81, 164.81, 164.81, 164.81, // E3
        174.61, 174.61, 174.61, 174.61, // F3
        220.00, 220.00, 220.00, 220.00  // A3
      ];
    }

    const stepTime = 60 / tempo / 2; // Eighth notes
    let currentStep = 0;

    const playSequenceStep = () => {
      if (!this.ctx || !this.bgmGain || this.isMuted) return;

      const now = this.ctx.currentTime;
      
      // Melody Oscillator
      const melOsc = this.ctx.createOscillator();
      const melGain = this.ctx.createGain();
      melOsc.connect(melGain);
      melGain.connect(this.bgmGain);

      // Bass Oscillator
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.connect(bassGain);
      bassGain.connect(this.bgmGain);

      // Play melody note
      const melodyFreq = melody[currentStep % melody.length];
      melOsc.type = 'triangle';
      melOsc.frequency.setValueAtTime(melodyFreq, now);
      
      // Fun dynamic filter sweep for space-orbit or classic synth pulse
      melGain.gain.setValueAtTime(0.08, now);
      melGain.gain.exponentialRampToValueAtTime(0.001, now + stepTime - 0.02);

      // Play bass note (every even step for pulsing feel)
      if (currentStep % 2 === 0) {
        const bassFreq = bass[Math.floor(currentStep / 2) % bass.length];
        bassOsc.type = 'square';
        bassOsc.frequency.setValueAtTime(bassFreq, now);
        
        bassGain.gain.setValueAtTime(0.12, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + stepTime * 2 - 0.05);
        
        bassOsc.start(now);
        bassOsc.stop(now + stepTime * 2 - 0.02);
      } else {
        bassOsc.disconnect();
        bassGain.disconnect();
      }

      melOsc.start(now);
      melOsc.stop(now + stepTime - 0.01);

      currentStep++;
    };

    // Sequencer interval
    this.bgmIntervalId = setInterval(playSequenceStep, stepTime * 1000);
  }

  public stopBGM() {
    if (this.bgmIntervalId) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
    this.currentTrack = 'none';
  }
}

// Single instance shared across screens
export const audio = new AudioManager();
