import React, { useState, useEffect } from 'react';
import { KeyBindings, AudioSettings, VideoSettings } from './types';
import { audio } from './lib/audio';
import MenuScreen from './components/MenuScreen';
import OptionsScreen from './components/OptionsScreen';
import GameScreen from './components/GameScreen';
import { Monitor, Volume2, ShieldAlert } from 'lucide-react';

const LOGO_URL = 'https://res.cloudinary.com/dsucg33fv/image/upload/v1782709347/logo_i8827v.png';

const DEFAULT_BINDINGS: KeyBindings = {
  left: { key: 'ArrowLeft', label: 'ArrowLeft' },
  right: { key: 'ArrowRight', label: 'ArrowRight' },
  jump: { key: 'Space', label: 'Space' },
  shoot: { key: 'KeyX', label: 'X' },
  pause: { key: 'Escape', label: 'Escape' }
};

const DEFAULT_AUDIO: AudioSettings = {
  bgmVolume: 0.25,
  sfxVolume: 0.4,
  muted: false,
  selectedTrack: 'retro-wave'
};

const DEFAULT_VIDEO: VideoSettings = {
  scanlines: true,
  crtCurvature: false,
  chromaticAberration: true,
  screenShake: true
};

export default function App() {
  const [screen, setScreen] = useState<'menu' | 'options' | 'game'>('menu');
  const [hasInteracted, setHasInteracted] = useState(false);

  // Load state from localStorage
  const [bindings, setBindings] = useState<KeyBindings>(() => {
    try {
      const saved = localStorage.getItem('arcade_bindings');
      return saved ? JSON.parse(saved) : DEFAULT_BINDINGS;
    } catch {
      return DEFAULT_BINDINGS;
    }
  });

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => {
    try {
      const saved = localStorage.getItem('arcade_audio');
      return saved ? JSON.parse(saved) : DEFAULT_AUDIO;
    } catch {
      return DEFAULT_AUDIO;
    }
  });

  const [videoSettings, setVideoSettings] = useState<VideoSettings>(() => {
    try {
      const saved = localStorage.getItem('arcade_video');
      return saved ? JSON.parse(saved) : DEFAULT_VIDEO;
    } catch {
      return DEFAULT_VIDEO;
    }
  });

  // Handle first interaction to resume AudioContext (browser security policy)
  useEffect(() => {
    const startAudioOnInteraction = () => {
      if (!hasInteracted) {
        setHasInteracted(true);
        
        // Initialize volume levels
        audio.setMute(audioSettings.muted);
        audio.setBGMVolume(audioSettings.bgmVolume);
        audio.setSFXVolume(audioSettings.sfxVolume);

        // Start BGM track
        if (audioSettings.selectedTrack !== 'none') {
          audio.startBGM(audioSettings.selectedTrack);
        }
      }
    };

    window.addEventListener('click', startAudioOnInteraction);
    window.addEventListener('keydown', startAudioOnInteraction);
    return () => {
      window.removeEventListener('click', startAudioOnInteraction);
      window.removeEventListener('keydown', startAudioOnInteraction);
    };
  }, [hasInteracted, audioSettings]);

  // Persist changes to localStorage
  const handleUpdateBindings = (newBindings: KeyBindings) => {
    setBindings(newBindings);
    localStorage.setItem('arcade_bindings', JSON.stringify(newBindings));
  };

  const handleUpdateAudio = (newAudio: AudioSettings) => {
    setAudioSettings(newAudio);
    localStorage.setItem('arcade_audio', JSON.stringify(newAudio));
  };

  const handleUpdateVideo = (newVideo: VideoSettings) => {
    setVideoSettings(newVideo);
    localStorage.setItem('arcade_video', JSON.stringify(newVideo));
  };

  const handleToggleMute = () => {
    const nextMute = !audioSettings.muted;
    const updated = { ...audioSettings, muted: nextMute };
    setAudioSettings(updated);
    localStorage.setItem('arcade_audio', JSON.stringify(updated));
    audio.setMute(nextMute);
    audio.playSFX('select');
  };

  return (
    <div 
      className="relative min-h-screen w-full bg-[#05050b] text-white flex flex-col justify-between overflow-x-hidden font-sans"
      id="root-launcher-container"
    >
      
      {/* 1. IMMERSIVE UI BACKGROUND ATMOSPHERE */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {/* Soft background glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-blue-900/25 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-900/25 rounded-full blur-[100px]" />
        
        {/* Radial blue dot pattern */}
        <div 
          className="absolute inset-0 opacity-15" 
          style={{
            backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)',
            backgroundSize: '40px 40px'
          }}
        />

        {/* Animated Perspective grid floor (Blue/Indigo cyberpunk style) */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-[30%] bg-[linear-gradient(rgba(59,130,246,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.04)_1px,transparent_1px)] bg-[size:45px_45px] border-t border-blue-500/10 origin-bottom [transform:perspective(500px)_rotateX(75deg)]" 
          style={{
            animation: 'gridScroll 16s linear infinite',
            backgroundPosition: '0 bottom'
          }}
        />
      </div>

      {/* SYSTEM HEADER BAR (Immersive UI element) */}
      <div className="z-10 w-full max-w-7xl mx-auto px-6 pt-6 flex justify-between items-start pointer-events-none select-none">
        <div className="flex flex-col">
          <span className="text-[10px] tracking-[0.3em] text-blue-400 font-bold uppercase animate-pulse">System Status: Optimal</span>
          <span className="text-[10px] tracking-[0.1em] text-gray-500 uppercase">Build v.4.0.2 - Stable</span>
        </div>
        <div className="text-right flex flex-col items-end">
          <div className="w-12 h-1 bg-blue-500 mb-1 shadow-[0_0_10px_rgba(59,130,246,0.6)]" />
          <span className="text-[10px] tracking-[0.2em] text-gray-400">SERVER: US-EAST-01</span>
        </div>
      </div>

      {/* 2. DYNAMIC SCREEN ROUTER SCREEN MANAGER */}
      {screen === 'menu' && (
        <MenuScreen 
          logoUrl={LOGO_URL}
          bindings={bindings}
          audioSettings={audioSettings}
          onStartGame={() => setScreen('game')}
          onOpenSettings={() => setScreen('options')}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'options' && (
        <OptionsScreen 
          logoUrl={LOGO_URL}
          bindings={bindings}
          audioSettings={audioSettings}
          videoSettings={videoSettings}
          onUpdateBindings={handleUpdateBindings}
          onUpdateAudio={handleUpdateAudio}
          onUpdateVideo={handleUpdateVideo}
          onBack={() => setScreen('menu')}
        />
      )}

      {screen === 'game' && (
        <GameScreen 
          bindings={bindings}
          videoSettings={videoSettings}
          onBackToMenu={() => setScreen('menu')}
          onOpenSettings={() => setScreen('options')}
        />
      )}

      {/* 3. RETRO TV POST-PROCESSING EFFECT FILTER OVERLAY */}
      {videoSettings.scanlines && (
        <div className="fixed inset-0 pointer-events-none z-50 bg-[linear-gradient(rgba(18,24,38,0)_97%,rgba(0,0,0,0.15)_97%)] bg-[size:100%_6px] mix-blend-overlay opacity-60" />
      )}

      {/* 4. IMMERSIVE SYSTEM FOOTER BAR */}
      <div className="z-10 w-full max-w-7xl mx-auto px-6 pb-6 pt-4 flex flex-col md:flex-row justify-between items-center gap-4 pointer-events-auto select-none border-t border-white/5 mt-4">
        <div className="flex items-center gap-6 flex-wrap justify-center">
          <div className="flex flex-col text-center md:text-left">
            <span className="text-[9px] text-gray-600 font-bold uppercase">Legal</span>
            <span className="text-[10px] text-gray-400">© 2026 Interactive Studio. All Rights Reserved.</span>
          </div>
          <div className="hidden md:block h-6 w-[1px] bg-white/10"></div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
            <span className="text-[10px] text-gray-400 uppercase tracking-widest">Data Connection Secure</span>
          </div>
        </div>
        
        <div className="flex gap-6 text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase">
          <span className="hover:text-blue-400 transition-colors cursor-pointer">Privacy</span>
          <span className="hover:text-blue-400 transition-colors cursor-pointer">Community</span>
          <span className="hover:text-blue-400 transition-colors cursor-pointer">Support</span>
        </div>
      </div>

      {/* Tiny audio instruction helper badge when user hasn't clicked yet */}
      {!hasInteracted && (
        <div className="fixed bottom-16 right-4 flex items-center gap-2 px-3 py-1.5 bg-blue-500/20 border border-blue-500/30 rounded-lg text-[10px] font-mono text-blue-400 uppercase tracking-wider animate-bounce z-40 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
          <Volume2 className="w-3.5 h-3.5 text-blue-400" />
          <span>Click anywhere to start sound synth</span>
        </div>
      )}

      {/* Keyframe animation support */}
      <style>{`
        @keyframes gridScroll {
          0% {
            background-position: 0 0;
          }
          100% {
            background-position: 0 720px;
          }
        }
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>

    </div>
  );
}
