import React, { useState, useEffect } from 'react';
import { KeyBindings, AudioSettings } from '../types';
import { audio } from '../lib/audio';
import { 
  Play, Settings, Trophy, Volume2, VolumeX, Keyboard, ChevronRight, Sparkles, HelpCircle
} from 'lucide-react';

interface MenuScreenProps {
  logoUrl: string;
  bindings: KeyBindings;
  audioSettings: AudioSettings;
  onStartGame: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export default function MenuScreen({
  logoUrl,
  bindings,
  audioSettings,
  onStartGame,
  onOpenSettings,
  onToggleMute
}: MenuScreenProps) {
  const [highScore, setHighScore] = useState(1000);
  const [isHoveredPlay, setIsHoveredPlay] = useState(false);
  const [isHoveredSettings, setIsHoveredSettings] = useState(false);

  useEffect(() => {
    const score = Number(localStorage.getItem('arcade_highscore') || '1000');
    setHighScore(score);
  }, []);

  const handlePlayClick = () => {
    audio.playSFX('select');
    onStartGame();
  };

  const handleSettingsClick = () => {
    audio.playSFX('select');
    onOpenSettings();
  };

  const playHoverSound = () => {
    audio.playSFX('blip');
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center py-6 px-4 z-10 select-none">
      
      {/* Top Banner stats overlay */}
      <div className="w-full flex justify-between items-center bg-white/5 border border-white/10 rounded-xl px-4 py-3 backdrop-blur-md mb-8">
        <div className="flex items-center gap-2 font-mono text-xs text-blue-400">
          <Trophy className="w-4 h-4 text-blue-400 animate-pulse" />
          <span className="text-gray-400 uppercase">SYSTEM BEST RECORD:</span>
          <span className="text-white font-black tracking-wider">{highScore} PTS</span>
        </div>

        <button 
          onClick={onToggleMute}
          className="p-1.5 hover:bg-white/5 border border-transparent hover:border-white/10 rounded-lg transition-all"
          title={audioSettings.muted ? "Unmute Audio" : "Mute Audio"}
          id="btn-quick-mute"
        >
          {audioSettings.muted ? (
            <VolumeX className="w-4.5 h-4.5 text-red-400" />
          ) : (
            <Volume2 className="w-4.5 h-4.5 text-blue-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* Main content grid area */}
      <div className="w-full flex flex-col items-center justify-center">
        
        {/* Logo Area */}
        <div className="mb-10 relative">
          <img 
            src={logoUrl} 
            alt="Game Logo" 
            className="h-32 md:h-44 w-auto object-contain drop-shadow-[0_0_30px_rgba(59,130,246,0.35)] transform hover:scale-[1.01] transition-transform duration-300"
            referrerPolicy="no-referrer"
            id="launcher-logo"
          />
          <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-48 h-[1px] bg-gradient-to-r from-transparent via-blue-500 to-transparent"></div>
        </div>

        {/* Dynamic game status alert subtitle */}
        <p className="font-mono text-[10px] md:text-xs text-gray-500 uppercase tracking-[0.3em] mb-12 animate-pulse text-center">
          SYS STATUS: READY // PRESS START RUN TO DEPLOY EXPLORER
        </p>

        {/* Split Menu & Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center w-full px-2 md:px-12">
          
          {/* Left Column: Main Menu Navigation */}
          <div className="col-span-1 md:col-span-5 flex flex-col gap-4 w-full">
            
            <button 
              onClick={handlePlayClick}
              onMouseEnter={playHoverSound}
              className="group text-left cursor-pointer py-4 px-6 border-l-4 border-blue-500 bg-blue-500/10 hover:bg-blue-500/20 transition-all flex justify-between items-center"
              id="btn-play-game"
            >
              <span className="text-2xl font-black tracking-tighter italic uppercase text-white group-hover:translate-x-1 transition-transform">
                Start Run
              </span>
              <ChevronRight className="w-5 h-5 text-blue-400 group-hover:translate-x-1 transition-transform" />
            </button>

            <button 
              onClick={handleSettingsClick}
              onMouseEnter={playHoverSound}
              className="group text-left cursor-pointer py-4 px-6 border-l-4 border-white/20 hover:border-blue-400 hover:bg-white/5 transition-all flex justify-between items-center text-gray-400 hover:text-white"
              id="btn-options-menu"
            >
              <span className="text-2xl font-black tracking-tighter italic uppercase group-hover:translate-x-1 transition-transform">
                Configure
              </span>
              <Settings className="w-5 h-5 text-gray-500 group-hover:text-blue-400 group-hover:rotate-45 transition-all" />
            </button>

            <button 
              onClick={() => { audio.playSFX('select'); onToggleMute(); }}
              onMouseEnter={playHoverSound}
              className="group text-left cursor-pointer py-4 px-6 border-l-4 border-white/20 hover:border-blue-400 hover:bg-white/5 transition-all flex justify-between items-center text-gray-400 hover:text-white"
              id="btn-sound-toggle"
            >
              <span className="text-2xl font-black tracking-tighter italic uppercase group-hover:translate-x-1 transition-transform">
                {audioSettings.muted ? 'Unmute Audio' : 'Mute Audio'}
              </span>
              {audioSettings.muted ? (
                <VolumeX className="w-5 h-5 text-red-500" />
              ) : (
                <Volume2 className="w-5 h-5 text-green-500 animate-pulse" />
              )}
            </button>
            
          </div>

          {/* Vertical Divider (Hidden on mobile) */}
          <div className="hidden md:flex col-span-1 justify-center h-full">
            <div className="w-[1px] h-64 bg-white/10"></div>
          </div>

          {/* Right Column: Options Panel (Active Control Layout Configuration) */}
          <div className="col-span-1 md:col-span-6 bg-white/5 backdrop-blur-md rounded-xl p-6 md:p-8 border border-white/10 shadow-2xl w-full">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs tracking-[0.2em] font-bold text-blue-400 uppercase flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-blue-400" />
                Control Layout Config
              </h3>
              <div className="flex gap-2 font-mono text-[9px] font-bold">
                <div className="px-2 py-0.5 bg-blue-500 text-white rounded">ACTIVE</div>
                <div className="px-2 py-0.5 bg-white/10 text-gray-400 rounded">KBM</div>
              </div>
            </div>

            {/* Active mappings representation */}
            <div className="grid grid-cols-2 gap-3.5">
              
              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-lg">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-mono">Move Left</span>
                <span className="min-w-8 h-8 px-2 flex items-center justify-center bg-blue-600 rounded text-xs font-mono font-bold uppercase shadow-[0_0_10px_rgba(37,99,235,0.4)] text-white">
                  {bindings.left.label}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-lg">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-mono">Move Right</span>
                <span className="min-w-8 h-8 px-2 flex items-center justify-center bg-blue-600 rounded text-xs font-mono font-bold uppercase shadow-[0_0_10px_rgba(37,99,235,0.4)] text-white">
                  {bindings.right.label}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-lg">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-mono">Jump / Lift</span>
                <span className="min-w-8 h-8 px-2 flex items-center justify-center bg-blue-600 rounded text-xs font-mono font-bold uppercase shadow-[0_0_10px_rgba(37,99,235,0.4)] text-white">
                  {bindings.jump.label}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-lg">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-mono">Laser Attack</span>
                <span className="min-w-8 h-8 px-2 flex items-center justify-center bg-blue-600 rounded text-xs font-mono font-bold uppercase shadow-[0_0_10px_rgba(37,99,235,0.4)] text-white">
                  {bindings.shoot.label}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-black/40 border border-white/5 rounded-lg col-span-2">
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-mono">Pause System</span>
                <span className="min-w-8 h-8 px-3 flex items-center justify-center border border-white/20 rounded text-xs font-mono font-bold uppercase text-gray-300">
                  {bindings.pause.label}
                </span>
              </div>

            </div>

            <div className="mt-6 flex justify-end gap-3 font-mono">
              <button 
                onClick={handleSettingsClick}
                className="px-5 py-2.5 text-[10px] font-bold bg-blue-500 hover:bg-blue-400 transition-colors uppercase rounded text-white shadow-[0_0_15px_rgba(59,130,246,0.4)] hover:shadow-[0_0_20px_rgba(59,130,246,0.6)]"
              >
                Rebind Buttons
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* Tip alert helper badge */}
      <div className="mt-8 flex items-center gap-2 font-mono text-[10px] text-gray-500 uppercase tracking-widest">
        <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
        <span>Tactile virtual gamepad active on mobile touch displays</span>
      </div>

    </div>
  );
}
