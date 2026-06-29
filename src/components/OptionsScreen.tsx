import React, { useState, useEffect } from 'react';
import { KeyBindings, AudioSettings, VideoSettings } from '../types';
import { audio } from '../lib/audio';
import { 
  Volume2, VolumeX, Keyboard, Monitor, RotateCcw, ArrowLeft, Check, Sparkles
} from 'lucide-react';

interface OptionsScreenProps {
  logoUrl: string;
  bindings: KeyBindings;
  audioSettings: AudioSettings;
  videoSettings: VideoSettings;
  onUpdateBindings: (bindings: KeyBindings) => void;
  onUpdateAudio: (audio: AudioSettings) => void;
  onUpdateVideo: (video: VideoSettings) => void;
  onBack: () => void;
}

export default function OptionsScreen({
  logoUrl,
  bindings,
  audioSettings,
  videoSettings,
  onUpdateBindings,
  onUpdateAudio,
  onUpdateVideo,
  onBack
}: OptionsScreenProps) {
  const [rebindingAction, setRebindingAction] = useState<keyof KeyBindings | null>(null);
  const [activeTab, setActiveTab] = useState<'controls' | 'audio' | 'video'>('controls');

  // Listen to keypresses during rebinding
  useEffect(() => {
    if (!rebindingAction) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Avoid binding Escape unless it is the Pause key
      if (e.key === 'Escape' && rebindingAction !== 'pause') {
        setRebindingAction(null);
        audio.playSFX('blip');
        return;
      }

      const keyLabel = e.key === ' ' ? 'Space' : e.key;
      const newBindings = {
        ...bindings,
        [rebindingAction]: {
          key: e.code,
          label: keyLabel.charAt(0).toUpperCase() + keyLabel.slice(1)
        }
      };

      onUpdateBindings(newBindings);
      setRebindingAction(null);
      audio.playSFX('select');
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [rebindingAction, bindings, onUpdateBindings]);

  const handleBgmVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    const newAudio = { ...audioSettings, bgmVolume: vol };
    onUpdateAudio(newAudio);
    audio.setBGMVolume(vol);
  };

  const handleSfxVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    const newAudio = { ...audioSettings, sfxVolume: vol };
    onUpdateAudio(newAudio);
    audio.setSFXVolume(vol);
    // Play sound sample so user hears changes
    audio.playSFX('blip');
  };

  const handleTrackChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const track = e.target.value as any;
    const newAudio = { ...audioSettings, selectedTrack: track };
    onUpdateAudio(newAudio);
    if (track === 'none') {
      audio.stopBGM();
    } else {
      audio.startBGM(track);
    }
    audio.playSFX('select');
  };

  const toggleMuted = () => {
    const newMute = !audioSettings.muted;
    const newAudio = { ...audioSettings, muted: newMute };
    onUpdateAudio(newAudio);
    audio.setMute(newMute);
    audio.playSFX('select');
  };

  const resetToDefault = () => {
    // Default Key Bindings
    const defaultBindings: KeyBindings = {
      left: { key: 'ArrowLeft', label: 'ArrowLeft' },
      right: { key: 'ArrowRight', label: 'ArrowRight' },
      jump: { key: 'Space', label: 'Space' },
      shoot: { key: 'KeyX', label: 'X' },
      pause: { key: 'Escape', label: 'Escape' }
    };
    onUpdateBindings(defaultBindings);

    // Default Audio Settings
    const defaultAudio: AudioSettings = {
      bgmVolume: 0.3,
      sfxVolume: 0.5,
      muted: false,
      selectedTrack: 'retro-wave'
    };
    onUpdateAudio(defaultAudio);
    audio.setBGMVolume(0.3);
    audio.setSFXVolume(0.5);
    audio.setMute(false);
    audio.startBGM('retro-wave');

    // Default Video Settings
    const defaultVideo: VideoSettings = {
      scanlines: true,
      crtCurvature: false,
      chromaticAberration: true,
      screenShake: true
    };
    onUpdateVideo(defaultVideo);

    audio.playSFX('victory');
  };

  const menuButtonClass = (isActive: boolean) => `
    flex items-center gap-2 px-6 py-3 rounded-lg font-mono text-xs uppercase tracking-wider transition-all duration-200 border
    ${isActive 
      ? 'bg-blue-600 border-blue-400 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)] scale-105' 
      : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-blue-500/50'
    }
  `;

  return (
    <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center py-6 px-4 z-10 select-none">
      
      {/* Tiny top row back button */}
      <div className="w-full flex justify-start mb-4">
        <button 
          onClick={() => { audio.playSFX('blip'); onBack(); }}
          className="flex items-center gap-2 font-mono text-xs text-gray-400 hover:text-blue-400 transition-colors uppercase py-2 px-3 bg-white/5 border border-white/10 rounded-lg"
          id="btn-options-back"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu</span>
        </button>
      </div>

      {/* Mini Header / Logo */}
      <div className="flex items-center gap-4 mb-6">
        <img 
          src={logoUrl} 
          alt="Game Logo" 
          className="h-10 md:h-12 w-auto object-contain filter drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
          referrerPolicy="no-referrer"
        />
        <h1 className="text-xl md:text-2xl font-black font-sans uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-blue-500">
          OPTIONS
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 w-full justify-center md:flex-row flex-col max-w-lg">
        <button 
          onClick={() => { audio.playSFX('blip'); setActiveTab('controls'); }}
          className={menuButtonClass(activeTab === 'controls')}
          id="tab-controls"
        >
          <Keyboard className="w-4 h-4" />
          Controls / Buttons
        </button>
        <button 
          onClick={() => { audio.playSFX('blip'); setActiveTab('audio'); }}
          className={menuButtonClass(activeTab === 'audio')}
          id="tab-audio"
        >
          <Volume2 className="w-4 h-4" />
          Audio Synth
        </button>
        <button 
          onClick={() => { audio.playSFX('blip'); setActiveTab('video'); }}
          className={menuButtonClass(activeTab === 'video')}
          id="tab-video"
        >
          <Monitor className="w-4 h-4" />
          Display / Screen
        </button>
      </div>

      {/* Options Panel */}
      <div className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl backdrop-blur-md relative overflow-hidden min-h-[400px] flex flex-col justify-between">
        
        {/* Subtle visual grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

        <div className="relative z-10 flex-1">
          {/* 1. CONTROLS CONFIG */}
          {activeTab === 'controls' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1 mb-4">
                <h3 className="text-blue-400 font-mono text-base uppercase tracking-wider flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-blue-400" />
                  Key Bindings Customizer
                </h3>
                <p className="text-xs text-gray-400 font-mono">
                  Click on an action button to change its keyboard mapping.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(Object.keys(bindings) as Array<keyof KeyBindings>).map((action) => {
                  const binding = bindings[action];
                  const isRebinding = rebindingAction === action;

                  // Human readable names
                  const actionNames: Record<keyof KeyBindings, string> = {
                    left: 'Move Left',
                    right: 'Move Right',
                    jump: 'Jump / Lift',
                    shoot: 'Attack / Laser',
                    pause: 'Pause Game'
                  };

                  return (
                    <div 
                      key={action}
                      className="flex items-center justify-between p-4 bg-black/40 border border-white/5 hover:border-blue-500/30 rounded-xl transition-all"
                    >
                      <span className="font-mono text-sm text-gray-300 font-medium uppercase tracking-wide">
                        {actionNames[action]}
                      </span>
                      <button
                        onClick={() => {
                          audio.playSFX('blip');
                          setRebindingAction(action);
                        }}
                        disabled={rebindingAction !== null}
                        className={`min-w-[120px] px-3 py-2 rounded-lg font-mono text-xs uppercase tracking-wider transition-all border
                          ${isRebinding 
                            ? 'bg-blue-600 text-white border-blue-400 animate-pulse font-bold' 
                            : 'bg-white/5 text-blue-400 border-blue-500/30 hover:border-blue-400 hover:bg-white/10'
                          }
                          disabled:opacity-50
                        `}
                        id={`btn-rebind-${action}`}
                      >
                        {isRebinding ? 'Press Key...' : binding.label}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Touch Helper Option */}
              <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-blue-400 shrink-0 animate-pulse" />
                <div className="font-mono text-xs text-gray-400 leading-relaxed">
                  <span className="text-blue-300 font-semibold uppercase block mb-1">On-Screen Controls Active</span>
                  The game automatically displays responsive tactile virtual action keys on mobile touch screens! Use the analog stick or custom buttons.
                </div>
              </div>
            </div>
          )}

          {/* 2. AUDIO SYNTH CONFIG */}
          {activeTab === 'audio' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1 mb-4">
                <h3 className="text-blue-400 font-mono text-base uppercase tracking-wider flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-blue-400" />
                  Web Audio Synthesizer Controls
                </h3>
                <p className="text-xs text-gray-400 font-mono">
                  Fully client-side sound rendering. No static music files, purely procedural oscillators!
                </p>
              </div>

              <div className="space-y-6 max-w-xl">
                {/* Volume Sliders */}
                <div className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between font-mono text-xs text-gray-300 uppercase">
                      <span>Synth Music Volume</span>
                      <span className="text-blue-400 font-bold">{Math.round(audioSettings.bgmVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="0.8" 
                      step="0.05"
                      value={audioSettings.bgmVolume}
                      onChange={handleBgmVolumeChange}
                      className="w-full accent-blue-500 h-2 bg-black/50 rounded-lg appearance-none cursor-pointer border border-white/10"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between font-mono text-xs text-gray-300 uppercase">
                      <span>Sound Effects (SFX) Volume</span>
                      <span className="text-blue-400 font-bold">{Math.round(audioSettings.sfxVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1.0" 
                      step="0.05"
                      value={audioSettings.sfxVolume}
                      onChange={handleSfxVolumeChange}
                      className="w-full accent-blue-500 h-2 bg-black/50 rounded-lg appearance-none cursor-pointer border border-white/10"
                    />
                  </div>
                </div>

                <hr className="border-white/10" />

                {/* Audio Track & Mute */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="font-mono text-xs text-gray-400 uppercase tracking-wider">Select Synth Track</label>
                    <select
                      value={audioSettings.selectedTrack}
                      onChange={handleTrackChange}
                      className="bg-black/50 border border-white/10 hover:border-blue-400/50 text-gray-200 font-mono text-sm rounded-lg p-2.5 outline-none cursor-pointer focus:border-blue-500 transition-colors"
                    >
                      <option value="none">No Music (SFX Only)</option>
                      <option value="retro-wave">Retro Wave (C-Minor Chiptune)</option>
                      <option value="space-orbit">Space Orbit (Chill Arpeggio)</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end">
                    <button
                      onClick={toggleMuted}
                      className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-mono text-xs uppercase tracking-wider border transition-all
                        ${audioSettings.muted
                          ? 'bg-red-950/40 border-red-800 text-red-400 hover:bg-red-900/40'
                          : 'bg-white/5 border-white/10 text-gray-300 hover:border-white/20'
                        }
                      `}
                      id="btn-toggle-mute"
                    >
                      {audioSettings.muted ? (
                        <>
                          <VolumeX className="w-4 h-4 text-red-400 animate-pulse" />
                          <span>Sound Muted</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-blue-400" />
                          <span>Sound Unmuted</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. VIDEO / DISPLAY CONFIG */}
          {activeTab === 'video' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-1 mb-4">
                <h3 className="text-blue-400 font-mono text-base uppercase tracking-wider flex items-center gap-2">
                  <Monitor className="w-5 h-5 text-blue-400" />
                  Retro CRT Screen Settings
                </h3>
                <p className="text-xs text-gray-400 font-mono">
                  Toggle dynamic layout filters and post-processing styles.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                {/* Scanlines */}
                <button
                  onClick={() => {
                    onUpdateVideo({ ...videoSettings, scanlines: !videoSettings.scanlines });
                    audio.playSFX('blip');
                  }}
                  className={`flex items-center justify-between p-4 bg-black/40 border rounded-xl transition-all text-left
                    ${videoSettings.scanlines ? 'border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)]' : 'border-white/5 text-gray-400 hover:border-white/15'}
                  `}
                >
                  <div className="font-mono">
                    <div className="text-sm uppercase tracking-wide font-semibold">Scanlines Overlay</div>
                    <div className="text-[10px] text-gray-500 mt-1">Render arcade monitor lines</div>
                  </div>
                  {videoSettings.scanlines && <Check className="w-5 h-5 text-blue-400 shrink-0" />}
                </button>

                {/* Chromatic Aberration */}
                <button
                  onClick={() => {
                    onUpdateVideo({ ...videoSettings, chromaticAberration: !videoSettings.chromaticAberration });
                    audio.playSFX('blip');
                  }}
                  className={`flex items-center justify-between p-4 bg-black/40 border rounded-xl transition-all text-left
                    ${videoSettings.chromaticAberration ? 'border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)]' : 'border-white/5 text-gray-400 hover:border-white/15'}
                  `}
                >
                  <div className="font-mono">
                    <div className="text-sm uppercase tracking-wide font-semibold">CRT Distortion</div>
                    <div className="text-[10px] text-gray-500 mt-1">Slight color offset aesthetic</div>
                  </div>
                  {videoSettings.chromaticAberration && <Check className="w-5 h-5 text-blue-400 shrink-0" />}
                </button>

                {/* Screen Shake */}
                <button
                  onClick={() => {
                    onUpdateVideo({ ...videoSettings, screenShake: !videoSettings.screenShake });
                    audio.playSFX('blip');
                  }}
                  className={`flex items-center justify-between p-4 bg-black/40 border rounded-xl transition-all text-left
                    ${videoSettings.screenShake ? 'border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)]' : 'border-white/5 text-gray-400 hover:border-white/15'}
                  `}
                >
                  <div className="font-mono">
                    <div className="text-sm uppercase tracking-wide font-semibold">Screen Shake Effects</div>
                    <div className="text-[10px] text-gray-500 mt-1">Tactile vibration on events</div>
                  </div>
                  {videoSettings.screenShake && <Check className="w-5 h-5 text-blue-400 shrink-0" />}
                </button>

                {/* CRT Curvature */}
                <button
                  onClick={() => {
                    onUpdateVideo({ ...videoSettings, crtCurvature: !videoSettings.crtCurvature });
                    audio.playSFX('blip');
                  }}
                  className={`flex items-center justify-between p-4 bg-black/40 border rounded-xl transition-all text-left
                    ${videoSettings.crtCurvature ? 'border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.1)]' : 'border-white/5 text-gray-400 hover:border-white/15'}
                  `}
                >
                  <div className="font-mono">
                    <div className="text-sm uppercase tracking-wide font-semibold">Curved Glass Screen</div>
                    <div className="text-[10px] text-gray-500 mt-1">Retro glass curvature filter</div>
                  </div>
                  {videoSettings.crtCurvature && <Check className="w-5 h-5 text-blue-400 shrink-0" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Global Reset Settings Footer */}
        <div className="border-t border-white/5 pt-6 mt-8 flex flex-col sm:flex-row justify-between items-center gap-4 relative z-10">
          <button
            onClick={resetToDefault}
            className="flex items-center gap-2 px-4 py-2 font-mono text-xs text-gray-400 hover:text-red-400 transition-colors uppercase bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg"
            id="btn-reset-options"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Settings to Default</span>
          </button>

          <button
            onClick={() => {
              audio.playSFX('select');
              onBack();
            }}
            className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all transform hover:scale-105"
            id="btn-options-save-back"
          >
            Apply & Save
          </button>
        </div>

      </div>

      {/* Retro instructions */}
      <div className="mt-4 font-mono text-[10px] text-gray-500 text-center uppercase tracking-widest">
        Configuration is saved locally in your viewport sandbox.
      </div>

    </div>
  );
}
