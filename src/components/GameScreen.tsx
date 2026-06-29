import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { KeyBindings, VideoSettings } from '../types';
import { audio } from '../lib/audio';
import { 
  Play, Pause, RotateCcw, Home, Settings, Trophy, Shield, Zap, Sparkles, Volume2, VolumeX, Keyboard, Flame, Compass, Target
} from 'lucide-react';

interface GameScreenProps {
  bindings: KeyBindings;
  videoSettings: VideoSettings;
  onBackToMenu: () => void;
  onOpenSettings: () => void;
}

// Particle interface for 3D sparks
interface SparkParticle {
  mesh: THREE.Sprite;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  color: string;
  initialScale: number;
}

// Enemy target interface replacing the drone structure
interface Enemy {
  sprite: THREE.Sprite;
  position: THREE.Vector3;
  hp: number;
  maxHp: number;
  speed: number;
  facingLeft: boolean;
  animCol: number;
  animRow: number;
  animTimer: number;
  animFps: number;
  knockbackVel: THREE.Vector3;
  knockbackDuration: number;
  flashRedTimer: number;
  flashWhiteTimer: number;
  dying: boolean;
  dyingTimer: number;
  dyingVel: THREE.Vector3;
  respawnTimer: number;
}

// Boss structure for main stage battle
interface Boss {
  sprite: THREE.Sprite;
  position: THREE.Vector3;
  hp: number;
  maxHp: number;
  active: boolean;
  defeated: boolean;
  patternState: 'idle' | 'moving' | 'charging' | 'firing' | 'dying' | 'dead';
  timer: number;
  facingLeft: boolean;
  animCol: number;
  animRow: number;
  animTimer: number;
  animFps: number;
  pulseTimer: number;
  pulseScale: number;
  targetPos: THREE.Vector3;
  shootTimer: number;
  flashRedTimer: number;
  flashWhiteTimer: number;
  dyingTimer: number;
  dyingVel: THREE.Vector3;
}

// Fireball projectile interface falling from sky
interface Fireball {
  sprite: THREE.Mesh;
  indicator: THREE.Mesh;
  targetPos: THREE.Vector3;
  position: THREE.Vector3;
  speed: number;
  exploded: boolean;
}

// Warp Portal structure for exit warp
interface WarpPortal {
  mesh: THREE.Group;
  position: THREE.Vector3;
  active: boolean;
  pulseTimer: number;
}

// Potion Item interface
interface Potion {
  sprite: THREE.Sprite;
  position: THREE.Vector3;
  bobTimer: number;
  collected: boolean;
  falling: boolean;
  fallY: number;
}

// Hit Box projectile interface
interface HitBox {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

// Power Ring interface
interface PowerRing {
  mesh: THREE.Mesh;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

const dialogueLines = [
  {
    speaker: 'MIRA',
    text: "You actually did it... The core system is purged! The Apocalyptic threat has been completely neutralized.",
    side: 'right'
  },
  {
    speaker: 'HERO',
    text: "It was a close battle, Mira. Those fireballs almost got me, but I couldn't let our world fall into darkness.",
    side: 'left'
  },
  {
    speaker: 'MIRA',
    text: "Your determination and skill are absolutely legendary. I have never seen anyone dodge and return fire with such precision!",
    side: 'right'
  },
  {
    speaker: 'HERO',
    text: "Thanks, Mira. I couldn't have navigated this cyber dimension without your guidance sync.",
    side: 'left'
  },
  {
    speaker: 'MIRA',
    text: "The warp portal is stable now. You have restored absolute peace to this entire arcade universe.",
    side: 'right'
  },
  {
    speaker: 'HERO',
    text: "The energy feels different... purified. It's time to return home and report our success.",
    side: 'left'
  },
  {
    speaker: 'MIRA',
    text: "Go on, Hero. Your name will be written in the system mainframe forever as the Savior of Cyber City.",
    side: 'right'
  },
  {
    speaker: 'HERO',
    text: "Goodbye, Mira! Keep this portal safe. Cyber Knight, logging out!",
    side: 'left'
  }
];

export default function GameScreen({
  bindings,
  videoSettings,
  onBackToMenu,
  onOpenSettings
}: GameScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // UI React States
  const [gameState, setGameState] = useState<'playing' | 'paused' | 'gameover' | 'ending' | 'victory'>('playing');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [enemiesKilled, setEnemiesKilled] = useState(0);
  const [bossHp, setBossHp] = useState(15);
  const [highScore, setHighScore] = useState(() => {
    return Number(localStorage.getItem('arcade_highscore') || '1500');
  });

  // Ending Scene states
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [npcWalkCompleted, setNpcWalkCompleted] = useState(false);
  const [npcPositionX, setNpcPositionX] = useState(100); // starts at 100% (right edge)
  const [npcFrame, setNpcFrame] = useState(0);
  const [endingFinished, setEndingFinished] = useState(false);
  const [typedText, setTypedText] = useState('');

  // Action Cooldown States for UI indicators
  const [punchCooldown, setPunchCooldown] = useState(0);
  const [skillCooldown, setSkillCooldown] = useState(0);

  // References for Keyboard Input Tracking
  const keysPressedRef = useRef<Record<string, boolean>>({});

  // Mobile virtual joystick and button state
  const joystickStateRef = useRef({ x: 0, y: 0 });
  const touchStateRef = useRef({ punch: false, skill: false });

  // Procedural spritesheet generator
  const generateSpritesheet = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Clean background
    ctx.clearRect(0, 0, 1024, 1024);

    const drawCharacterBase = (
      c: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      scaleY: number,
      bounceY: number,
      visorColor: string,
      chestColor: string,
      isAttacking: boolean,
      isDancing: boolean,
      frameIdx: number
    ) => {
      const yOffset = bounceY;
      
      // Shadow on ground
      c.fillStyle = 'rgba(0, 0, 15, 0.35)';
      c.beginPath();
      c.ellipse(cx, cy + 90, 48, 14, 0, 0, Math.PI * 2);
      c.fill();

      // Cyber Jetpack (Orange/Red booster flame on back)
      c.fillStyle = '#ff6b00';
      c.shadowColor = '#ff3c00';
      c.shadowBlur = 10;
      c.beginPath();
      const flameHeight = 25 + Math.sin(frameIdx * 2) * 8;
      c.moveTo(cx - 35, cy + 10 + yOffset);
      c.lineTo(cx - 50, cy + 25 + flameHeight + yOffset);
      c.lineTo(cx - 25, cy + 25 + yOffset);
      c.closePath();
      c.fill();
      c.shadowBlur = 0; // reset

      // Arm Left
      c.fillStyle = '#1e293b';
      c.strokeStyle = '#00f3ff';
      c.lineWidth = 4;
      c.beginPath();
      if (isDancing) {
        c.arc(cx - 35, cy - 10 + yOffset, 15, 0, Math.PI * 2);
      } else if (isAttacking) {
        c.arc(cx - 30, cy + yOffset, 15, 0, Math.PI * 2);
      } else {
        c.arc(cx - 30, cy + 15 + yOffset, 15, 0, Math.PI * 2);
      }
      c.fill();
      c.stroke();

      // Cyber Legs
      c.fillStyle = '#0f172a';
      c.strokeStyle = chestColor;
      c.lineWidth = 4;
      
      // Left leg
      c.beginPath();
      c.roundRect(cx - 24, cy + 50 + yOffset, 14, 38 * scaleY, 6);
      c.fill();
      c.stroke();

      // Right leg
      c.beginPath();
      c.roundRect(cx + 10, cy + 50 + yOffset, 14, 38 * scaleY, 6);
      c.fill();
      c.stroke();

      // Torso / Heavy Mech Chest Suit
      c.fillStyle = '#0f172a';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 5;
      c.beginPath();
      c.roundRect(cx - 28, cy - 25 + yOffset, 56, 75, 12);
      c.fill();
      c.stroke();

      // Glowing Reactor Chest Core (Gold/Amber)
      c.fillStyle = chestColor;
      c.shadowColor = chestColor;
      c.shadowBlur = 12;
      c.beginPath();
      c.arc(cx, cy + 10 + yOffset, 12, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;

      // Cyber Shoulder pads
      c.fillStyle = '#3b82f6';
      c.beginPath();
      c.arc(cx - 28, cy - 20 + yOffset, 10, 0, Math.PI * 2);
      c.arc(cx + 28, cy - 20 + yOffset, 10, 0, Math.PI * 2);
      c.fill();

      // Head / Helmet
      c.fillStyle = '#1e293b';
      c.strokeStyle = '#3b82f6';
      c.lineWidth = 5;
      c.beginPath();
      c.roundRect(cx - 25, cy - 75 + yOffset, 50, 50, 16);
      c.fill();
      c.stroke();

      // Side Ears / Antennas
      c.fillStyle = '#3b82f6';
      c.fillRect(cx - 30, cy - 60 + yOffset, 5, 20);
      c.fillRect(cx + 25, cy - 60 + yOffset, 5, 20);

      // Neon Visor Glowing Faceplate
      c.fillStyle = '#050510';
      c.beginPath();
      c.roundRect(cx - 18, cy - 68 + yOffset, 36, 22, 6);
      c.fill();

      c.fillStyle = visorColor;
      c.shadowColor = visorColor;
      c.shadowBlur = 15;
      c.beginPath();
      c.roundRect(cx - 14, cy - 64 + yOffset, 28, 12, 4);
      c.fill();
      c.shadowBlur = 0;

      // Arm Right (Active weapon/punch arm)
      c.fillStyle = '#1e293b';
      c.strokeStyle = '#00f3ff';
      c.lineWidth = 4;
      c.beginPath();
      if (isDancing) {
        // Hand pointed high in the air
        c.arc(cx + 35, cy - 35 + yOffset, 15, 0, Math.PI * 2);
      } else if (isAttacking) {
        // Laser fist extended forward
        c.arc(cx + 50, cy + yOffset, 18, 0, Math.PI * 2);
        // Drawing energy fist sparkles
        c.fillStyle = '#ff00ff';
        c.shadowColor = '#ff00ff';
        c.shadowBlur = 15;
        c.beginPath();
        c.arc(cx + 50, cy + yOffset, 8, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
      } else {
        // Floating chill
        c.arc(cx + 30, cy + 15 + yOffset, 15, 0, Math.PI * 2);
      }
      c.fillStyle = '#1e293b';
      c.fill();
      c.stroke();
    };

    // Render 4 Rows of 4 Columns
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = col * 256 + 128;
        const cy = row * 256 + 128;
        
        ctx.save();

        if (row === 0) {
          // --- ROW 1: IDLE ---
          const scaleY = 1.0;
          const bounceY = Math.sin(col * Math.PI / 2) * 4;
          const visor = '#00f3ff';
          const core = '#eab308';
          drawCharacterBase(ctx, cx, cy, scaleY, bounceY, visor, core, false, false, col);
        } 
        else if (row === 1) {
          // --- ROW 2: WALK ---
          const scaleY = 0.95;
          const bounceY = (col % 2 === 0) ? -6 : 4;
          const visor = '#00f3ff';
          const core = '#3b82f6';
          
          ctx.translate(cx, cy);
          ctx.scale(1, col % 2 === 0 ? 0.98 : 1.02);
          ctx.translate(-cx, -cy);

          drawCharacterBase(ctx, cx, cy, scaleY, bounceY, visor, core, false, false, col);
        } 
        else if (row === 2) {
          // --- ROW 3: ATTACK ---
          const scaleY = 1.0;
          const bounceY = 0;
          const visor = '#ff0055';
          const core = '#ff00ff';
          
          // Draw a sweet energy slash wave on frame 1 and 2
          if (col === 1 || col === 2) {
            ctx.shadowColor = '#ff00aa';
            ctx.shadowBlur = 20;
            const grad = ctx.createRadialGradient(cx + 70, cy, 10, cx + 70, cy, 60);
            grad.addColorStop(0, 'rgba(255, 0, 170, 0.9)');
            grad.addColorStop(0.5, 'rgba(0, 243, 255, 0.4)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx + 70, cy, 60, -Math.PI / 3, Math.PI / 3);
            ctx.lineTo(cx + 40, cy);
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
          }

          drawCharacterBase(ctx, cx, cy, scaleY, bounceY, visor, core, true, false, col);
        } 
        else if (row === 3) {
          // --- ROW 4: DANCE ---
          const scaleY = 0.9;
          const bounceY = Math.sin(col * Math.PI) * 15 - 5;
          const visor = '#a855f7';
          const core = '#22c55e';
          
          // Draw star particles above head
          ctx.fillStyle = '#fbbf24';
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(cx - 30, cy - 90 + bounceY, 4, 0, Math.PI * 2);
          ctx.arc(cx + 35, cy - 85 + bounceY, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;

          drawCharacterBase(ctx, cx, cy, scaleY, bounceY, visor, core, false, true, col);
        }

        ctx.restore();
      }
    }

    return canvas;
  };

  useEffect(() => {
    // --- 3D ENGINE INITS ---
    const container = containerRef.current;
    if (!container) return;

    // Dimensions
    let width = container.clientWidth;
    let height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030308');
    scene.fog = new THREE.FogExp2('#030308', 0.025);

    // Camera
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(0, 8, 14);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Clear old canvases
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight('#121225', 1.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#4338ca', 2.5);
    dirLight.position.set(10, 20, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    const d = 25;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Neon glowing points lights in corners to look amazing
    const bluePoint = new THREE.PointLight('#00f3ff', 3.5, 25);
    bluePoint.position.set(-15, 3, -15);
    scene.add(bluePoint);

    const magentaPoint = new THREE.PointLight('#ff00ea', 3.5, 25);
    magentaPoint.position.set(15, 3, 15);
    scene.add(magentaPoint);

    // --- GROUND PLANE SETUP ---
    const textureLoader = new THREE.TextureLoader();
    const groundTexture = textureLoader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png', (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(18, 18); // Tiling is small as requested!
    });

    const groundGeo = new THREE.PlaneGeometry(50, 50);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTexture,
      roughness: 0.7,
      metalness: 0.3,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Outer grid barrier markers
    const barrierGeo = new THREE.BoxGeometry(50, 0.5, 0.5);
    const barrierMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.15 });
    
    const b1 = new THREE.Mesh(barrierGeo, barrierMat);
    b1.position.set(0, 0.25, -25);
    scene.add(b1);

    const b2 = new THREE.Mesh(barrierGeo, barrierMat);
    b2.position.set(0, 0.25, 25);
    scene.add(b2);

    // --- ENERGETIC SCENERY (Cyber Beacons & Glowing Crystals) ---
    const sceneryGroup = new THREE.Group();
    const beaconGeo = new THREE.CylinderGeometry(0.1, 0.3, 4, 8);
    const crystalGeo = new THREE.OctahedronGeometry(0.8, 0);

    const beaconColors = [0x00f3ff, 0xff00ea, 0xeab308, 0x3b82f6];

    for (let i = 0; i < 15; i++) {
      const x = (Math.random() - 0.5) * 44;
      const z = (Math.random() - 0.5) * 44;
      
      // Avoid placing right at spawn center
      if (Math.abs(x) < 4 && Math.abs(z) < 4) continue;

      const randomColor = beaconColors[Math.floor(Math.random() * beaconColors.length)];

      const crystalMat = new THREE.MeshStandardMaterial({
        color: randomColor,
        emissive: randomColor,
        emissiveIntensity: 0.5,
        roughness: 0.1,
        metalness: 0.9
      });

      const beacon = new THREE.Mesh(beaconGeo, crystalMat);
      beacon.position.set(x, 2, z);
      beacon.castShadow = true;
      sceneryGroup.add(beacon);

      const topCrystal = new THREE.Mesh(crystalGeo, crystalMat);
      topCrystal.position.set(x, 4.8, z);
      topCrystal.name = `crystal_${i}`;
      sceneryGroup.add(topCrystal);

      // Light glow
      const miniGlow = new THREE.PointLight(randomColor, 1.2, 8);
      miniGlow.position.set(x, 4.8, z);
      sceneryGroup.add(miniGlow);
    }
    scene.add(sceneryGroup);

    // --- CHARACTER CONFIGURATION ---
    const spritesheetCanvas = generateSpritesheet();
    const playerTexture = new THREE.CanvasTexture(spritesheetCanvas);
    playerTexture.minFilter = THREE.NearestFilter;
    playerTexture.magFilter = THREE.NearestFilter;
    playerTexture.wrapS = THREE.RepeatWrapping;
    playerTexture.wrapT = THREE.RepeatWrapping;
    playerTexture.repeat.set(0.25, 0.25);

    // Custom Sprite Material
    const playerMat = new THREE.SpriteMaterial({
      map: playerTexture,
      transparent: true,
      alphaTest: 0.05
    });

    const playerSprite = new THREE.Sprite(playerMat);
    playerSprite.scale.set(3.0, 3.0, 1);
    playerSprite.position.set(0, 1.5, 0); // Ground sits at y=0, character base rests perfectly
    scene.add(playerSprite);

    // Track state of player
    const playerState = {
      position: new THREE.Vector3(0, 1.5, 0),
      facingDir: new THREE.Vector3(0, 0, 1),
      facingLeft: false,
      speed: 6.8,
      animRow: 0,
      animCol: 0,
      animTimer: 0,
      animFps: 8,
      isAttacking: false,
      isDancing: false,
      attackTime: 0,
      danceTime: 0,
    };

    // --- MONSTERS / ENEMIES SETUP ---
    const enemyTexture = textureLoader.load('https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/enemy.png');
    enemyTexture.minFilter = THREE.NearestFilter;
    enemyTexture.magFilter = THREE.NearestFilter;
    enemyTexture.wrapS = THREE.RepeatWrapping;
    enemyTexture.wrapT = THREE.RepeatWrapping;
    enemyTexture.repeat.set(0.25, 0.5); // 4 columns, 2 rows

    const enemies: Enemy[] = [];
    let killedCount = 0;

    const spawnEnemy = (index: number, initial = false, atBorder = false) => {
      const tex = enemyTexture.clone();
      tex.needsUpdate = true;

      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.05,
        color: new THREE.Color(0xffffff)
      });

      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(3.0, 3.0, 1);

      let rx = 0;
      let rz = 0;
      if (atBorder) {
        // Spawn randomly around the border
        const angle = Math.random() * Math.PI * 2;
        rx = Math.cos(angle) * 26;
        rz = Math.sin(angle) * 26;
      } else {
        rx = (Math.random() - 0.5) * 42;
        rz = (Math.random() - 0.5) * 42;
        // Prevent spawning directly on the player
        if (initial && Math.abs(rx) < 6 && Math.abs(rz) < 6) {
          rx += (rx >= 0 ? 8 : -8);
          rz += (rz >= 0 ? 8 : -8);
        }
      }

      sprite.position.set(rx, 1.5, rz);
      scene.add(sprite);

      enemies[index] = {
        sprite,
        position: new THREE.Vector3(rx, 1.5, rz),
        hp: 2,
        maxHp: 2,
        speed: 2.8 + Math.random() * 1.5,
        facingLeft: Math.random() > 0.5,
        animCol: 0,
        animRow: 1, // Row 2 is Walk (index 1)
        animTimer: 0,
        animFps: 6 + Math.random() * 4,
        knockbackVel: new THREE.Vector3(),
        knockbackDuration: 0,
        flashRedTimer: 0,
        flashWhiteTimer: 0,
        dying: false,
        dyingTimer: 0,
        dyingVel: new THREE.Vector3(),
        respawnTimer: 0
      };
    };

    // Spawn 8 initial enemies
    for (let i = 0; i < 8; i++) {
      spawnEnemy(i, true);
    }

    // --- BOSS CONFIGURATION ---
    const bossTexture = textureLoader.load('https://res.cloudinary.com/dsucg33fv/image/upload/v1782709455/boss_e8jti1.png');
    bossTexture.minFilter = THREE.NearestFilter;
    bossTexture.magFilter = THREE.NearestFilter;
    bossTexture.wrapS = THREE.RepeatWrapping;
    bossTexture.wrapT = THREE.RepeatWrapping;
    bossTexture.repeat.set(0.25, 0.5); // 4 columns, 2 rows

    let boss: Boss | null = null;
    let fireballs: Fireball[] = [];
    let warpPortal: WarpPortal | null = null;

    const spawnBoss = () => {
      const tex = bossTexture.clone();
      tex.needsUpdate = true;

      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.05,
        color: new THREE.Color(0xffffff)
      });

      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(6.0, 6.0, 1);
      sprite.position.set(0, 3.5, -15);
      scene.add(sprite);

      boss = {
        sprite,
        position: sprite.position,
        hp: 15,
        maxHp: 15,
        active: true,
        defeated: false,
        patternState: 'idle',
        timer: 2.0, // Start idle for 2 seconds
        facingLeft: false,
        animCol: 0,
        animRow: 0, // row 1 (idle/fly)
        animTimer: 0,
        animFps: 6,
        pulseTimer: 0,
        pulseScale: 1.0,
        targetPos: new THREE.Vector3(0, 3.5, -15),
        shootTimer: 0,
        flashRedTimer: 0,
        flashWhiteTimer: 0,
        dyingTimer: 0,
        dyingVel: new THREE.Vector3()
      };

      setBossHp(15);
      audio.playSFX('victory'); // awesome alarm sounds for boss
      createSparks(sprite.position, 0xff00ff, 35);
    };

    // --- POTION ITEMS SETUP ---
    const potionTexture = textureLoader.load('https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/potion.png');
    potionTexture.minFilter = THREE.NearestFilter;
    potionTexture.magFilter = THREE.NearestFilter;

    const potionMat = new THREE.SpriteMaterial({
      map: potionTexture,
      transparent: true,
      alphaTest: 0.05
    });

    const potions: Potion[] = [];
    let potionSpawnTimer = 0;
    let normalEnemySpawnTimer = 0;
    let nextNormalEnemySpawnTime = 1.0 + Math.random() * 2.0;

    const spawnPotion = () => {
      const rx = (Math.random() - 0.5) * 42;
      const rz = (Math.random() - 0.5) * 42;
      const startY = 12.0; // falling from the sky

      const sprite = new THREE.Sprite(potionMat.clone());
      sprite.scale.set(1.6, 1.6, 1);
      sprite.position.set(rx, startY, rz);
      scene.add(sprite);

      potions.push({
        sprite,
        position: new THREE.Vector3(rx, 1.0, rz),
        bobTimer: Math.random() * Math.PI * 2,
        collected: false,
        falling: true,
        fallY: startY
      });
    };

    // Spawn 3 initial potions falling down
    for (let i = 0; i < 3; i++) {
      spawnPotion();
    }

    // --- PROJECTILES & EFFECTS LISTS ---
    let hitboxes: HitBox[] = [];
    let powerRings: PowerRing[] = [];
    let sparks: SparkParticle[] = [];

    // Cache for custom particle textures generated dynamically on canvas
    const particleTextureCache: { [key: number]: THREE.CanvasTexture } = {};
    const getParticleTexture = (colorVal: number) => {
      if (!particleTextureCache[colorVal]) {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const hex = '#' + colorVal.toString(16).padStart(6, '0');
          const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.3, hex);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
        }
        const tex = new THREE.CanvasTexture(canvas);
        particleTextureCache[colorVal] = tex;
      }
      return particleTextureCache[colorVal];
    };

    // Spark shower generator on destruction using real glowing sprites
    const createSparks = (pos: THREE.Vector3, colorVal: number, count = 12) => {
      const texture = getParticleTexture(colorVal);
      const sparkMat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending
      });

      for (let i = 0; i < count; i++) {
        const sprite = new THREE.Sprite(sparkMat.clone());
        const initialSize = 0.3 + Math.random() * 0.4; // 0.3 to 0.7 scale
        sprite.scale.set(initialSize, initialSize, 1.0);
        sprite.position.copy(pos);
        
        // Add slight random offset so they don't spawn at the exact same pixel
        sprite.position.x += (Math.random() - 0.5) * 0.4;
        sprite.position.y += (Math.random() - 0.5) * 0.4;
        sprite.position.z += (Math.random() - 0.5) * 0.4;

        scene.add(sprite);

        const velocity = new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          (Math.random() * 5) + 2.5,
          (Math.random() - 0.5) * 8
        );

        sparks.push({
          mesh: sprite,
          velocity,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.6,
          color: colorVal.toString(),
          initialScale: initialSize
        });
      }
    };

    // --- PUNCH TRIGGER ---
    const triggerPunch = () => {
      if (playerState.isAttacking) return;
      
      playerState.isAttacking = true;
      playerState.isDancing = false;
      playerState.animRow = 2; // Row 3 is Attack
      playerState.animCol = 0;
      playerState.animTimer = 0;
      playerState.animFps = 15; // Faster playback as requested!
      playerState.attackTime = 0;

      audio.playSFX('shoot');
      setPunchCooldown(100);

      // Create beautiful glowing pink Punch Hitbox Projectile in facing direction
      const hBoxGeo = new THREE.SphereGeometry(0.9, 16, 16);
      const hBoxMat = new THREE.MeshBasicMaterial({
        color: 0xff00ea,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending
      });
      const hBoxMesh = new THREE.Mesh(hBoxGeo, hBoxMat);
      
      // Spawn slightly offset from player center
      const spawnPos = playerState.position.clone();
      spawnPos.addScaledVector(playerState.facingDir, 1.4);
      hBoxMesh.position.copy(spawnPos);
      scene.add(hBoxMesh);

      // Emit initial punch particle sprites
      createSparks(spawnPos, 0xff00ea, 6);

      const velocity = playerState.facingDir.clone().normalize().multiplyScalar(15);
      
      hitboxes.push({
        mesh: hBoxMesh,
        velocity,
        life: 0,
        maxLife: 0.5, // 0.5 seconds flying lifespan
      });

      // Quick cooldown reset animation timer
      setTimeout(() => setPunchCooldown(0), 450);
    };

    // --- SKILL POWER TRIGGER ---
    const triggerSkill = () => {
      if (playerState.isDancing) return;

      playerState.isDancing = true;
      playerState.isAttacking = false;
      playerState.animRow = 3; // Row 4 is Dance
      playerState.animCol = 0;
      playerState.animTimer = 0;
      playerState.animFps = 10;
      playerState.danceTime = 0;

      audio.playSFX('hit');
      setSkillCooldown(100);

      // Expanding energy circle flat on ground
      const ringGeo = new THREE.RingGeometry(0.1, 0.25, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x00f3ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.copy(playerState.position);
      ringMesh.position.y = 0.05; // Slightly above ground
      scene.add(ringMesh);

      // Emit a burst of glowing cyan particle sprites from the center
      createSparks(playerState.position, 0x00f3ff, 24);

      powerRings.push({
        mesh: ringMesh,
        radius: 0.25,
        maxRadius: 7.5, // Circular blast area!
        life: 0,
        maxLife: 0.75,
      });

      // Cooldown timer
      setTimeout(() => setSkillCooldown(0), 1200);
    };

    // Key Handler
    const handleKeyDownLocal = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
        triggerPunch();
      }
      if (e.code === 'KeyO') {
        triggerSkill();
      }
    };
    window.addEventListener('keydown', handleKeyDownLocal);

    // --- ANIMATION LOOP ---
    const clock = new THREE.Clock();
    let animFrameId: number;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.1); // Clamp extreme lag frame drops

      if (gameState === 'playing') {
        // --- 1. USER MOVEMENT VECTOR DETERMINATION ---
        let moveX = 0;
        let moveZ = 0;

        // Check Keyboard inputs
        if (keysPressedRef.current['KeyW'] || keysPressedRef.current['ArrowUp']) moveZ -= 1;
        if (keysPressedRef.current['KeyS'] || keysPressedRef.current['ArrowDown']) moveZ += 1;
        if (keysPressedRef.current['KeyA'] || keysPressedRef.current['ArrowLeft']) moveX -= 1;
        if (keysPressedRef.current['KeyD'] || keysPressedRef.current['ArrowRight']) moveX += 1;

        // Overlay mobile virtual joystick input
        if (joystickStateRef.current.x !== 0 || joystickStateRef.current.y !== 0) {
          moveX = joystickStateRef.current.x;
          moveZ = joystickStateRef.current.y;
        }

        const isMoving = moveX !== 0 || moveZ !== 0;

        // Update Position if moving
        if (isMoving && !playerState.isDancing) {
          const moveDir = new THREE.Vector3(moveX, 0, moveZ).normalize();
          playerState.position.addScaledVector(moveDir, playerState.speed * dt);
          playerState.facingDir.copy(moveDir);

          // Boundary constraints to keep player within 50x50 Ground Plane
          playerState.position.x = THREE.MathUtils.clamp(playerState.position.x, -24, 24);
          playerState.position.z = THREE.MathUtils.clamp(playerState.position.z, -24, 24);

          // Track facing direction (Horizontal flip)
          if (moveX < 0) {
            playerState.facingLeft = true;
          } else if (moveX > 0) {
            playerState.facingLeft = false;
          }

          // Switch animation row to Walk (Row 2, index 1)
          if (!playerState.isAttacking) {
            playerState.animRow = 1;
            playerState.animFps = 9;
          }
        } else {
          // Idle (Row 1, index 0)
          if (!playerState.isAttacking && !playerState.isDancing) {
            playerState.animRow = 0;
            playerState.animFps = 6;
          }
        }

        // Apply Position to 3D Sprite Mesh
        playerSprite.position.copy(playerState.position);

        // --- 2. HANDLE SPRITE SHEET SEQUENCING ---
        playerState.animTimer += dt;
        if (playerState.animTimer >= 1 / playerState.animFps) {
          playerState.animTimer = 0;
          playerState.animCol = (playerState.animCol + 1) % 4;
        }

        // Handle animation state lock release timers
        if (playerState.isAttacking) {
          playerState.attackTime += dt;
          if (playerState.attackTime >= 0.4) {
            playerState.isAttacking = false;
          }
        }

        if (playerState.isDancing) {
          playerState.danceTime += dt;
          if (playerState.danceTime >= 0.75) {
            playerState.isDancing = false;
          }
        }

        // Update Texture Repeat and Offsets
        playerTexture.offset.y = (3 - playerState.animRow) * 0.25;

        if (playerState.facingLeft) {
          playerTexture.repeat.x = -0.25;
          playerTexture.offset.x = (playerState.animCol + 1) * 0.25;
        } else {
          playerTexture.repeat.x = 0.25;
          playerTexture.offset.x = playerState.animCol * 0.25;
        }

        // --- 3. MOVEMENT & COLLISION OF HITBOXES ---
        for (let i = hitboxes.length - 1; i >= 0; i--) {
          const hb = hitboxes[i];
          hb.life += dt;
          
          // Fly forward
          hb.mesh.position.addScaledVector(hb.velocity, dt);
          
          // Slight glow pulse scaling
          hb.mesh.scale.addScalar(dt * 2.5);

          // Check hit against each enemy
          let hit = false;
          const hbPos = hb.mesh.position;

          // Hit Boss check
          if (boss && boss.active && !boss.defeated && boss.patternState !== 'dying') {
            const distBoss = hbPos.distanceTo(boss.sprite.position);
            if (distBoss < 2.5) {
              boss.hp -= 1;
              setBossHp(Math.max(boss.hp, 0));
              audio.playSFX('hit');
              boss.flashRedTimer = 0.25;
              createSparks(boss.sprite.position, 0xff5500, 15);
              
              if (boss.hp <= 0) {
                boss.patternState = 'dying';
                boss.dyingTimer = 2.5;
                boss.dyingVel.set(0, 4, 0); // slow floating up
              }
              hit = true;
            }
          }

          if (!hit) {
            for (let j = 0; j < enemies.length; j++) {
              const enemy = enemies[j];
              if (enemy.dying || enemy.respawnTimer > 0) continue;

              const dist = hbPos.distanceTo(enemy.sprite.position);
              if (dist < 1.6) {
                enemy.hp -= 1;
                audio.playSFX('hit');

                if (enemy.hp === 1) {
                  // First hit: Knock back away from the blast
                  const knockDir = enemy.sprite.position.clone().sub(hbPos).setY(0).normalize();
                  if (knockDir.lengthSq() === 0) knockDir.set(1, 0, 0);
                  enemy.knockbackVel.copy(knockDir.multiplyScalar(20));
                  enemy.knockbackDuration = 0.35;
                  enemy.flashRedTimer = 0.2; // brief damage flash
                  createSparks(enemy.sprite.position, 0xffaa00, 8);
                } 
                else if (enemy.hp <= 0) {
                  // Second hit: Fly out of arena / spin / flash white / disappear
                  enemy.dying = true;
                  enemy.dyingTimer = 0.8;
                  
                  const flyDir = enemy.sprite.position.clone().sub(hbPos).setY(0).normalize();
                  if (flyDir.lengthSq() === 0) flyDir.set(1, 0, 0);
                  enemy.dyingVel.copy(flyDir.multiplyScalar(16));
                  enemy.dyingVel.y = 14; // Arc launch
                  
                  createSparks(enemy.sprite.position, 0xff0055, 18);
                  
                  killedCount++;
                  setEnemiesKilled(killedCount);
                  if (killedCount >= 10 && !boss) {
                    spawnBoss();
                  }

                  setScore(prev => {
                    const ns = prev + 100;
                    if (ns > highScore) {
                      setHighScore(ns);
                      localStorage.setItem('arcade_highscore', ns.toString());
                    }
                    return ns;
                  });
                }

                hit = true;
                break;
              }
            }
          }

          if (hb.life >= hb.maxLife || hit) {
            scene.remove(hb.mesh);
            hitboxes.splice(i, 1);
          }
        }

        // --- 4. EXPANSION OF POWER RINGS ---
        for (let i = powerRings.length - 1; i >= 0; i--) {
          const pr = powerRings[i];
          pr.life += dt;

          const pct = pr.life / pr.maxLife;
          pr.radius = pct * pr.maxRadius;
          
          // Update visual scale of Ring Mesh
          pr.mesh.scale.set(pr.radius, pr.radius, 1);
          
          // Fade opacity
          if (pr.mesh.material instanceof THREE.Material) {
            pr.mesh.material.opacity = 1.0 - pct;
          }

          // Check hit against Boss
          if (boss && boss.active && !boss.defeated && boss.patternState !== 'dying') {
            const pX = pr.mesh.position.x;
            const pZ = pr.mesh.position.z;
            const bX = boss.sprite.position.x;
            const bZ = boss.sprite.position.z;
            const distBoss2D = Math.sqrt((pX - bX) ** 2 + (pZ - bZ) ** 2);
            if (distBoss2D < pr.radius && distBoss2D > pr.radius - 2.0) {
              boss.hp -= 2;
              setBossHp(Math.max(boss.hp, 0));
              audio.playSFX('hit');
              boss.flashWhiteTimer = 0.25;
              createSparks(boss.sprite.position, 0x00f3ff, 20);
              
              if (boss.hp <= 0) {
                boss.patternState = 'dying';
                boss.dyingTimer = 2.5;
                boss.dyingVel.set(0, 4, 0);
              }
            }
          }

          // Check shockwave collision with Enemies
          for (let j = 0; j < enemies.length; j++) {
            const enemy = enemies[j];
            if (enemy.dying || enemy.respawnTimer > 0) continue;

            // distance in horizontal XZ plane
            const pX = pr.mesh.position.x;
            const pZ = pr.mesh.position.z;
            const eX = enemy.sprite.position.x;
            const eZ = enemy.sprite.position.z;
            const dist2D = Math.sqrt((pX - eX) ** 2 + (pZ - eZ) ** 2);

            if (dist2D < pr.radius && dist2D > pr.radius - 1.5) {
              enemy.hp -= 2; // Power Blast direct kill!
              
              if (enemy.hp <= 0) {
                enemy.dying = true;
                enemy.dyingTimer = 0.8;
                
                const blastDir = enemy.sprite.position.clone().sub(pr.mesh.position).setY(0).normalize();
                if (blastDir.lengthSq() === 0) blastDir.set(0, 0, 1);
                enemy.dyingVel.copy(blastDir.multiplyScalar(20));
                enemy.dyingVel.y = 16;
                
                createSparks(enemy.sprite.position, 0x00f3ff, 20);
                
                killedCount++;
                setEnemiesKilled(killedCount);
                if (killedCount >= 10 && !boss) {
                  spawnBoss();
                }

                setScore(prev => {
                  const ns = prev + 150;
                  if (ns > highScore) {
                    setHighScore(ns);
                    localStorage.setItem('arcade_highscore', ns.toString());
                  }
                  return ns;
                });

                audio.playSFX('victory');
              } else {
                const blastDir = enemy.sprite.position.clone().sub(pr.mesh.position).setY(0).normalize();
                if (blastDir.lengthSq() === 0) blastDir.set(0, 0, 1);
                enemy.knockbackVel.copy(blastDir.multiplyScalar(22));
                enemy.knockbackDuration = 0.45;
                createSparks(enemy.sprite.position, 0x00f3ff, 12);
              }
            }
          }

          if (pr.life >= pr.maxLife) {
            scene.remove(pr.mesh);
            powerRings.splice(i, 1);
          }
        }

        // --- 5. SPARK PARTICLES SIMULATION ---
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;

          // Apply Gravity and move
          sp.velocity.y -= 9.81 * dt;
          sp.mesh.position.addScaledVector(sp.velocity, dt);

          // Friction
          sp.velocity.multiplyScalar(0.97);

          // Floor bounce
          if (sp.mesh.position.y < 0.05) {
            sp.mesh.position.y = 0.05;
            sp.velocity.y = -sp.velocity.y * 0.4; // lose bounce force
          }

          // Calculate lifetime progress
          const progress = sp.life / sp.maxLife;
          const remaining = Math.max(0, 1.0 - progress);

          // Fade out sprite material
          if (sp.mesh.material) {
            sp.mesh.material.opacity = remaining;
          }

          // Shrink sprite scale
          const currentScale = remaining * sp.initialScale;
          sp.mesh.scale.set(currentScale, currentScale, 1.0);

          if (sp.life >= sp.maxLife) {
            scene.remove(sp.mesh);
            sparks.splice(i, 1);
          }
        }

        // --- 6. POTION ITEMS FALLING & COLLISION ---
        potionSpawnTimer += dt;
        if (potionSpawnTimer >= 8.0) {
          potionSpawnTimer = 0;
          if (potions.filter(p => !p.collected).length < 5) {
            spawnPotion();
          }
        }

        for (let i = potions.length - 1; i >= 0; i--) {
          const pot = potions[i];
          if (pot.collected) {
            scene.remove(pot.sprite);
            potions.splice(i, 1);
            continue;
          }

          if (pot.falling) {
            pot.fallY -= dt * 11.0;
            if (pot.fallY <= 1.0) {
              pot.fallY = 1.0;
              pot.falling = false;
              createSparks(new THREE.Vector3(pot.position.x, 0.1, pot.position.z), 0x00ffaa, 6);
            }
            pot.sprite.position.set(pot.position.x, pot.fallY, pot.position.z);
          } else {
            pot.bobTimer += dt * 3.5;
            const bobY = 1.0 + Math.sin(pot.bobTimer) * 0.15;
            pot.sprite.position.set(pot.position.x, bobY, pot.position.z);

            // Rotate slightly for extra dynamism
            pot.sprite.rotation.z = Math.sin(pot.bobTimer * 0.5) * 0.1;

            // Check touch item to restore life / energy
            const dist = pot.sprite.position.distanceTo(playerState.position);
            if (dist < 1.4) {
              pot.collected = true;
              setLives(prev => Math.min(prev + 1, 5));
              setScore(prev => prev + 50);
              audio.playSFX('select');
              createSparks(pot.sprite.position, 0x22c55e, 16);
            }
          }
        }

        // --- 7. ENEMIES LIFE CYCLE & MOVEMENT ---
        const timeNow = clock.getElapsedTime();
        for (let i = 0; i < enemies.length; i++) {
          const enemy = enemies[i];
          if (enemy.dying) {
            enemy.dyingTimer -= dt;
            
            // Gravity arc trajectory
            enemy.dyingVel.y -= 32 * dt;
            enemy.sprite.position.addScaledVector(enemy.dyingVel, dt);
            
            // Rotate & Scale down to zero
            enemy.sprite.rotation.z += dt * 16.0;
            const currentScale = Math.max(3.0 * (enemy.dyingTimer / 0.8), 0.01);
            enemy.sprite.scale.set(currentScale, currentScale, 1);

            // Blinking visibility rapidly
            enemy.sprite.visible = Math.floor(timeNow * 28) % 2 === 0;

            if (enemy.dyingTimer <= 0) {
              scene.remove(enemy.sprite);
              enemy.dying = false;
              enemy.respawnTimer = 4.0; // Wait 4 seconds to respawn
            }
          } 
          else if (enemy.respawnTimer > 0) {
            enemy.respawnTimer -= dt;
            if (enemy.respawnTimer <= 0) {
              spawnEnemy(i);
            }
          } 
          else {
            const ePos = enemy.sprite.position;
            const pPos = playerState.position;
            
            const dirToPlayer = pPos.clone().sub(ePos).setY(0);
            const distToPlayer = dirToPlayer.length();
            dirToPlayer.normalize();

            // Handle knockback
            if (enemy.knockbackDuration > 0) {
              enemy.knockbackDuration -= dt;
              ePos.addScaledVector(enemy.knockbackVel, dt);
              enemy.knockbackVel.multiplyScalar(0.92); // rapid decay
              
              enemy.animRow = 0; // idle
              enemy.animCol = 1;
            } 
            else {
              // Walk towards hero
              ePos.addScaledVector(dirToPlayer, enemy.speed * dt);
              
              if (dirToPlayer.x < 0) {
                enemy.facingLeft = true;
              } else if (dirToPlayer.x > 0) {
                enemy.facingLeft = false;
              }

              // Normal Walk cycle animation
              enemy.animRow = 1; // row 2 (walk)
              enemy.animTimer += dt;
              if (enemy.animTimer >= 1 / enemy.animFps) {
                enemy.animTimer = 0;
                enemy.animCol = (enemy.animCol + 1) % 4;
              }
            }

            // Boundary limits
            ePos.x = THREE.MathUtils.clamp(ePos.x, -24, 24);
            ePos.z = THREE.MathUtils.clamp(ePos.z, -24, 24);

            // Update Sprite sheet Repeat and Offsets
            if (enemy.sprite.material && enemy.sprite.material.map) {
              enemy.sprite.material.map.offset.y = (1 - enemy.animRow) * 0.5;

              if (enemy.facingLeft) {
                enemy.sprite.material.map.repeat.x = -0.25;
                enemy.sprite.material.map.offset.x = (enemy.animCol + 1) * 0.25;
              } else {
                enemy.sprite.material.map.repeat.x = 0.25;
                enemy.sprite.material.map.offset.x = enemy.animCol * 0.25;
              }
            }

            // Damage flashing white/red logic
            if (enemy.flashRedTimer > 0) {
              enemy.flashRedTimer -= dt;
              if (enemy.flashRedTimer <= 0) {
                enemy.sprite.material.color.setHex(0xffffff);
              } else {
                enemy.sprite.material.color.setHex(0xff4444); // Red flash!
              }
            }

            // Attack player
            if (distToPlayer < 1.3 && enemy.flashRedTimer <= 0) {
              enemy.flashRedTimer = 0.6; // flash red to notify aggression
              
              setLives(prev => {
                const nextLives = prev - 1;
                if (nextLives <= 0) {
                  setGameState('gameover');
                  audio.playSFX('gameover');
                } else {
                  audio.playSFX('hit');
                }
                return nextLives;
              });

              // Push player back
              const knock = pPos.clone().sub(ePos).setY(0).normalize().multiplyScalar(4.2);
              playerState.position.add(knock);

              createSparks(pPos, 0xff2200, 10);
            }
          }
        }

        // --- DYNAMIC ENEMIES RANDOM SPAWNER ---
        if (!boss || !boss.active) {
          normalEnemySpawnTimer += dt;
          if (normalEnemySpawnTimer >= nextNormalEnemySpawnTime) {
            normalEnemySpawnTimer = 0;
            nextNormalEnemySpawnTime = 1.0 + Math.random() * 2.0; // 1-3 seconds
            
            const activeCount = enemies.filter(e => !e.dying && e.respawnTimer <= 0).length;
            if (activeCount < 12) {
              spawnEnemy(enemies.length, false, true);
            }
          }
        }

        // --- BOSS STATE & ATTACK LOOPS ---
        if (boss && boss.active && !boss.defeated) {
          boss.timer -= dt;

          // Update animation columns
          boss.animTimer += dt;
          if (boss.animTimer >= 1 / boss.animFps) {
            boss.animTimer = 0;
            boss.animCol = (boss.animCol + 1) % 4;
          }

          // Dynamic scale visual warning indicator (expand-shrink step)
          if (boss.patternState === 'charging') {
            boss.pulseTimer += dt * 10.0;
            boss.pulseScale = 6.0 + Math.sin(boss.pulseTimer) * 1.5;
          } else {
            boss.pulseScale = 6.0 + Math.sin(clock.getElapsedTime() * 3.5) * 0.25;
          }
          boss.sprite.scale.set(boss.pulseScale, boss.pulseScale, 1.0);

          if (boss.patternState === 'dying') {
            boss.dyingTimer -= dt;
            boss.sprite.rotation.z += dt * 10.0;
            boss.sprite.position.addScaledVector(boss.dyingVel, dt);

            // Flash red/white rapid sequence
            if (Math.floor(clock.getElapsedTime() * 25) % 2 === 0) {
              boss.sprite.material.color.setHex(0xffffff);
            } else {
              boss.sprite.material.color.setHex(0xff3300);
            }

            if (boss.dyingTimer <= 0) {
              scene.remove(boss.sprite);
              boss.defeated = true;
              boss.active = false;
              createSparks(boss.sprite.position, 0xff00ea, 45);
              audio.playSFX('victory');

              // Create gorgeous glowing cyan warp portal at center
              const portalGroup = new THREE.Group();
              const portalGeo = new THREE.RingGeometry(0.1, 2.2, 32);
              const portalMat = new THREE.MeshBasicMaterial({
                color: 0x00f3ff,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.85,
                blending: THREE.AdditiveBlending
              });
              const portalMesh = new THREE.Mesh(portalGeo, portalMat);
              portalMesh.rotation.x = -Math.PI / 2;
              portalMesh.position.y = 0.08;
              portalGroup.add(portalMesh);

              const coreGeo = new THREE.SphereGeometry(1.2, 16, 16);
              const coreMat = new THREE.MeshBasicMaterial({
                color: 0x3b82f6,
                transparent: true,
                opacity: 0.5,
                blending: THREE.AdditiveBlending
              });
              const coreMesh = new THREE.Mesh(coreGeo, coreMat);
              coreMesh.position.y = 1.0;
              portalGroup.add(coreMesh);

              portalGroup.position.set(0, 0.08, 0);
              scene.add(portalGroup);

              warpPortal = {
                mesh: portalGroup,
                position: new THREE.Vector3(0, 0.08, 0),
                active: true,
                pulseTimer: 0
              };
            }
          } else {
            // Boss AI loop
            const dirToPlayer = playerState.position.clone().sub(boss.sprite.position).setY(0);
            boss.facingLeft = dirToPlayer.x < 0;

            if (boss.patternState === 'idle') {
              boss.animRow = 0; // idle frame row
              boss.sprite.position.y = 3.5 + Math.sin(clock.getElapsedTime() * 2.2) * 0.35;
              
              if (boss.timer <= 0) {
                boss.patternState = 'moving';
                boss.timer = 1.2 + Math.random() * 0.8;
                
                // Rush close or far pattern
                const rushClose = Math.random() > 0.5;
                if (rushClose) {
                  const offset = new THREE.Vector3((Math.random() - 0.5) * 8.0, 0, (Math.random() - 0.5) * 8.0);
                  boss.targetPos.copy(playerState.position).add(offset).setY(3.5);
                } else {
                  const angle = Math.random() * Math.PI * 2;
                  boss.targetPos.set(Math.cos(angle) * 16.0, 3.5, Math.sin(angle) * 16.0);
                }
              }
            }
            else if (boss.patternState === 'moving') {
              boss.animRow = 1; // row 2 (moving/charge)
              boss.sprite.position.lerp(boss.targetPos, dt * 4.5);
              
              if (boss.timer <= 0 || boss.sprite.position.distanceTo(boss.targetPos) < 1.0) {
                boss.patternState = 'charging';
                boss.timer = 2.0; // Warnings pulsation phase
                boss.pulseTimer = 0;
                audio.playSFX('select');
              }
            }
            else if (boss.patternState === 'charging') {
              boss.animRow = 0;
              if (boss.timer <= 0) {
                boss.patternState = 'firing';
                boss.timer = 1.0;

                // Spawn circular fireballs targeting player's area
                const count = 3 + Math.floor(Math.random() * 2);
                for (let f = 0; f < count; f++) {
                  const target = playerState.position.clone();
                  if (f > 0) {
                    target.x += (Math.random() - 0.5) * 11.0;
                    target.z += (Math.random() - 0.5) * 11.0;
                  }
                  target.x = THREE.MathUtils.clamp(target.x, -22, 22);
                  target.z = THREE.MathUtils.clamp(target.z, -22, 22);
                  target.y = 0.05;

                  // Create flat circular warning ring on ground
                  const indGeo = new THREE.RingGeometry(0.1, 2.0, 32);
                  const indMat = new THREE.MeshBasicMaterial({
                    color: 0xff3300,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.35
                  });
                  const indMesh = new THREE.Mesh(indGeo, indMat);
                  indMesh.rotation.x = -Math.PI / 2;
                  indMesh.position.copy(target);
                  indMesh.position.y = 0.07;
                  scene.add(indMesh);

                  // Create Fireball Sphere
                  const fbGeo = new THREE.SphereGeometry(0.8, 16, 16);
                  const fbMat = new THREE.MeshBasicMaterial({
                    color: 0xff4500,
                    transparent: true,
                    opacity: 0.9,
                    blending: THREE.AdditiveBlending
                  });
                  const fbMesh = new THREE.Mesh(fbGeo, fbMat);
                  fbMesh.position.set(target.x, 22.0, target.z);
                  scene.add(fbMesh);

                  fireballs.push({
                    sprite: fbMesh,
                    indicator: indMesh,
                    targetPos: target,
                    position: fbMesh.position,
                    speed: 12.0 + Math.random() * 5.0,
                    exploded: false
                  });
                }
                audio.playSFX('shoot');
              }
            }
            else if (boss.patternState === 'firing') {
              boss.animRow = 1;
              if (boss.timer <= 0) {
                boss.patternState = 'idle';
                boss.timer = 1.5 + Math.random() * 1.5;
              }
            }

            // Damage blinking red/white logic
            if (boss.flashRedTimer > 0) {
              boss.flashRedTimer -= dt;
              if (boss.flashRedTimer <= 0) {
                boss.sprite.material.color.setHex(0xffffff);
              } else {
                boss.sprite.material.color.setHex(0xff3333);
              }
            }
            if (boss.flashWhiteTimer > 0) {
              boss.flashWhiteTimer -= dt;
              if (boss.flashWhiteTimer <= 0) {
                boss.sprite.material.color.setHex(0xffffff);
              } else {
                boss.sprite.material.color.setHex(0xffffff);
              }
            }

            // Handle Boss sprite sheet Repeat and Offsets
            if (boss.sprite.material && boss.sprite.material.map) {
              boss.sprite.material.map.offset.y = (1 - boss.animRow) * 0.5;
              if (boss.facingLeft) {
                boss.sprite.material.map.repeat.x = -0.25;
                boss.sprite.material.map.offset.x = (boss.animCol + 1) * 0.25;
              } else {
                boss.sprite.material.map.repeat.x = 0.25;
                boss.sprite.material.map.offset.x = boss.animCol * 0.25;
              }
            }
          }
        }

        // --- FIREBALLS FALLING PROCESSOR ---
        for (let i = fireballs.length - 1; i >= 0; i--) {
          const fb = fireballs[i];
          fb.position.y -= fb.speed * dt;

          const pct = THREE.MathUtils.clamp((22.0 - fb.position.y) / 21.5, 0, 1);
          if (fb.indicator.material instanceof THREE.Material) {
            fb.indicator.material.opacity = 0.25 + pct * 0.55;
          }
          fb.indicator.scale.set(1.1 - pct * 0.25, 1.1 - pct * 0.25, 1.0);

          // Impact collision
          if (fb.position.y <= 0.5) {
            scene.remove(fb.sprite);
            scene.remove(fb.indicator);
            createSparks(fb.targetPos, 0xff5500, 15);
            audio.playSFX('hit');

            // Apply explosion impact damage to player
            const dist = playerState.position.distanceTo(fb.targetPos);
            if (dist < 2.0) {
              setLives(prev => {
                const nextLives = prev - 1;
                if (nextLives <= 0) {
                  setGameState('gameover');
                  audio.playSFX('gameover');
                } else {
                  audio.playSFX('hit');
                }
                return nextLives;
              });
              createSparks(playerState.position, 0xff0000, 15);
            }

            fireballs.splice(i, 1);
          }
        }

        // --- WARP PORTAL TELEPORTATION ---
        if (warpPortal && warpPortal.active) {
          warpPortal.pulseTimer += dt * 4.0;
          const pulse = 1.0 + Math.sin(warpPortal.pulseTimer) * 0.12;
          warpPortal.mesh.scale.set(pulse, pulse, pulse);
          warpPortal.mesh.rotation.y += dt * 1.5;

          const dist = playerState.position.distanceTo(warpPortal.position);
          if (dist < 1.6) {
            warpPortal.active = false;
            scene.remove(warpPortal.mesh);
            setGameState('ending');
            audio.playSFX('victory');
          }
        }

        // Rotates decorative scene crystals
        sceneryGroup.children.forEach(child => {
          if (child.name.startsWith('crystal_')) {
            child.rotation.y += dt * 1.2;
            child.rotation.x += dt * 0.4;
          }
        });

        // --- 7. CAMERA SMOOTH FOLLOW HERO ---
        const targetCamX = playerState.position.x;
        const targetCamY = playerState.position.y + 6.5;
        const targetCamZ = playerState.position.z + 10.5;

        camera.position.x += (targetCamX - camera.position.x) * 4.5 * dt;
        camera.position.y += (targetCamY - camera.position.y) * 4.5 * dt;
        camera.position.z += (targetCamZ - camera.position.z) * 4.5 * dt;

        camera.lookAt(playerState.position.x, playerState.position.y, playerState.position.z);
      }

      // Render
      renderer.render(scene, camera);
      animFrameId = requestAnimationFrame(tick);
    };

    tick();

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth;
      height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // Initial sync keydown tracking from parent props
    const syncKeys = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = true;
    };
    const syncKeysUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };
    window.addEventListener('keydown', syncKeys);
    window.addEventListener('keyup', syncKeysUp);

    // Cleanup
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDownLocal);
      window.removeEventListener('keydown', syncKeys);
      window.removeEventListener('keyup', syncKeysUp);
      
      // Clean up meshes
      scene.clear();
      renderer.dispose();
    };
  }, [gameState]);

  // Handle Ending Scene Animations
  useEffect(() => {
    if (gameState !== 'ending') return;

    setDialogueIndex(0);
    setNpcWalkCompleted(false);
    setNpcPositionX(100);
    setEndingFinished(false);

    let walkInterval: NodeJS.Timeout;
    let frameInterval: NodeJS.Timeout;

    // Walk interval: moves NPC from 100% to 68%
    walkInterval = setInterval(() => {
      setNpcPositionX(prev => {
        if (prev <= 68) {
          clearInterval(walkInterval);
          setNpcWalkCompleted(true);
          return 68;
        }
        return prev - 0.8;
      });
    }, 30);

    // Frame animation interval
    frameInterval = setInterval(() => {
      setNpcFrame(prev => (prev + 1) % 4);
    }, 130);

    return () => {
      clearInterval(walkInterval);
      clearInterval(frameInterval);
    };
  }, [gameState]);

  // Handle Typewriter effect for dialogue lines
  useEffect(() => {
    if (gameState !== 'ending') return;
    if (dialogueIndex >= dialogueLines.length) return;

    const fullText = dialogueLines[dialogueIndex].text;
    setTypedText('');
    let idx = 0;
    const interval = setInterval(() => {
      setTypedText(fullText.slice(0, idx + 1));
      idx++;
      if (idx >= fullText.length) {
        clearInterval(interval);
      }
    }, 25);

    return () => clearInterval(interval);
  }, [dialogueIndex, gameState]);

  const handleProgress = () => {
    if (gameState !== 'ending' || !npcWalkCompleted || endingFinished) return;
    
    const fullText = dialogueLines[dialogueIndex].text;
    if (typedText.length < fullText.length) {
      setTypedText(fullText);
    } else {
      audio.playSFX('select');
      if (dialogueIndex < dialogueLines.length - 1) {
        setDialogueIndex(prev => prev + 1);
      } else {
        setEndingFinished(true);
      }
    }
  };

  // Handle keyboard listener to advance dialogues in Ending screen
  useEffect(() => {
    if (gameState !== 'ending') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleProgress();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState, npcWalkCompleted, endingFinished, dialogueIndex, typedText]);

  // Handle restarting the game
  const handleRestart = () => {
    audio.playSFX('select');
    setScore(0);
    setLives(5);
    setEnemiesKilled(0);
    setGameState('playing');
  };

  // Joystick handlers for mobile users
  const handleJoystickMove = (clientX: number, clientY: number, rect: DOMRect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    const maxRadius = rect.width / 2;
    const strength = Math.min(dist / maxRadius, 1.0);
    
    if (dist === 0) {
      joystickStateRef.current = { x: 0, y: 0 };
    } else {
      joystickStateRef.current = {
        x: (dx / dist) * strength,
        y: (dy / dist) * strength
      };
    }
  };

  const handleJoystickEnd = () => {
    joystickStateRef.current = { x: 0, y: 0 };
  };

  return (
    <div 
      className="relative w-full h-screen bg-[#030308] flex flex-col justify-between overflow-hidden select-none"
      id="game-viewport-container"
    >
      {/* 3D WEBGL CONTAINER (Viewport Full Screen) */}
      <div 
        ref={containerRef} 
        className="absolute inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing"
        id="three-canvas-holder"
      />

      {/* DYNAMIC SCANNERS & CRT GRAPHICS (Overlay filter) */}
      {videoSettings.scanlines && (
        <div className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,24,38,0)_97%,rgba(0,0,0,0.18)_97%)] bg-[size:100%_4px] mix-blend-overlay opacity-50" />
      )}

      {/* TOP IN-GAME HUD STATUS BAR */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-4 md:px-6 pt-4 flex justify-between items-center pointer-events-none select-none">
        
        {/* Lives Counter & Status */}
        <div className="flex items-center gap-3 bg-black/60 border border-white/10 px-4 py-2 rounded-xl backdrop-blur-md pointer-events-auto">
          <div className="flex flex-col">
            <span className="text-[9px] tracking-wider text-gray-400 font-mono uppercase">SYSTEM ARMOR</span>
            <div className="flex gap-1.5 mt-0.5">
              {[...Array(5)].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-5 h-2 rounded transition-all duration-300 ${
                    i < lives 
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]' 
                      : 'bg-white/10'
                  }`} 
                />
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Score Indicator */}
        <div className="flex flex-col items-center bg-black/60 border border-white/10 px-5 py-1.5 rounded-xl backdrop-blur-md">
          <span className="text-[9px] tracking-[0.2em] text-cyan-400 font-mono font-bold uppercase animate-pulse">RUNNING EXPERIMENT</span>
          <span className="text-xl md:text-2xl font-mono font-black text-white tracking-widest leading-none mt-0.5">
            {String(score).padStart(6, '0')}
          </span>
        </div>

        {/* Records best highscore */}
        <div className="flex items-center gap-2 bg-black/60 border border-white/10 px-4 py-2 rounded-xl backdrop-blur-md">
          <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
          <div className="flex flex-col font-mono">
            <span className="text-[8px] text-gray-500 uppercase tracking-widest leading-none">HIGH SCORE</span>
            <span className="text-xs text-yellow-400 font-black tracking-wide leading-none mt-1">{highScore} PTS</span>
          </div>
        </div>

      </div>

      {/* BOSS WARNING & PROGRESS INDICATORS */}
      <div className="relative z-20 w-full max-w-md mx-auto px-4 pointer-events-none select-none">
        {enemiesKilled < 10 ? (
          <div className="bg-black/70 border border-cyan-500/25 px-4 py-2 rounded-full backdrop-blur-md text-center shadow-[0_0_15px_rgba(6,182,212,0.15)] flex items-center justify-between mt-2">
            <span className="text-[9px] tracking-wider text-cyan-400 font-mono uppercase">BOSS WARP SYNC</span>
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-16 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-cyan-400 rounded-full transition-all duration-300" style={{ width: `${(enemiesKilled / 10) * 100}%` }} />
              </div>
              <span className="text-[10px] font-mono font-bold text-cyan-400">{enemiesKilled}/10 KILLS</span>
            </div>
          </div>
        ) : bossHp > 0 ? (
          <div className="bg-black/90 border border-red-500/35 p-3.5 rounded-xl backdrop-blur-md text-center shadow-[0_0_25px_rgba(239,68,68,0.25)] mt-2">
            <div className="flex justify-between items-center text-[10px] font-mono font-black text-red-500 uppercase tracking-widest mb-1.5">
              <span className="animate-pulse">🚨 CRITICAL THREAT: APOCALYPTIC BOSS</span>
              <span>HP {bossHp}/15</span>
            </div>
            <div className="w-full bg-red-950/40 h-3 rounded-full overflow-hidden border border-red-500/20 shadow-inner">
              <div 
                className="h-full bg-gradient-to-r from-red-600 to-amber-500 shadow-[0_0_10px_rgba(239,68,68,0.8)] transition-all duration-300 rounded-full" 
                style={{ width: `${(bossHp / 15) * 100}%` }} 
              />
            </div>
          </div>
        ) : (
          <div className="bg-black/95 border border-cyan-400/40 p-4 rounded-xl backdrop-blur-lg text-center shadow-[0_0_30px_rgba(34,211,238,0.3)] mt-2 animate-bounce">
            <div className="text-[11px] font-mono font-black text-cyan-400 uppercase tracking-widest animate-pulse">
              🌀 WARP PORTAL OPENED AT ARENA CENTER!
            </div>
            <div className="text-[9px] font-mono text-gray-400 mt-1 uppercase">
              WALK INTO THE SWIRLING CYAN PORTAL TO ESCAPE & WIN!
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROL OVERLAY / KEY HELPER (Interactive dashboard) */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-4 md:px-6 pb-6 flex flex-col md:flex-row justify-between items-end gap-4 pointer-events-none">
        
        {/* Joystick on Mobile screens (Left Column) */}
        <div className="pointer-events-auto flex gap-4 items-center">
          
          {/* Mobile D-Pad Virtual Pad */}
          <div className="block md:hidden">
            <div 
              className="relative w-32 h-32 bg-black/70 border-2 border-white/15 rounded-full backdrop-blur-lg flex items-center justify-center shadow-xl Touch-action-none"
              onTouchMove={(e) => {
                const touch = e.touches[0];
                const rect = e.currentTarget.getBoundingClientRect();
                handleJoystickMove(touch.clientX, touch.clientY, rect);
              }}
              onTouchEnd={handleJoystickEnd}
            >
              <div 
                className="w-12 h-12 bg-blue-600 border border-cyan-400 rounded-full flex items-center justify-center shadow-lg transition-transform"
                style={{
                  transform: `translate(${joystickStateRef.current.x * 30}px, ${joystickStateRef.current.y * 30}px)`
                }}
              >
                <Compass className="w-5 h-5 text-cyan-200 animate-spin-slow" />
              </div>
              <span className="absolute text-[8px] text-gray-500 font-bold uppercase tracking-widest top-2">WALK</span>
            </div>
          </div>

          {/* Desktop HUD keys helper */}
          <div className="hidden md:flex flex-col gap-1.5 bg-black/60 border border-white/10 p-3 rounded-xl backdrop-blur-md">
            <div className="flex items-center gap-2 text-[10px] text-gray-400 font-mono font-bold uppercase">
              <Keyboard className="w-4 h-4 text-blue-400" />
              <span>Keyboard Pilot Manual:</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono mt-1 text-gray-200">
              <div className="flex gap-1">
                <span className="px-1.5 py-0.5 bg-white/10 border border-white/20 rounded font-bold">W</span>
                <span className="px-1.5 py-0.5 bg-white/10 border border-white/20 rounded font-bold">A</span>
                <span className="px-1.5 py-0.5 bg-white/10 border border-white/20 rounded font-bold">S</span>
                <span className="px-1.5 py-0.5 bg-white/10 border border-white/20 rounded font-bold">D</span>
              </div>
              <span className="text-gray-500 uppercase">/ Arrows to Glide (8-Directions)</span>
            </div>
          </div>

        </div>

        {/* Action Panel Indicators & Buttons (Right Column) */}
        <div className="pointer-events-auto flex items-center gap-4">
          
          {/* Action A: Laser Fist Punch */}
          <button
            onTouchStart={() => {
              keysPressedRef.current['KeyP'] = true;
              setTimeout(() => { keysPressedRef.current['KeyP'] = false; }, 50);
            }}
            onMouseDown={() => {
              keysPressedRef.current['KeyP'] = true;
              setTimeout(() => { keysPressedRef.current['KeyP'] = false; }, 50);
            }}
            className={`group relative flex flex-col items-center justify-center w-16 h-16 rounded-full border-2 transition-all select-none active:scale-95 shadow-lg
              ${punchCooldown > 0 
                ? 'bg-red-950/40 border-red-500 text-red-500 cursor-not-allowed opacity-60' 
                : 'bg-black/85 border-pink-500 hover:bg-pink-950/20 text-pink-400 shadow-[0_0_15px_rgba(236,72,153,0.3)] hover:shadow-[0_0_20px_rgba(236,72,153,0.5)]'
              }
            `}
            title="Attack / Laser Fist [P]"
          >
            <Target className="w-5 h-5 shrink-0 animate-pulse" />
            <span className="text-[8px] font-bold tracking-widest uppercase mt-1">Punch [P]</span>
            {punchCooldown > 0 && (
              <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping pointer-events-none" />
            )}
          </button>

          {/* Action B: Expanding Energy Ring */}
          <button
            onTouchStart={() => {
              keysPressedRef.current['KeyO'] = true;
              setTimeout(() => { keysPressedRef.current['KeyO'] = false; }, 50);
            }}
            onMouseDown={() => {
              keysPressedRef.current['KeyO'] = true;
              setTimeout(() => { keysPressedRef.current['KeyO'] = false; }, 50);
            }}
            className={`group relative flex flex-col items-center justify-center w-16 h-16 rounded-full border-2 transition-all select-none active:scale-95 shadow-lg
              ${skillCooldown > 0 
                ? 'bg-cyan-950/40 border-cyan-500 text-cyan-500 cursor-not-allowed opacity-60' 
                : 'bg-black/85 border-cyan-400 hover:bg-cyan-950/20 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_20px_rgba(6,182,212,0.5)]'
              }
            `}
            title="Spawns Energy Blast Ring [O]"
          >
            <Zap className="w-5 h-5 shrink-0 text-cyan-400 animate-bounce" />
            <span className="text-[8px] font-bold tracking-widest uppercase mt-1">Blast [O]</span>
            {skillCooldown > 0 && (
              <div className="absolute inset-0 bg-cyan-400/20 rounded-full animate-ping pointer-events-none" />
            )}
          </button>

          {/* Quick Action Navigation button */}
          <button 
            onClick={() => { audio.playSFX('select'); onBackToMenu(); }}
            className="flex flex-col items-center justify-center w-12 h-12 bg-black/80 border border-white/10 rounded-xl text-gray-400 hover:text-white transition-all hover:bg-white/5 shadow-md"
            title="Exit Run"
          >
            <Home className="w-4.5 h-4.5" />
            <span className="text-[7px] font-mono tracking-widest uppercase mt-1">Exit</span>
          </button>

        </div>

      </div>

      {/* GAME OVER DIALOG MODAL PANEL */}
      {gameState === 'gameover' && (
        <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-40 select-none">
          <div className="bg-gradient-to-b from-[#0a0a16] to-[#04040a] border-2 border-red-500/40 p-8 rounded-2xl text-center shadow-[0_0_50px_rgba(239,68,68,0.3)] max-w-sm w-full relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-red-500 animate-pulse" />

            <h2 className="text-3xl font-black font-sans text-red-500 tracking-widest uppercase mb-1">
              RUN TERMINATED
            </h2>
            <p className="font-mono text-gray-500 text-[10px] uppercase tracking-widest mb-6">
              Cyber Core collapsed or depleted
            </p>

            <div className="bg-black/60 border border-white/5 p-4 rounded-xl space-y-3 mb-6 font-mono text-sm text-left">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 uppercase text-xs">Run Score:</span>
                <span className="text-cyan-400 font-black text-base">{score} PTS</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 uppercase text-xs">Best Score:</span>
                <span className="text-yellow-400 font-black text-base">{highScore} PTS</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleRestart}
                className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2"
                id="btn-gameover-retry"
              >
                <RotateCcw className="w-4 h-4" />
                Initialize Next Run
              </button>
              <button
                onClick={() => { audio.playSFX('select'); onBackToMenu(); }}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 text-gray-300 font-mono text-xs uppercase tracking-wider rounded-xl border border-white/10"
                id="btn-gameover-home"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME ENDING SCENE PANEL */}
      {gameState === 'ending' && (
        <div className="absolute inset-0 bg-[#020208] flex flex-col items-center justify-between z-50 select-none overflow-hidden p-6 font-sans">
          
          {/* Neon Space Grids & Starfield Atmosphere Background */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(16,185,129,0.08),rgba(0,0,0,0))] z-0 pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1),transparent_80%)] z-0 pointer-events-none" />
          <div className="absolute bottom-0 left-0 right-0 h-48 bg-[linear-gradient(rgba(34,211,238,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.08)_1px,transparent_1px)] bg-[size:40px_40px] origin-bottom [transform:perspective(400px)_rotateX(60deg)] z-0 pointer-events-none" />
          
          {/* Header Bar */}
          <div className="relative z-10 w-full max-w-5xl flex justify-between items-center text-gray-500 font-mono text-[9px] uppercase tracking-[0.2em]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-emerald-400">MISSION ENEMY CLEAR: ESCAPE SYNCHRONIZED</span>
            </div>
            <span>STORY EPILOGUE</span>
          </div>

          {!endingFinished ? (
            <>
              {/* Character Stage Layout */}
              <div className="relative z-10 flex-1 w-full flex items-end justify-center pb-24 max-w-4xl mx-auto">
                
                {/* LEFT SPEAKER: HERO */}
                <div 
                  className={`absolute left-[15%] md:left-[22%] bottom-6 flex flex-col items-center transition-all duration-500 ${
                    dialogueLines[dialogueIndex].side === 'left' ? 'scale-110 opacity-100' : 'scale-95 opacity-50'
                  }`}
                >
                  {/* Glowing Name Scanner */}
                  <div className="absolute top-[-25px] w-12 h-1 bg-cyan-400/40 rounded-full blur-sm animate-pulse" />
                  <div className="absolute top-[-22px] text-[8px] font-mono text-cyan-400 font-bold tracking-widest uppercase opacity-75">HERO</div>

                  {/* HTML/CSS Cyber Armor Hero visual card */}
                  <div className="relative flex flex-col items-center scale-110 md:scale-125 origin-bottom animate-bounce" style={{ animationDuration: '3s' }}>
                    <div className="w-24 h-44 flex flex-col items-center relative">
                      {/* Space Helmet */}
                      <div className="w-16 h-16 bg-[#1e293b] border-2 border-cyan-400 rounded-full relative shadow-[0_0_20px_rgba(34,211,238,0.4)] flex items-center justify-center">
                        <div className="w-12 h-3.5 bg-cyan-400 rounded-full shadow-[0_0_12px_rgba(34,211,238,0.9)] animate-pulse" />
                        <div className="absolute left-[-4px] w-2.5 h-6 bg-amber-400 border border-amber-300 rounded-l" />
                        <div className="absolute right-[-4px] w-2.5 h-6 bg-amber-400 border border-amber-300 rounded-r" />
                      </div>

                      {/* Neck */}
                      <div className="w-6 h-3 bg-slate-700 border-x border-slate-600" />

                      {/* Torso Heavy Armor */}
                      <div className="w-20 h-24 bg-[#0f172a] border-2 border-white rounded-xl relative shadow-[0_0_15px_rgba(255,255,255,0.1)] flex flex-col items-center pt-3">
                        <div className="absolute left-[-8px] top-[-2px] w-5 h-7 bg-blue-500 border border-blue-400 rounded-t-lg shadow-md" />
                        <div className="absolute right-[-8px] top-[-2px] w-5 h-7 bg-blue-500 border border-blue-400 rounded-t-lg shadow-md" />

                        {/* Gold Core Reactor */}
                        <div className="w-7 h-7 bg-amber-400 rounded-full border-2 border-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.85)] flex items-center justify-center animate-ping" style={{ animationDuration: '2s' }} />
                        <div className="w-7 h-7 bg-amber-400 rounded-full border-2 border-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.85)] absolute top-3 flex items-center justify-center">
                          <div className="w-3 h-3 bg-white rounded-full" />
                        </div>

                        {/* Lines */}
                        <div className="w-12 h-1 bg-slate-600/50 rounded mt-5" />
                        <div className="w-8 h-1 bg-slate-600/50 rounded mt-1" />
                      </div>

                      {/* Booster jets at bottom */}
                      <div className="absolute left-[-16px] bottom-12 w-4 h-12 bg-gradient-to-t from-transparent via-amber-500 to-red-600 rounded-b-full blur-[1px] animate-pulse" />
                      <div className="absolute right-[-16px] bottom-12 w-4 h-12 bg-gradient-to-t from-transparent via-amber-500 to-red-600 rounded-b-full blur-[1px] animate-pulse" />
                    </div>
                  </div>
                </div>

                {/* RIGHT SPEAKER: MIRA */}
                <div 
                  className={`absolute bottom-6 flex flex-col items-center transition-all duration-300 ${
                    dialogueLines[dialogueIndex].side === 'right' ? 'scale-110 opacity-100' : 'scale-95 opacity-50'
                  }`}
                  style={{ left: `${npcPositionX}%`, transform: 'translateX(-50%)' }}
                >
                  {/* Glowing Name Scanner */}
                  <div className="absolute top-[-25px] w-12 h-1 bg-fuchsia-400/40 rounded-full blur-sm animate-pulse" />
                  <div className="absolute top-[-22px] text-[8px] font-mono text-fuchsia-400 font-bold tracking-widest uppercase opacity-75">
                    {npcWalkCompleted ? 'MIRA' : 'MIRA APPROACHING...'}
                  </div>

                  {/* Spritesheet NPC */}
                  <div 
                    className="relative w-[192px] h-[384px] select-none scale-110 md:scale-125 origin-bottom"
                    style={{
                      backgroundImage: "url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')",
                      backgroundRepeat: 'no-repeat',
                      backgroundSize: '768px 768px',
                      backgroundPositionX: `-${npcFrame * 192}px`,
                      backgroundPositionY: `-${(npcWalkCompleted ? 0 : 1) * 384}px`,
                      imageRendering: 'pixelated'
                    }}
                  />
                </div>

              </div>

              {/* RPG Retro Dialogue Box */}
              <div className="relative z-10 w-full max-w-4xl bg-black/95 border-2 p-5 md:p-6 rounded-2xl shadow-xl flex flex-col pointer-events-auto backdrop-blur-md mb-8 transition-colors duration-500 cursor-pointer"
                onClick={handleProgress}
                style={{
                  borderColor: dialogueLines[dialogueIndex].speaker === 'MIRA' ? 'rgba(244,63,94,0.45)' : 'rgba(34,211,238,0.45)',
                  boxShadow: dialogueLines[dialogueIndex].speaker === 'MIRA' ? '0 0 25px rgba(244,63,94,0.15)' : '0 0 25px rgba(34,211,238,0.15)'
                }}
              >
                {/* Speaker Tag Name */}
                <div className={`px-4 py-1.5 rounded-md font-mono text-xs font-black tracking-widest uppercase inline-block mb-3 border self-start ${
                  dialogueLines[dialogueIndex].speaker === 'MIRA' 
                    ? 'bg-fuchsia-950/60 text-fuchsia-400 border-fuchsia-500/40 shadow-[0_0_10px_rgba(240,46,170,0.2)]'
                    : 'bg-cyan-950/60 text-cyan-400 border-cyan-400/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                }`}>
                  {dialogueLines[dialogueIndex].speaker}
                </div>

                {/* Main Dialog text with typewriter effect */}
                <p className="text-gray-100 font-mono text-xs md:text-sm leading-relaxed min-h-[54px] tracking-wide select-none">
                  {npcWalkCompleted ? typedText : "..."}
                </p>

                {/* Dialogue Advance Action Guide */}
                {npcWalkCompleted && (
                  <div className="absolute bottom-4 right-5 flex items-center gap-1.5 opacity-60 animate-pulse text-[8px] font-mono tracking-wider text-gray-400 uppercase">
                    <span>{dialogueIndex === dialogueLines.length - 1 ? "FINISH STORY" : "TAP SCREEN / SPACE TO ADVANCE"}</span>
                    <span className="w-2 h-2 bg-white rounded-full" />
                  </div>
                )}
              </div>
            </>
          ) : (
            /* SPELLBINDING "FINISH" SCREEN PANEL */
            <div className="relative z-10 flex-1 w-full max-w-xl flex flex-col items-center justify-center text-center px-4">
              <div className="relative mb-6">
                <div className="absolute -inset-4 bg-cyan-400/25 rounded-full blur-xl animate-pulse" />
                <div className="w-20 h-20 bg-gradient-to-tr from-cyan-950 to-blue-900 border border-cyan-400/40 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(34,211,238,0.5)]">
                  <Trophy className="w-10 h-10 text-cyan-300" />
                </div>
              </div>

              {/* Elegant Display Heading */}
              <h1 className="text-5xl md:text-6xl font-black font-sans bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent tracking-widest uppercase mb-1 drop-shadow-md">
                FINISH
              </h1>
              <p className="font-mono text-cyan-500 text-[10px] uppercase tracking-[0.3em] mb-8">
                CYBER EPILOGUE ARCHIVE SYNCED
              </p>

              {/* Summary Stats Table */}
              <div className="w-full bg-black/75 border border-cyan-500/20 p-5 rounded-2xl mb-8 space-y-3.5 text-left font-mono text-sm max-w-md shadow-2xl backdrop-blur-md">
                <div className="flex justify-between items-center pb-2 border-b border-cyan-500/10">
                  <span className="text-gray-500 uppercase text-xs">Purge Status:</span>
                  <span className="text-emerald-400 font-bold uppercase text-xs bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.15)] animate-pulse">SUCCESSFUL</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 uppercase text-xs">Final Purge Score:</span>
                  <span className="text-cyan-400 font-black text-lg">{score} PTS</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 uppercase text-xs">Personal Best:</span>
                  <span className="text-yellow-400 font-black text-base">{highScore} PTS</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-cyan-500/10 text-[10px] text-gray-400">
                  <span>WORLD SEED:</span>
                  <span className="text-gray-500">CYBER_KNIGHT_EPILOGUE_01</span>
                </div>
              </div>

              {/* Action Buttons to Title or restart */}
              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
                <button
                  onClick={() => { audio.playSFX('select'); onBackToMenu(); }}
                  className="flex-1 py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs font-bold uppercase tracking-widest rounded-xl shadow-lg transition-all border border-cyan-400/20 flex items-center justify-center gap-2"
                  id="btn-ending-title"
                >
                  <Home className="w-4 h-4" />
                  Back to Title
                </button>
                <button
                  onClick={handleRestart}
                  className="px-6 py-3.5 bg-white/5 hover:bg-white/10 text-gray-300 font-mono text-xs font-bold uppercase tracking-widest rounded-xl border border-white/10 transition-all flex items-center justify-center gap-2"
                  id="btn-ending-restart"
                >
                  <RotateCcw className="w-4 h-4" />
                  Restart Run
                </button>
              </div>
            </div>
          )}

          {/* Footer bar */}
          <div className="relative z-10 w-full max-w-5xl flex justify-between text-gray-600 font-mono text-[8px] uppercase tracking-wider">
            <span>PRESS [SPACE] OR CLICK TO ADVANCE</span>
            <span>CYBER_CORE_SECURE_100_PERCENT</span>
          </div>

        </div>
      )}

      {/* GAME VICTORY DIALOG MODAL PANEL */}
      {gameState === 'victory' && (
        <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-40 select-none">
          <div className="bg-gradient-to-b from-[#061616] to-[#010a0a] border-2 border-cyan-400/50 p-8 rounded-2xl text-center shadow-[0_0_60px_rgba(34,211,238,0.35)] max-w-sm w-full relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-cyan-400 animate-pulse" />

            <div className="w-16 h-16 bg-cyan-950/50 border border-cyan-400/40 rounded-full flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <Trophy className="w-8 h-8 text-cyan-300 animate-bounce" />
            </div>

            <h2 className="text-3xl font-black font-sans text-cyan-400 tracking-widest uppercase mb-1 animate-pulse">
              CONGRATULATIONS
            </h2>
            <p className="font-mono text-cyan-500/80 text-[10px] uppercase tracking-widest mb-6">
              Escaped Cyber Dimension successfully!
            </p>

            <div className="bg-black/60 border border-cyan-500/10 p-4 rounded-xl space-y-3 mb-6 font-mono text-sm text-left">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 uppercase text-xs">Final Score:</span>
                <span className="text-cyan-400 font-black text-base">{score} PTS</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 uppercase text-xs">Boss Threat:</span>
                <span className="text-red-400 font-black text-xs uppercase bg-red-950/60 border border-red-500/30 px-2 py-0.5 rounded animate-pulse">ELIMINATED</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 uppercase text-xs">Arena Best:</span>
                <span className="text-yellow-400 font-black text-base">{highScore} PTS</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleRestart}
                className="flex-1 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg flex items-center justify-center gap-2"
                id="btn-victory-retry"
              >
                <RotateCcw className="w-4 h-4" />
                Start Next Run
              </button>
              <button
                onClick={() => { audio.playSFX('select'); onBackToMenu(); }}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 text-gray-300 font-mono text-xs uppercase tracking-wider rounded-xl border border-white/10"
                id="btn-victory-home"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
