export interface KeyBindings {
  left: { key: string; label: string };
  right: { key: string; label: string };
  jump: { key: string; label: string };
  shoot: { key: string; label: string };
  pause: { key: string; label: string };
}

export interface AudioSettings {
  bgmVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  muted: boolean;
  selectedTrack: 'none' | 'retro-wave' | 'space-orbit';
}

export interface VideoSettings {
  scanlines: boolean;
  crtCurvature: boolean;
  chromaticAberration: boolean;
  screenShake: boolean;
}

export interface GameStats {
  highScore: number;
  totalGamesPlayed: number;
}
