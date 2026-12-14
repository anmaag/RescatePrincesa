import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { getHDRI, preloadAssets } from './assets.js?v=21';
import { sound } from './audio.js?v=21';
import { Controls } from './controls.js?v=17';
import { getJoke } from './jokes.js?v=17';
import { LEVELS } from './levels.js?v=20';
import {
  DECOR_COLLIDERS,
  createAmbientDust,
  createBouncePad,
  createCastleTower,
  createCheckpoint,
  createColaCan,
  createDecoration,
  createEnemy,
  createEnvelope,
  createHeartGeometry,
  createHero,
  createPepsiCan,
  createPlatform,
  createPortal,
  createPrincess,
  createProjectile,
  createRoyalBed,
  createSoccerBall,
  setHeroTheme,
} from './models.js?v=21';
import {
  createEnvironmentMap,
  createSkyDecor,
  createSkyDome,
  getTexture,
  getTextureSet,
} from './textures.js?v=20';

// Referencias DOM
const canvas = document.getElementById('game-canvas');
const hudLevel = document.getElementById('hud-level');
const hudLives = document.getElementById('hud-lives');
const hudEnvelopes = document.getElementById('hud-envelopes');
const toastEl = document.getElementById('toast');
const speechEl = document.getElementById('borja-speech');
const speechTagEl = speechEl?.querySelector('.speech-tag');
const speechTextEl = document.getElementById('borja-speech-text');

const btnMute = document.getElementById('btn-mute');
const btnCamReset = document.getElementById('btn-cam-reset');
const btnPause = document.getElementById('btn-pause');
const btnShop = document.getElementById('btn-shop');
const btnJoke = document.getElementById('btn-joke');

const modalStart = document.getElementById('modal-start');
const modalShop = document.getElementById('modal-shop');
const modalPause = document.getElementById('modal-pause');
const modalGameOver = document.getElementById('modal-gameover');
const modalLevelClear = document.getElementById('modal-levelclear');
const modalVictory = document.getElementById('modal-victory');

const shopBalanceEl = document.getElementById('shop-balance');
const shopListEl = document.getElementById('shop-list');
const clearStatsEl = document.getElementById('clear-stats');
const clearStoryEl = document.getElementById('clear-story');
const victoryStatsEl = document.getElementById('victory-stats');
const btnDashIcon = document.getElementById('btn-dash-icon');
const btnDashLabel = document.getElementById('btn-dash-label');
const cinemaBarsEl = document.getElementById('cinema-bars');
const cutsceneControlsEl = document.getElementById('cutscene-controls');
const cutsceneProgressEl = document.getElementById('cutscene-progress');
const btnCutscenePause = document.getElementById('btn-cutscene-pause');
const btnCutsceneNext = document.getElementById('btn-cutscene-next');
const btnCutsceneSkip = document.getElementById('btn-cutscene-skip');

// Escena Three.js con renderizado PBR estilizado
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.environment = createEnvironmentMap(renderer);
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 280);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 0.78);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.38);
dirLight.position.set(18, 32, 20);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.bias = -0.0004;
dirLight.shadow.normalBias = 0.02;
dirLight.shadow.camera.near = 2;
dirLight.shadow.camera.far = 110;
const d = 24;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);
scene.add(dirLight.target);

// Luz de recorte (rim light) para separar personajes del fondo
const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.52);
rimLight.position.set(-16, 14, -22);
scene.add(rimLight);

// Post-procesado PBR con Bloom sutil y tone mapping final
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.24,
  0.42,
  0.88
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Controles
const controls = new Controls({
  canvas,
  joystickZone: document.getElementById('joystick-zone'),
  joystickKnob: document.getElementById('joystick-knob'),
  btnJump: document.getElementById('btn-jump'),
  btnDash: document.getElementById('btn-dash'),
  onPause: () => {
    if (state.mode === 'playing') pauseGame();
    else if (state.mode === 'paused' && modalPause.open) modalPause.close('resume');
  },
});

// Estado global del juego
const state = {
  mode: 'menu', // 'menu' | 'playing' | 'paused' | 'victory' | 'ended'
  levelIndex: 0,
  lives: 3,
  maxLives: 5,
  envelopes: 0,
  levelEnvelopes: 0,
  goalsScored: 0,
  totalEnvelopes: 0,
  levelTime: 0,
  timeRemaining: null,
  portalUnlocked: true,
  totalTime: 0,
  upgrades: {
    speed: 0,
    jump: 0,
    dash: 0,
  },
  cameraYaw: 0,
  cameraShake: 0,
  toastTimer: 0,
  speechTimer: 0,
  autoJokeTimer: 14,
  victoryTimer: 0,
  victoryBeat: 0,
  victoryBeatTimer: 0,
  victoryPaused: false,
  victoryHeartTimer: 0,
};

const UPGRADE_DEFS = [
  { id: 'speed', name: '🥤 Pack de Coca-Cola', desc: 'Borja corre un 16% más rápido', cost: 3, max: 3 },
  { id: 'jump', name: '🦘 Salto Cohete', desc: 'Salto un 11% más alto y potente', cost: 4, max: 3 },
  { id: 'dash', name: '🚬 Calada de Marlboro', desc: 'Impulso más largo y recarga rápida', cost: 4, max: 3 },
  { id: 'life', name: '❤️ Vida Extra', desc: 'Recupera 1 corazón (máx. 5)', cost: 5, max: 99 },
];

// Entidades del nivel actual
let worldGroup = null;
let skyDecor = null;
let ambientDust = null;
let lavaMesh = null;
let heroMesh = null;
let shadowDisc = null;
let princessMesh = null;
let royalBedMesh = null;
let romanticLight = null;
let heartParticleGeo = null;
const victoryAnchor = new THREE.Vector3();
let portalMesh = null;
let soccerBall = null;
let platforms = [];
let obstacles = [];
let projectiles = [];
let bouncePads = [];
let checkpoints = [];
let envelopes = [];
let colaCans = [];
let pepsiCans = [];
let enemies = [];
let particles = [];

const player = {
  pos: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  respawnPos: new THREE.Vector3(),
  facing: Math.PI,
  grounded: false,
  coyoteTimer: 0,
  jumpBuffer: 0,
  jumpsUsed: 0,
  dashTimer: 0,
  dashCooldown: 0,
  fireCooldown: 0,
  colaTimer: 0,
  smokeTimer: 0,
  invulnTimer: 0,
  crouching: false,
  standingPlatform: null,
  walkPhase: 0,
  spinTimer: 0,
};

// Utilidades de interfaz
function updateHUD() {
  const lvl = LEVELS[state.levelIndex];
  if (!lvl) {
    hudLevel.textContent = 'Nivel';
  } else if (lvl.mode === 'metalslug') {
    const cap = enemies.find((e) => e.type === 'captain');
    hudLevel.textContent = cap && cap.alive
      ? `${lvl.name} · 🔫 Capitán (${cap.hp}❤️)`
      : `${lvl.name} · ✨ ¡Ve al portal!`;
  } else if (lvl.mode === 'collect') {
    hudLevel.textContent = `${lvl.name} · ✉️ ${state.levelEnvelopes}/${lvl.collectTarget}`;
  } else if (lvl.mode === 'football') {
    hudLevel.textContent = `${lvl.name} · ⚽ ${state.goalsScored}/${lvl.goalTarget}`;
  } else if (lvl.mode === 'race' && state.timeRemaining !== null) {
    hudLevel.textContent = `${lvl.name} · ⏱️ ${Math.max(0, Math.ceil(state.timeRemaining))}s`;
  } else {
    hudLevel.textContent = lvl.name;
  }
  hudLives.textContent = '❤️'.repeat(Math.max(0, state.lives)) || '💔';
  hudEnvelopes.textContent = `✉️ ${state.envelopes}`;
  btnMute.textContent = sound.muted ? '🔇 Sonido: Silenciado' : '🔊 Sonido: Activado';
}

function showToast(msg, duration = 2.6) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  state.toastTimer = duration;
}

function showBorjaJoke(category = 'general', duration = 4.6) {
  if (speechTagEl) speechTagEl.textContent = '😏 Borja dice:';
  speechTextEl.textContent = getJoke(category);
  speechEl.hidden = false;
  state.speechTimer = duration;
}

function showCutsceneLine(speaker, text, duration = 2.6) {
  if (speechTagEl) speechTagEl.textContent = speaker;
  speechTextEl.textContent = text;
  speechEl.hidden = false;
  state.speechTimer = duration;
}

const particleGeo = new THREE.SphereGeometry(0.11, 8, 8);
function spawnParticles(pos, color, count = 12, speed = 5) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.copy(pos);
    const angle = Math.random() * Math.PI * 2;
    const up = 2 + Math.random() * speed;
    const horiz = 1 + Math.random() * speed * 0.8;
    scene.add(mesh);
    particles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(angle) * horiz, up, Math.sin(angle) * horiz),
      life: 0.55 + Math.random() * 0.4,
      gravity: 18,
    });
  }
}

function spawnKissHearts(pos, count = 10) {
  if (!heartParticleGeo) {
    heartParticleGeo = createHeartGeometry(0.24);
  }
  const colors = [0xf43f5e, 0xe11d48, 0xfb7185, 0xf472b6];
  for (let i = 0; i < count; i++) {
    const color = colors[i % colors.length];
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.8,
      roughness: 0.25,
    });
    const mesh = new THREE.Mesh(heartParticleGeo, mat);
    mesh.position.set(
      pos.x + (Math.random() - 0.5) * 0.7,
      pos.y + Math.random() * 0.35,
      pos.z + (Math.random() - 0.5) * 0.7
    );
    mesh.rotation.y = Math.random() * Math.PI * 2;
    scene.add(mesh);
    particles.push({
      mesh,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.65,
        1.15 + Math.random() * 0.95,
        (Math.random() - 0.5) * 0.65
      ),
      life: 1.45 + Math.random() * 0.8,
      maxLife: 2.25,
      gravity: -0.25,
      isHeart: true,
    });
  }
}

function clearLevel() {
  endVictoryCutsceneUI();
  if (romanticLight) {
    scene.remove(romanticLight);
    romanticLight = null;
  }
  if (worldGroup) {
    scene.remove(worldGroup);
    worldGroup = null;
  }
  skyDecor = null;
  ambientDust = null;
  lavaMesh = null;
  for (const p of particles) scene.remove(p.mesh);
  for (const pr of projectiles) scene.remove(pr.mesh);
  particles = [];
  projectiles = [];
  platforms = [];
  obstacles = [];
  bouncePads = [];
  checkpoints = [];
  envelopes = [];
  colaCans = [];
  pepsiCans = [];
  enemies = [];
  princessMesh = null;
  royalBedMesh = null;
  portalMesh = null;
  soccerBall = null;
}

function loadLevel(index) {
  clearLevel();
  state.levelIndex = index;
  state.levelTime = 0;
  state.levelEnvelopes = 0;
  state.goalsScored = 0;
  state.cameraYaw = 0;

  const lvl = LEVELS[index];
  state.timeRemaining = lvl.mode === 'race' ? (lvl.timeLimit || 45) : null;
  state.portalUnlocked = lvl.mode !== 'collect' && lvl.mode !== 'football' && lvl.mode !== 'metalslug';
  if (btnDashIcon && btnDashLabel) {
    btnDashIcon.textContent = lvl.mode === 'metalslug' ? '🔥' : '⚡';
    btnDashLabel.textContent = lvl.mode === 'metalslug' ? 'Disparo' : 'Impulso';
  }
  const hdriKey = lvl.id === 1 || lvl.id === 4 || lvl.id === 5 ? 'day' : lvl.id === 3 || lvl.id === 8 ? 'night' : 'sunset';
  const hdri = getHDRI(hdriKey);
  if (hdri) {
    scene.background = hdri;
    scene.environment = hdri;
    scene.backgroundBlurriness = 0.025;
    scene.environmentIntensity = hdriKey === 'day' ? 1.0 : hdriKey === 'sunset' ? 0.92 : 0.78;
  } else {
    scene.background = new THREE.Color(lvl.skyColor);
  }
  scene.fog = new THREE.Fog(lvl.fogColor, 62, 165);
  hemiLight.color.setHex(lvl.ambientColor);

  worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Fallback sky dome only if HDRI failed to load
  if (!hdri) {
    const skyDome = createSkyDome(lvl.id, lvl.skyColor, lvl.fogColor);
    worldGroup.add(skyDome);
  }
  skyDecor = createSkyDecor(lvl.id);
  worldGroup.add(skyDecor);
  ambientDust = createAmbientDust(lvl.id);
  worldGroup.add(ambientDust);

  // Ajustar luz de recorte según el ambiente del nivel
    rimLight.color.setHex(lvl.id === 6 ? 0xfb923c : lvl.id === 2 || lvl.id === 7 ? 0xfde68a : lvl.id === 3 || lvl.id === 8 ? 0xa5b4fc : 0xbae6fd);

  // Plano de lava animado si aplica
  if (lvl.hazardPlaneY !== null && lvl.hazardPlaneY !== undefined) {
    const lavaSet = getTextureSet('lava');
    lavaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({
        map: lavaSet.map,
        emissive: new THREE.Color(lvl.hazardColor || 0xea580c),
        emissiveMap: lavaSet.map,
        emissiveIntensity: 1.05,
        roughness: 0.35,
      })
    );
    lavaMesh.rotation.x = -Math.PI / 2;
    lavaMesh.position.set(0, lvl.hazardPlaneY, -40);
    worldGroup.add(lavaMesh);
  }

  // Plataformas esculpidas PBR (misma caja de colisión exacta)
  for (const pDef of lvl.platforms) {
    const [w, h, dLen] = pDef.size;
    const pGroup = createPlatform(pDef, lvl.id);
    worldGroup.add(pGroup);

    platforms.push({
      mesh: pGroup,
      basePos: new THREE.Vector3(...pDef.pos),
      pos: new THREE.Vector3(...pDef.pos),
      prevPos: new THREE.Vector3(...pDef.pos),
      delta: new THREE.Vector3(),
      size: new THREE.Vector3(w, h, dLen),
      move: pDef.move || null,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Trampolines
  for (const bDef of lvl.bouncePads) {
    const mesh = createBouncePad(Boolean(bDef.isGold));
    mesh.position.set(...bDef.pos);
    const active = !bDef.unlockOnBoss;
    mesh.visible = active;
    worldGroup.add(mesh);
    bouncePads.push({
      mesh,
      pos: new THREE.Vector3(...bDef.pos),
      isGold: Boolean(bDef.isGold),
      unlockOnBoss: Boolean(bDef.unlockOnBoss),
      active,
    });
  }

  // Banderas de control
  for (const cDef of lvl.checkpoints) {
    const mesh = createCheckpoint();
    mesh.position.set(...cDef.pos);
    worldGroup.add(mesh);
    checkpoints.push({
      mesh,
      pos: new THREE.Vector3(...cDef.pos),
      activated: false,
      switchTheme: cDef.switchTheme || null,
      toast: cDef.toast || '🚩 ¡Punto de control activado!',
      joke: cDef.joke || null,
    });
  }

  // Sobres de dinero
  for (const ePos of lvl.envelopes) {
    const mesh = createEnvelope();
    mesh.position.set(...ePos);
    worldGroup.add(mesh);
    envelopes.push({
      mesh,
      baseY: ePos[1],
      pos: new THREE.Vector3(...ePos),
      collected: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Latas de Coca-Cola
  for (const cPos of lvl.colaCans || []) {
    const mesh = createColaCan();
    mesh.position.set(...cPos);
    worldGroup.add(mesh);
    colaCans.push({
      mesh,
      baseY: cPos[1],
      pos: new THREE.Vector3(...cPos),
      collected: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Latas de Pepsi (quitan puntos/sobres)
  for (const pPos of lvl.pepsiCans || []) {
    const mesh = createPepsiCan();
    mesh.position.set(...pPos);
    worldGroup.add(mesh);
    pepsiCans.push({
      mesh,
      baseY: pPos[1],
      pos: new THREE.Vector3(...pPos),
      collected: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Enemigos y jefes con camiseta del Barça
  for (const enDef of lvl.enemies) {
    const mesh = createEnemy(enDef.type);
    mesh.position.set(...enDef.pos);
    worldGroup.add(mesh);

    let chargeMesh = null;
    if (enDef.shoots) {
      chargeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      chargeMesh.position.set(0, 2.35, 0);
      chargeMesh.visible = false;
      mesh.add(chargeMesh);
    }

    enemies.push({
      mesh,
      chargeMesh,
      type: enDef.type,
      name: enDef.name || null,
      isBoss: enDef.type === 'lluis' || enDef.type === 'andres' || enDef.type === 'flick' || enDef.type === 'captain',
      basePos: new THREE.Vector3(...enDef.pos),
      pos: new THREE.Vector3(...enDef.pos),
      axis: enDef.axis || 'x',
      range: enDef.range || 2,
      speed: enDef.speed || 2.5,
      dir: 1,
      hp: enDef.hp || 1,
      maxHp: enDef.hp || 1,
      alive: true,
      hurtTimer: 0,
      shoots: Boolean(enDef.shoots),
      shootTimer: 1.5 + Math.random() * 1.2,
      chargeTimer: 0,
      radius: enDef.type === 'flick' ? 0.95 : enDef.type === 'lluis' || enDef.type === 'andres' || enDef.type === 'captain' ? 0.8 : 0.62,
      height: enDef.type === 'flick' ? 2.4 : enDef.type === 'lluis' || enDef.type === 'andres' || enDef.type === 'captain' ? 2.0 : 1.55,
    });
  }

  // Decoración y colisionadores físicos sólidos
  for (const dec of lvl.decorations) {
    const mesh = createDecoration(dec.type);
    mesh.position.set(...dec.pos);
    worldGroup.add(mesh);
    const col = DECOR_COLLIDERS[dec.type];
    if (col) {
      obstacles.push({
        mesh,
        x: dec.pos[0],
        y: dec.pos[1],
        z: dec.pos[2],
        halfX: col.halfX,
        halfZ: col.halfZ,
        height: col.height,
        solidTop: col.solidTop,
        destructible: Boolean(dec.destructible),
        hp: dec.hp || 3,
        drop: dec.drop || null,
        destroyed: false,
      });
    }
  }

  // Meta (Portal o Torre + Princesa Angelina)
  if (lvl.goal.type === 'portal') {
    portalMesh = createPortal();
    portalMesh.position.set(...lvl.goal.pos);
    portalMesh.visible = state.portalUnlocked;
    worldGroup.add(portalMesh);
  } else {
    const tower = createCastleTower();
    tower.position.set(lvl.goal.pos[0], lvl.goal.pos[1] - 0.1, lvl.goal.pos[2]);
    worldGroup.add(tower);

    princessMesh = createPrincess();
    princessMesh.position.set(...lvl.goal.pos);
    worldGroup.add(princessMesh);
  }

  // Balón jugable en el nivel de Fútbol 3D
  if (lvl.mode === 'football' && lvl.ballSpawn) {
    const ballMesh = createSoccerBall(0.46);
    ballMesh.position.set(...lvl.ballSpawn);
    worldGroup.add(ballMesh);
    soccerBall = {
      mesh: ballMesh,
      pos: new THREE.Vector3(...lvl.ballSpawn),
      spawn: new THREE.Vector3(...lvl.ballSpawn),
      vel: new THREE.Vector3(),
      radius: 0.46,
    };
  }

  // Borja + sombra proyectada
  heroMesh = createHero();
  setHeroTheme(heroMesh, lvl.heroTheme || 'neutral');
  worldGroup.add(heroMesh);

  shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: getTexture('softShadow'),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  worldGroup.add(shadowDisc);

  // Posición inicial
  player.pos.set(...lvl.spawn);
  player.respawnPos.set(...lvl.spawn);
  player.vel.set(0, 0, 0);
  player.grounded = false;
  player.jumpsUsed = 0;
  player.invulnTimer = 0;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.fireCooldown = 0;
  player.colaTimer = 0;
  player.smokeTimer = 0;
  player.facing = lvl.mode === 'metalslug' ? Math.PI / 2 : Math.PI;
  heroMesh.position.copy(player.pos);

  if (lvl.mode === 'metalslug') {
    camera.position.set(player.pos.x + 3.8, player.pos.y + 4.8, 15.2);
    camera.lookAt(player.pos.x + 3.2, player.pos.y + 1.4, 0);
  } else {
    camera.position.set(player.pos.x, player.pos.y + 5.5, player.pos.z + 10.5);
    camera.lookAt(player.pos.x, player.pos.y + 1.2, player.pos.z);
  }

  updateHUD();
  showToast(lvl.subtitle, 3.0);
  showBorjaJoke(lvl.introJoke || 'general', 4.8);
}

// Tienda de mejoras
function renderShop() {
  shopBalanceEl.textContent = String(state.envelopes);
  shopListEl.innerHTML = '';

  for (const item of UPGRADE_DEFS) {
    const row = document.createElement('div');
    row.className = 'shop-item';

    const level = item.id === 'life' ? state.lives : state.upgrades[item.id];
    const isMax = item.id === 'life' ? state.lives >= state.maxLives : level >= item.max;
    const canBuy = !isMax && state.envelopes >= item.cost;

    const info = document.createElement('div');
    info.className = 'shop-info';
    const levelLabel = item.id === 'life' ? `Vidas: ${state.lives}/${state.maxLives}` : `Nv. ${level}/${item.max}`;
    info.innerHTML = `<strong>${item.name} (${levelLabel})</strong><span>${item.desc}</span>`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shop-buy';
    btn.disabled = !canBuy;
    btn.textContent = isMax ? 'Máximo' : `✉️ ${item.cost}`;
    btn.addEventListener('click', () => {
      if (state.envelopes < item.cost || isMax) return;
      state.envelopes -= item.cost;
      if (item.id === 'life') {
        state.lives = Math.min(state.maxLives, state.lives + 1);
      } else {
        state.upgrades[item.id] += 1;
      }
      sound.playCheckpoint();
      updateHUD();
      renderShop();
    });

    row.append(info, btn);
    shopListEl.appendChild(row);
  }
}

function openShop() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused';
  renderShop();
  modalShop.showModal();
}

function pauseGame() {
  if (state.mode !== 'playing') return;
  state.mode = 'paused';
  modalPause.showModal();
}

function startNewRun(startIdx) {
  state.lives = 3;
  state.envelopes = 0;
  state.totalEnvelopes = 0;
  state.totalTime = 0;
  state.upgrades = { speed: 0, jump: 0, dash: 0 };
  loadLevel(startIdx);
  state.mode = 'playing';
}

// Gestión de diálogos nativos (reset de returnValue al cerrar)
const btnStartPlay = document.getElementById('btn-start-play');
btnStartPlay?.addEventListener('click', () => {
  if (modalStart.open) modalStart.close('play');
});

modalStart.addEventListener('close', () => {
  modalStart.returnValue = '';
  if (state.mode === 'menu') {
    sound.unlock();
    startNewRun(0);
  }
});

modalShop.addEventListener('close', () => {
  modalShop.returnValue = '';
  if (state.mode === 'paused') state.mode = 'playing';
});

modalPause.addEventListener('close', () => {
  const val = modalPause.returnValue;
  modalPause.returnValue = '';
  if (val === 'resume') state.mode = 'playing';
  else if (val === 'restart') {
    loadLevel(state.levelIndex);
    state.mode = 'playing';
  } else if (val === 'menu') {
    state.mode = 'menu';
    modalStart.showModal();
  }
});

modalGameOver.addEventListener('close', () => {
  const val = modalGameOver.returnValue;
  modalGameOver.returnValue = '';
  if (val === 'restart') {
    state.lives = 3;
    loadLevel(state.levelIndex);
    state.mode = 'playing';
  } else {
    state.mode = 'menu';
    modalStart.showModal();
  }
});

modalLevelClear.addEventListener('close', () => {
  const val = modalLevelClear.returnValue;
  modalLevelClear.returnValue = '';
  if (val === 'next') {
    loadLevel(state.levelIndex + 1);
    state.mode = 'playing';
  } else {
    loadLevel(state.levelIndex);
    state.mode = 'playing';
  }
});

modalVictory.addEventListener('close', () => {
  const val = modalVictory.returnValue;
  modalVictory.returnValue = '';
  if (val === 'scene') {
    triggerVictoryCutscene();
  } else if (val === 'replay') {
    startNewRun(0);
  } else {
    state.mode = 'menu';
    modalStart.showModal();
  }
});

btnMute.addEventListener('click', () => {
  sound.toggleMute();
  updateHUD();
});
btnCamReset.addEventListener('click', () => {
  state.cameraYaw = 0;
  if (modalPause.open) modalPause.close('resume');
  showToast('🎥 Cámara centrada', 1.2);
});
btnPause.addEventListener('click', pauseGame);
btnShop.addEventListener('click', openShop);
btnJoke.addEventListener('click', () => showBorjaJoke('general', 4.6));

function toggleCutscenePause() {
  if (state.mode !== 'victory') return;
  state.victoryPaused = !state.victoryPaused;
  if (btnCutscenePause) {
    btnCutscenePause.textContent = state.victoryPaused ? '▶️ Seguir' : '⏸️ Pausar';
  }
}

function advanceCutsceneBeat() {
  if (state.mode !== 'victory') return;
  const nextIdx = state.victoryBeat + 1;
  if (nextIdx >= VICTORY_BEATS.length) {
    finishVictoryCutscene();
  } else {
    enterVictoryBeat(nextIdx);
  }
}

function skipVictoryCutscene() {
  if (state.mode !== 'victory') return;
  finishVictoryCutscene();
}

btnCutscenePause?.addEventListener('click', toggleCutscenePause);
btnCutsceneNext?.addEventListener('click', advanceCutsceneBeat);
btnCutsceneSkip?.addEventListener('click', skipVictoryCutscene);
speechEl?.addEventListener('click', () => {
  if (state.mode === 'victory') advanceCutsceneBeat();
});

window.addEventListener('keydown', (e) => {
  if (state.mode !== 'victory' || modalVictory.open) return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
    e.preventDefault();
    advanceCutsceneBeat();
  } else if (e.code === 'KeyP') {
    e.preventDefault();
    toggleCutscenePause();
  }
});

// Físicas y actualización por frame
function hurtBorja(knockDir, reasonToast = '💔 ¡Cuidado, Borja!') {
  if (player.invulnTimer > 0) return;
  state.lives -= 1;
  sound.playHurt();
  updateHUD();

  if (state.lives <= 0) {
    state.mode = 'ended';
    modalGameOver.showModal();
    return;
  }

  player.invulnTimer = 1.8;
  player.vel.y = 8.5;
  if (knockDir) {
    player.vel.x = knockDir.x * 7;
    player.vel.z = knockDir.z * 7;
  }
  showToast(reasonToast, 1.8);
}

function respawnBorja() {
  state.lives -= 1;
  sound.playHurt();
  updateHUD();
  if (state.lives <= 0) {
    state.mode = 'ended';
    modalGameOver.showModal();
    return;
  }
  player.pos.copy(player.respawnPos);
  player.vel.set(0, 0, 0);
  player.invulnTimer = 1.4;
  showToast('🔄 De vuelta al punto de control', 1.8);
}

function updatePlatforms(time) {
  for (const p of platforms) {
    p.prevPos.copy(p.pos);
    if (p.move) {
      const offset = Math.sin(time * p.move.speed + p.phase) * p.move.range;
      p.pos.copy(p.basePos);
      p.pos[p.move.axis] += offset;
      p.mesh.position.copy(p.pos);
    }
    p.delta.subVectors(p.pos, p.prevPos);
  }
}

function updatePlayer(dt) {
  if (player.colaTimer > 0) player.colaTimer = Math.max(0, player.colaTimer - dt);
  const colaBoost = player.colaTimer > 0 ? 1.25 : 1.0;
  const colaJumpBoost = player.colaTimer > 0 ? 1.08 : 1.0;

  const moveSpeed = 8.5 * (1 + state.upgrades.speed * 0.16) * colaBoost;
  const jumpForce = 13.2 * (1 + state.upgrades.jump * 0.11) * colaJumpBoost;
  const dashBoost = 19 * (1 + state.upgrades.dash * 0.14);
  const dashCdMax = Math.max(0.45, 1.0 - state.upgrades.dash * 0.18);

  // Humo sutil del Marlboro saliendo directamente de la brasa
  player.smokeTimer += dt;
  if (player.smokeTimer >= 0.95) {
    player.smokeTimer = 0;
    const smokePos = new THREE.Vector3();
    if (heroMesh?.userData?.ember) {
      heroMesh.userData.ember.getWorldPosition(smokePos);
    } else {
      smokePos.copy(player.pos).add(
        new THREE.Vector3(Math.sin(player.facing) * 0.36, 1.48, Math.cos(player.facing) * 0.36)
      );
    }
    spawnParticles(smokePos, 0xcbd5e1, 2, 1.1);
  }

  // Rotación de cámara
  state.cameraYaw += controls.consumeCameraDelta(dt);

  // Movimiento relativo a la cámara (en Metal Slug es carril único 2.5D en z = 0)
  const curLvl = LEVELS[state.levelIndex];
  const input = controls.getMoveVector();
  let worldMoveX;
  let worldMoveZ;
  if (curLvl.mode === 'metalslug') {
    worldMoveX = input.x;
    worldMoveZ = 0;
    player.crouching = player.grounded && input.y > 0.45;
  } else {
    player.crouching = false;
    const sinY = Math.sin(state.cameraYaw);
    const cosY = Math.cos(state.cameraYaw);
    worldMoveX = input.x * cosY + input.y * sinY;
    worldMoveZ = -input.x * sinY + input.y * cosY;
  }

  if (player.grounded && player.standingPlatform) {
    player.pos.add(player.standingPlatform.delta);
  }

  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.dashTimer > 0) player.dashTimer -= dt;
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (player.invulnTimer > 0) player.invulnTimer -= dt;

  // Disparo estilo Metal Slug (horizontal, agachado o apuntando arriba) o Impulso (Dash)
  if (curLvl.mode === 'metalslug') {
    controls.consumeDash();
    if (controls.isFireHeld() && player.fireCooldown <= 0) {
      player.fireCooldown = player.colaTimer > 0 ? 0.12 : 0.23;
      const aimUp = input.y < -0.45;
      const dirX = Math.sin(player.facing) >= 0 ? 1 : -1;
      const shotY = player.pos.y + (player.crouching ? 0.58 : aimUp ? 1.55 : 1.05);
      const shotMesh = createProjectile(false);
      shotMesh.position.set(player.pos.x + dirX * 0.65, shotY, 0);
      const shotVel = aimUp
        ? new THREE.Vector3(dirX * 19, 14.5, 0)
        : new THREE.Vector3(dirX * 26, 0, 0);
      scene.add(shotMesh);
      projectiles.push({
        mesh: shotMesh,
        pos: shotMesh.position.clone(),
        vel: shotVel,
        isEnemy: false,
        life: 1.15,
      });
      sound.playDash();
    }
  } else if (controls.consumeDash() && player.dashCooldown <= 0) {
    player.dashTimer = 0.2;
    player.dashCooldown = dashCdMax;
    const dirX = Math.sin(player.facing);
    const dirZ = Math.cos(player.facing);
    player.vel.x = dirX * dashBoost;
    player.vel.z = dirZ * dashBoost;
    player.vel.y = Math.max(player.vel.y, 1.5);
    sound.playDash();
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xf59e0b, 10, 4);
  }

  if (player.dashTimer <= 0) {
    const targetVx = worldMoveX * moveSpeed;
    const targetVz = worldMoveZ * moveSpeed;
    const accel = player.grounded ? 14 : 8.5;
    player.vel.x += (targetVx - player.vel.x) * Math.min(1, accel * dt);
    player.vel.z += (targetVz - player.vel.z) * Math.min(1, accel * dt);
  }

  if (curLvl.mode === 'metalslug') {
    if (Math.abs(worldMoveX) > 0.15) {
      const targetFacing = worldMoveX > 0 ? Math.PI / 2 : -Math.PI / 2;
      let diff = targetFacing - player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.facing += diff * Math.min(1, 18 * dt);
    }
  } else if (Math.hypot(worldMoveX, worldMoveZ) > 0.12) {
    const targetFacing = Math.atan2(worldMoveX, worldMoveZ);
    let diff = targetFacing - player.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.facing += diff * Math.min(1, 14 * dt);
  }

  // Salto + Coyote time + Doble salto
  if (player.grounded) {
    player.coyoteTimer = 0.14;
    player.jumpsUsed = 0;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (controls.consumeJump()) {
    player.jumpBuffer = 0.14;
  } else {
    player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
  }

  if (player.jumpBuffer > 0) {
    if (player.coyoteTimer > 0) {
      player.vel.y = jumpForce;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBuffer = 0;
      player.jumpsUsed = 1;
      sound.playJump();
      spawnParticles(player.pos, 0xe2e8f0, 6, 2.5);
    } else if (player.jumpsUsed < 2) {
      player.vel.y = jumpForce * 0.94;
      player.jumpsUsed = 2;
      player.jumpBuffer = 0;
      player.spinTimer = 0.35;
      sound.playDoubleJump();
      spawnParticles(player.pos, 0x38bdf8, 10, 3.5);
    }
  }

  // Gravedad
  player.vel.y -= 32 * dt;
  player.vel.y = Math.max(player.vel.y, -26);

  // Integración y límites de arena ANTES de colisiones (imposible salirse o caer por los lados)
  const prevY = player.pos.y;
  player.pos.x += player.vel.x * dt;
  player.pos.z += player.vel.z * dt;
  player.pos.y += player.vel.y * dt;

  const lvl = LEVELS[state.levelIndex];
  if (lvl.mode === 'metalslug') {
    player.pos.z = 0;
    player.vel.z = 0;
  }
  if (lvl.arenaBounds) {
    if (player.pos.x < lvl.arenaBounds.minX) {
      player.pos.x = lvl.arenaBounds.minX;
      player.vel.x = Math.max(0, player.vel.x);
    } else if (player.pos.x > lvl.arenaBounds.maxX) {
      player.pos.x = lvl.arenaBounds.maxX;
      player.vel.x = Math.min(0, player.vel.x);
    }
    if (player.pos.z < lvl.arenaBounds.minZ) {
      player.pos.z = lvl.arenaBounds.minZ;
      player.vel.z = Math.max(0, player.vel.z);
    } else if (player.pos.z > lvl.arenaBounds.maxZ) {
      player.pos.z = lvl.arenaBounds.maxZ;
      player.vel.z = Math.min(0, player.vel.z);
    }
  }

  player.grounded = false;
  player.standingPlatform = null;
  let shadowY = -999;

  const pRadius = 0.42;
  for (const plat of platforms) {
    const halfW = plat.size.x / 2 + pRadius;
    const halfD = plat.size.z / 2 + pRadius;
    const topY = plat.pos.y + plat.size.y / 2;
    const botY = plat.pos.y - plat.size.y / 2;

    const insideXZ =
      Math.abs(player.pos.x - plat.pos.x) <= halfW &&
      Math.abs(player.pos.z - plat.pos.z) <= halfD;

    if (insideXZ) {
      if (topY <= player.pos.y + 0.15 && topY > shadowY) {
        shadowY = topY;
      }

      if (player.vel.y <= 0 && prevY >= topY - 0.35 && player.pos.y <= topY) {
        player.pos.y = topY;
        player.vel.y = 0;
        player.grounded = true;
        player.standingPlatform = plat;
      } else if (player.pos.y + 1.6 > botY && player.pos.y < topY - 0.35) {
        // Colisión lateral contra el borde de la plataforma
        const dx = player.pos.x - plat.pos.x;
        const dz = player.pos.z - plat.pos.z;
        const overlapX = halfW - Math.abs(dx);
        const overlapZ = halfD - Math.abs(dz);
        if (overlapX < overlapZ) {
          player.pos.x += dx > 0 ? overlapX : -overlapX;
          player.vel.x = 0;
        } else {
          player.pos.z += dz > 0 ? overlapZ : -overlapZ;
          player.vel.z = 0;
        }
      }
    }
  }

  // Colisión física sólida con obstáculos/coberturas (evita atravesar cajas, barriles, mesas, consolas, etc.)
  for (const obs of obstacles) {
    if (obs.destroyed) continue;
    const halfX = obs.halfX + pRadius;
    const halfZ = obs.halfZ + pRadius;
    const obsBot = obs.y;
    const obsTop = obs.y + obs.height;
    const dx = player.pos.x - obs.x;
    const dz = player.pos.z - obs.z;

    if (Math.abs(dx) <= halfX && Math.abs(dz) <= halfZ) {
      if (obsTop <= player.pos.y + 0.15 && obsTop > shadowY) {
        shadowY = obsTop;
      }
      if (obs.solidTop && player.vel.y <= 0 && prevY >= obsTop - 0.35 && player.pos.y <= obsTop) {
        player.pos.y = obsTop;
        player.vel.y = 0;
        player.grounded = true;
      } else if (player.pos.y + 1.65 > obsBot && player.pos.y < obsTop - 0.2) {
        const overlapX = halfX - Math.abs(dx);
        const overlapZ = halfZ - Math.abs(dz);
        if (overlapX < overlapZ) {
          player.pos.x += dx >= 0 ? overlapX : -overlapX;
          player.vel.x = 0;
        } else {
          player.pos.z += dz >= 0 ? overlapZ : -overlapZ;
          player.vel.z = 0;
        }
      }
    }
  }

  // Sombra proyectada bajo Borja
  if (shadowY > -500) {
    shadowDisc.visible = true;
    shadowDisc.position.set(player.pos.x, shadowY + 0.03, player.pos.z);
    const heightDiff = Math.max(0, player.pos.y - shadowY);
    const s = Math.max(0.35, 1 - heightDiff * 0.1);
    shadowDisc.scale.setScalar(s);
  } else {
    shadowDisc.visible = false;
  }

  // Animación del modelo de Borja (incluye agacharse en Metal Slug)
  heroMesh.position.copy(player.pos);
  heroMesh.rotation.y = player.facing;
  heroMesh.scale.y = player.crouching ? 0.66 : 1.0;
  heroMesh.visible = player.invulnTimer <= 0 || Math.floor(player.invulnTimer * 14) % 2 === 0;

  if (player.spinTimer > 0) {
    player.spinTimer -= dt;
    heroMesh.userData.body.rotation.y += dt * 18;
  } else {
    heroMesh.userData.body.rotation.y = 0;
  }

  const speedHoriz = Math.hypot(player.vel.x, player.vel.z);
  if (heroMesh.userData.anim) {
    heroMesh.userData.anim.update(dt);
    if (!player.grounded) {
      heroMesh.userData.anim.play('jump', 0.12);
    } else if (speedHoriz > 0.6) {
      heroMesh.userData.anim.play('run', 0.15);
    } else {
      heroMesh.userData.anim.play('idle', 0.18);
    }
  }
  if (player.grounded && speedHoriz > 0.6) {
    player.walkPhase += dt * speedHoriz * 1.6;
    const swing = Math.sin(player.walkPhase) * 0.55;
    heroMesh.userData.leftLeg.rotation.x = swing;
    heroMesh.userData.rightLeg.rotation.x = -swing;
    heroMesh.userData.leftArm.rotation.x = -swing * 0.8;
    heroMesh.userData.rightArm.rotation.x = swing * 0.8;
    heroMesh.userData.cape.rotation.x = 0.25 + Math.abs(swing) * 0.25;
  } else {
    heroMesh.userData.leftLeg.rotation.x = 0;
    heroMesh.userData.rightLeg.rotation.x = 0;
    heroMesh.userData.leftArm.rotation.x = player.grounded ? 0 : -0.5;
    heroMesh.userData.rightArm.rotation.x = player.grounded ? 0 : -0.5;
  }

  // Caída al vacío o lava
  const fallLimit = lvl.hazardPlaneY !== null && lvl.hazardPlaneY !== undefined ? lvl.hazardPlaneY + 0.3 : -14;
  if (player.pos.y < fallLimit) {
    respawnBorja();
  }
}

function updateWorldItems(dt, time) {
  // Trampolines
  for (const pad of bouncePads) {
    if (!pad.active) continue;
    const dist = Math.hypot(player.pos.x - pad.pos.x, player.pos.z - pad.pos.z);
    if (dist < 1.15 && Math.abs(player.pos.y - pad.pos.y) < 1.0) {
      player.vel.y = pad.isGold ? 21.5 : 19.5;
      player.grounded = false;
      player.jumpsUsed = 1;
      sound.playBounce();
      spawnParticles(pad.pos, pad.isGold ? 0xfacc15 : 0xef4444, 14, 5);
    }
  }

  // Banderas de control
  for (const cp of checkpoints) {
    if (cp.activated) continue;
    if (player.pos.distanceTo(cp.pos) < 1.6) {
      cp.activated = true;
      cp.mesh.userData.flagMat.color.setHex(0x10b981);
      cp.mesh.userData.flagMat.emissive.setHex(0x047857);
      player.respawnPos.set(cp.pos.x, cp.pos.y + 1.2, cp.pos.z);
      sound.playCheckpoint();
      if (cp.switchTheme) {
        setHeroTheme(heroMesh, cp.switchTheme);
      }
      const particleColor = cp.switchTheme === 'red' ? 0xef4444 : 0x22c55e;
      spawnParticles(cp.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), particleColor, 16, 4);
      showToast(cp.toast, 3.2);
      if (cp.joke) {
        showBorjaJoke(cp.joke, 5.0);
      }
    }
  }

  // Sobres de dinero
  for (const env of envelopes) {
    if (env.collected) continue;
    env.mesh.rotation.y += dt * 2.4;
    env.mesh.position.y = env.baseY + Math.sin(time * 3 + env.phase) * 0.22;

    const dx = player.pos.x - env.pos.x;
    const dz = player.pos.z - env.pos.z;
    const dy = player.pos.y + 0.8 - env.mesh.position.y;
    if (Math.hypot(dx, dz) < 1.15 && Math.abs(dy) < 1.2) {
      env.collected = true;
      env.mesh.visible = false;
      state.envelopes += 1;
      state.levelEnvelopes += 1;
      state.totalEnvelopes += 1;
      sound.playCoin();
      spawnParticles(env.mesh.position, 0x22c55e, 10, 4);

      const curLvl = LEVELS[state.levelIndex];
      if (curLvl.mode === 'collect' && !state.portalUnlocked && state.levelEnvelopes >= curLvl.collectTarget) {
        state.portalUnlocked = true;
        if (portalMesh) {
          portalMesh.visible = true;
          spawnParticles(portalMesh.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfacc15, 24, 6);
        }
        sound.playCheckpoint();
        showToast('✨ ¡Portal desbloqueado! ¡Corre al fondo de la plaza!', 3.2);
      } else if (state.totalEnvelopes % 3 === 0) {
        showBorjaJoke('envelope', 4.5);
      }
      updateHUD();
    }
  }

  // Latas de Coca-Cola (Turbo 6s)
  for (const can of colaCans) {
    if (can.collected) continue;
    can.mesh.rotation.y += dt * 3.0;
    can.mesh.position.y = can.baseY + Math.sin(time * 3.4 + can.phase) * 0.2;

    const dx = player.pos.x - can.pos.x;
    const dz = player.pos.z - can.pos.z;
    const dy = player.pos.y + 0.8 - can.mesh.position.y;
    if (Math.hypot(dx, dz) < 1.15 && Math.abs(dy) < 1.2) {
      can.collected = true;
      can.mesh.visible = false;
      player.colaTimer = 6.0;
      sound.playBounce();
      spawnParticles(can.mesh.position, 0xef4444, 14, 5);
      showToast('🥤 ¡Subidón de Coca-Cola! Turbo 6s', 2.4);
      showBorjaJoke('cola', 4.5);
    }
  }

  // Latas de Pepsi (trampa: quita 2 sobres y corta el turbo)
  for (const pepsi of pepsiCans) {
    if (pepsi.collected) continue;
    pepsi.mesh.rotation.y -= dt * 2.6;
    pepsi.mesh.position.y = pepsi.baseY + Math.sin(time * 3.1 + pepsi.phase) * 0.2;

    const dx = player.pos.x - pepsi.pos.x;
    const dz = player.pos.z - pepsi.pos.z;
    const dy = player.pos.y + 0.8 - pepsi.mesh.position.y;
    if (Math.hypot(dx, dz) < 1.15 && Math.abs(dy) < 1.2) {
      pepsi.collected = true;
      pepsi.mesh.visible = false;
      player.colaTimer = 0;
      state.envelopes = Math.max(0, state.envelopes - 2);
      sound.playHurt();
      updateHUD();
      spawnParticles(pepsi.mesh.position, 0x2563eb, 14, 5);
      showToast('🤢 ¡Puaj, Pepsi! -2 sobres', 2.4);
      showBorjaJoke('pepsi', 4.6);
    }
  }

  // Enemigos y jefes con camiseta del Barça
  const isVisibleOnScreen = (worldPos) => {
    const p = worldPos.clone().project(camera);
    return Math.abs(p.x) < 0.82 && Math.abs(p.y) < 0.85 && p.z > -1 && p.z < 1;
  };

  for (const en of enemies) {
    if (!en.alive) continue;
    if (en.hurtTimer > 0) en.hurtTimer -= dt;

    if (en.chargeTimer <= 0) {
      en.pos[en.axis] += en.dir * en.speed * dt;
      const offset = en.pos[en.axis] - en.basePos[en.axis];
      if (Math.abs(offset) >= en.range) {
        en.dir *= -1;
        en.pos[en.axis] = en.basePos[en.axis] + Math.sign(offset) * en.range;
      }
      en.mesh.rotation.y = en.axis === 'x' ? (en.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : en.dir > 0 ? 0 : Math.PI;
    } else {
      en.mesh.rotation.y = Math.atan2(player.pos.x - en.pos.x, player.pos.z - en.pos.z);
    }

    en.mesh.position.copy(en.pos);
    en.mesh.visible = en.hurtTimer <= 0 || Math.floor(en.hurtTimer * 18) % 2 === 0;

    // Animación de marcha y balón en los pies
    if (en.mesh.userData.anim) {
      en.mesh.userData.anim.update(dt);
    }
    const walk = en.chargeTimer > 0 ? 0 : Math.sin(time * en.speed * 3) * 0.45;
    en.mesh.userData.leftLeg.rotation.x = walk;
    en.mesh.userData.rightLeg.rotation.x = -walk;
    if (en.mesh.userData.dribbleBall) {
      en.mesh.userData.dribbleBall.rotation.x += dt * en.speed * 3.5;
    }

    // Disparos de enemigos solo cuando están visibles en pantalla y con aviso previo de 0.75s
    if (en.shoots) {
      if (en.chargeTimer > 0) {
        en.chargeTimer -= dt;
        if (en.chargeMesh) {
          en.chargeMesh.visible = true;
          const pulse = 0.85 + Math.sin(time * 28) * 0.35;
          en.chargeMesh.scale.setScalar(pulse);
          en.chargeMesh.material.color.setHex(en.chargeTimer < 0.28 ? 0xef4444 : 0xfef08a);
        }
        if (en.chargeTimer <= 0) {
          if (en.chargeMesh) en.chargeMesh.visible = false;
          en.shootTimer = en.type === 'captain' ? 2.4 : 3.4 + Math.random() * 1.2;
          const curLvl2 = LEVELS[state.levelIndex];
          const dir = curLvl2.mode === 'metalslug'
            ? new THREE.Vector3(player.pos.x >= en.pos.x ? 1 : -1, 0, 0)
            : new THREE.Vector3(player.pos.x - en.pos.x, 0, player.pos.z - en.pos.z);
          if (dir.lengthSq() > 0.01) dir.normalize();
          const eShot = createProjectile(true);
          eShot.position.set(en.pos.x + dir.x * 0.75, en.pos.y + 1.02, en.pos.z + dir.z * 0.75);
          const shotVel = dir.multiplyScalar(en.type === 'captain' ? 6.5 : 5.2);
          eShot.lookAt(eShot.position.clone().add(shotVel));
          scene.add(eShot);
          spawnParticles(eShot.position, 0xfef08a, 8, 3);
          projectiles.push({
            mesh: eShot,
            pos: eShot.position.clone(),
            vel: shotVel,
            isEnemy: true,
            life: 2.8,
            trailTimer: 0,
          });
        }
      } else if (isVisibleOnScreen(en.pos)) {
        en.shootTimer -= dt;
        if (en.shootTimer <= 0) {
          en.chargeTimer = 0.75;
        }
      }
    }

    const dx = player.pos.x - en.pos.x;
    const dz = player.pos.z - en.pos.z;
    const horizDist = Math.hypot(dx, dz);

    if (horizDist < en.radius + 0.45 && player.pos.y < en.pos.y + en.height && player.pos.y + 1.5 > en.pos.y) {
      // ¿Borja cae encima para pisarlo?
      if (player.vel.y < -0.5 && player.pos.y >= en.pos.y + en.height * 0.48) {
        if (en.hurtTimer > 0) continue;
        en.hp -= 1;
        player.vel.y = 11.5;
        player.jumpsUsed = 1;
        sound.playStomp();
        spawnParticles(en.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0xfef08a, 14, 5);

        if (en.hp <= 0) {
          en.alive = false;
          en.mesh.visible = false;
          if (en.type === 'lluis') {
            showToast('💥 ¡Borja ha derrotado a Lluis!', 2.8);
            showBorjaJoke('lluis', 4.8);
          } else if (en.type === 'andres') {
            showToast('💥 ¡Borja ha derrotado a Andrés!', 2.8);
            showBorjaJoke('andres', 4.8);
          } else if (en.type === 'flick') {
            showToast('🏆 ¡Flick derrotado! Usa el trampolín dorado para rescatar a Angelina', 4.0);
            showBorjaJoke('flick', 4.8);
            for (const pad of bouncePads) {
              if (pad.unlockOnBoss) {
                pad.active = true;
                pad.mesh.visible = true;
                spawnParticles(pad.pos, 0xfacc15, 22, 6);
              }
            }
          } else {
            showBorjaJoke('stomp', 3.8);
          }
        } else {
          en.hurtTimer = 0.85;
          showToast(`👊 ¡Golpe a ${en.name}! Le quedan ${en.hp} vidas`, 2.0);
        }
      } else {
        const knock = new THREE.Vector3(dx, 0, dz).normalize();
        hurtBorja(knock);
      }
    }
  }

  // Físicas del balón en modo Fútbol 3D
  const lvl = LEVELS[state.levelIndex];
  if (soccerBall && lvl.mode === 'football' && !state.portalUnlocked) {
    const dx = soccerBall.pos.x - player.pos.x;
    const dz = soccerBall.pos.z - player.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.15 && Math.abs(player.pos.y - soccerBall.pos.y) < 1.2) {
      const dir = new THREE.Vector3(dx, 0, dz);
      if (dir.lengthSq() < 0.0001) dir.set(Math.sin(player.facing), 0, Math.cos(player.facing));
      dir.normalize();
      const kickPower = player.dashTimer > 0 ? 18.5 : 10.5;
      soccerBall.vel.x = dir.x * kickPower + player.vel.x * 0.45;
      soccerBall.vel.z = dir.z * kickPower + player.vel.z * 0.45;
      sound.playBounce();
      spawnParticles(soccerBall.pos, 0xffffff, 6, 2.5);
    }

    // Defensas desvían el balón si choca con ellos
    for (const en of enemies) {
      if (!en.alive) continue;
      const ex = soccerBall.pos.x - en.pos.x;
      const ez = soccerBall.pos.z - en.pos.z;
      if (Math.hypot(ex, ez) < 1.0) {
        const deflect = new THREE.Vector3(ex, 0, ez).normalize();
        soccerBall.vel.x = deflect.x * 8.5;
        soccerBall.vel.z = deflect.z * 8.5;
      }
    }

    soccerBall.pos.x += soccerBall.vel.x * dt;
    soccerBall.pos.z += soccerBall.vel.z * dt;
    const drag = Math.exp(-2.3 * dt);
    soccerBall.vel.multiplyScalar(drag);

    // Rebotes en las bandas laterales y portería sur
    if (lvl.arenaBounds) {
      if (soccerBall.pos.x < lvl.arenaBounds.minX + 0.5) {
        soccerBall.pos.x = lvl.arenaBounds.minX + 0.5;
        soccerBall.vel.x = Math.abs(soccerBall.vel.x) * 0.8;
      } else if (soccerBall.pos.x > lvl.arenaBounds.maxX - 0.5) {
        soccerBall.pos.x = lvl.arenaBounds.maxX - 0.5;
        soccerBall.vel.x = -Math.abs(soccerBall.vel.x) * 0.8;
      }
      if (soccerBall.pos.z > lvl.arenaBounds.maxZ - 0.5) {
        soccerBall.pos.z = lvl.arenaBounds.maxZ - 0.5;
        soccerBall.vel.z = -Math.abs(soccerBall.vel.z) * 0.8;
      }
    }

    // Detección de GOL en portería norte (z <= -13.6 y |x| <= 3.1)
    if (soccerBall.pos.z <= -13.6) {
      if (Math.abs(soccerBall.pos.x) <= 3.1) {
        state.goalsScored += 1;
        sound.playLevelClear();
        spawnParticles(soccerBall.pos, 0xfacc15, 24, 6);
        spawnParticles(soccerBall.pos, 0x22c55e, 18, 5);
        soccerBall.pos.copy(soccerBall.spawn);
        soccerBall.vel.set(0, 0, 0);

        if (state.goalsScored >= lvl.goalTarget) {
          state.portalUnlocked = true;
          if (portalMesh) {
            portalMesh.visible = true;
            spawnParticles(portalMesh.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfacc15, 26, 6);
          }
          sound.playCheckpoint();
          showToast('🏆 ¡HAT-TRICK! ¡Portal desbloqueado en el centro del campo!', 3.6);
          showBorjaJoke('stadium', 4.8);
        } else {
          showToast(`⚽ ¡GOLAZO DE BORJA! (${state.goalsScored}/${lvl.goalTarget})`, 2.6);
        }
        updateHUD();
      } else {
        soccerBall.pos.z = -13.6;
        soccerBall.vel.z = Math.abs(soccerBall.vel.z) * 0.8;
      }
    }

    soccerBall.mesh.position.copy(soccerBall.pos);
    if (soccerBall.mesh.userData?.ball) {
      soccerBall.mesh.userData.ball.rotation.x += soccerBall.vel.z * dt * 2.1;
      soccerBall.mesh.userData.ball.rotation.z -= soccerBall.vel.x * dt * 2.1;
    }
  }

  // Actualización de proyectiles (jugador y enemigos en Metal Slug)
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.life -= dt;
    pr.pos.addScaledVector(pr.vel, dt);
    pr.mesh.position.copy(pr.pos);
    if (pr.isEnemy) {
      pr.trailTimer = (pr.trailTimer || 0) + dt;
      if (pr.trailTimer >= 0.08) {
        pr.trailTimer = 0;
        spawnParticles(pr.pos, 0xfb923c, 1, 0.8);
      }
    }

    let hitSomething = pr.life <= 0;

    // Impacto contra coberturas/obstáculos sólidos (cajas destructibles sueltan botín)
    if (!hitSomething) {
      for (const obs of obstacles) {
        if (obs.destroyed) continue;
        if (
          Math.abs(pr.pos.x - obs.x) < obs.halfX + 0.15 &&
          Math.abs(pr.pos.z - obs.z) < obs.halfZ + 0.15 &&
          pr.pos.y >= obs.y &&
          pr.pos.y <= obs.y + obs.height
        ) {
          hitSomething = true;
          spawnParticles(pr.pos, pr.isEnemy ? 0xef4444 : 0xfacc15, 5, 2.5);
          if (!pr.isEnemy && obs.destructible) {
            obs.hp -= 1;
            if (obs.hp <= 0) {
              obs.destroyed = true;
              if (obs.mesh) obs.mesh.visible = false;
              state.cameraShake = 0.22;
              sound.playStomp();
              spawnParticles(new THREE.Vector3(obs.x, obs.y + 0.8, obs.z), 0xd97706, 18, 5);
              if (obs.drop === 'cola') {
                const cMesh = createColaCan();
                cMesh.position.set(obs.x, obs.y + 0.9, obs.z);
                worldGroup.add(cMesh);
                colaCans.push({
                  mesh: cMesh,
                  baseY: obs.y + 0.9,
                  pos: new THREE.Vector3(obs.x, obs.y + 0.9, obs.z),
                  collected: false,
                  phase: 0,
                });
              } else if (obs.drop === 'envelope') {
                const eMesh = createEnvelope();
                eMesh.position.set(obs.x, obs.y + 0.9, obs.z);
                worldGroup.add(eMesh);
                envelopes.push({
                  mesh: eMesh,
                  baseY: obs.y + 0.9,
                  pos: new THREE.Vector3(obs.x, obs.y + 0.9, obs.z),
                  collected: false,
                  phase: 0,
                });
              }
            }
          }
          break;
        }
      }
    }

    if (!hitSomething && pr.isEnemy) {
      const playerHitH = player.crouching ? 0.55 : 0.95;
      const playerCenterY = player.pos.y + (player.crouching ? 0.45 : 0.9);
      if (Math.hypot(pr.pos.x - player.pos.x, pr.pos.z - player.pos.z) < 0.72 && Math.abs(pr.pos.y - playerCenterY) < playerHitH) {
        hitSomething = true;
        hurtBorja(pr.vel.clone().normalize(), '💥 ¡Te dio un disparo rival!');
      }
    } else if (!hitSomething && !pr.isEnemy) {
      // Interceptar y destruir disparos enemigos en el aire
      for (const other of projectiles) {
        if (!other.isEnemy || other.life <= 0) continue;
        if (other.pos.distanceTo(pr.pos) < 0.75) {
          other.life = 0;
          hitSomething = true;
          spawnParticles(pr.pos, 0xfef08a, 8, 3.5);
          break;
        }
      }
      if (!hitSomething) {
        for (const en of enemies) {
        if (!en.alive) continue;
        if (Math.hypot(pr.pos.x - en.pos.x, pr.pos.z - en.pos.z) < en.radius + 0.3 && Math.abs(pr.pos.y - (en.pos.y + en.height * 0.5)) < en.height * 0.65) {
          hitSomething = true;
          en.hp -= 1;
          en.hurtTimer = 0.25;
          spawnParticles(pr.pos, 0xfacc15, 8, 4);
          if (en.hp <= 0) {
            en.alive = false;
            en.mesh.visible = false;
            sound.playStomp();
            spawnParticles(en.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xf97316, 16, 5);
            if (en.type === 'captain') {
              state.cameraShake = 0.35;
              state.portalUnlocked = true;
              if (portalMesh) {
                portalMesh.visible = true;
                spawnParticles(portalMesh.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfacc15, 24, 6);
              }
              sound.playCheckpoint();
              showToast('💥 ¡Capitán Culé derrotado! ¡Corre al portal del fondo!', 3.4);
              showBorjaJoke('estanco', 4.5);
            }
            } else if (en.type === 'captain') {
            updateHUD();
          }
          break;
        }
        }
      }
    }

    if (hitSomething) {
      scene.remove(pr.mesh);
      projectiles.splice(i, 1);
    }
  }

  // Meta del nivel
  if (portalMesh && state.portalUnlocked) {
    portalMesh.userData.torus.rotation.z += dt * 1.4;
    if (portalMesh.userData.inner) portalMesh.userData.inner.rotation.z -= dt * 2.1;
    const gPos = new THREE.Vector3(...lvl.goal.pos);
    if (player.pos.distanceTo(gPos) < 1.8) {
      sound.playLevelClear();
      state.mode = 'paused';
      const secs = Math.round(state.levelTime);
      clearStatsEl.textContent = `Sobres: ✉️ ${state.envelopes} · Tiempo del nivel: ${secs}s`;
      if (clearStoryEl) clearStoryEl.textContent = lvl.storyClear || '';
      modalLevelClear.showModal();
    }
  } else if (princessMesh) {
    if (princessMesh.userData.anim) princessMesh.userData.anim.update(dt);
    princessMesh.userData.heart.rotation.y += dt * 2.2;
    princessMesh.userData.heart.position.y = 2.35 + Math.sin(time * 3.5) * 0.14;
    princessMesh.userData.leftArm.rotation.z = 0.6 + Math.sin(time * 5) * 0.25;
    princessMesh.userData.rightArm.rotation.z = -0.6 - Math.sin(time * 5) * 0.25;

    const pPos = new THREE.Vector3(...lvl.goal.pos);
    if (player.pos.distanceTo(pPos) < 2.2) {
      triggerVictoryCutscene();
    }
  }
}

const VICTORY_BEATS = [
  {
    speaker: '😏 Borja dice:',
    text: '¡Angelina! He vencido a Lluis, a Andrés y al fútbol de Hansi Flick… y madre mía, ¡qué bien te sienta esa lencería! 😘🔥',
    duration: 6.8,
    shot: 'walkIn',
    heroAnim: 'walk',
    princessAnim: 'cheer',
    kiss: false,
    sparks: 0xfacc15,
  },
  {
    speaker: '💋 Angelina responde:',
    text: '¡Por fin llegas, mi héroe! Ven aquí y dame ese beso que llevo esperando desde el primer nivel… 💋❤️',
    duration: 7.5,
    shot: 'kissClose',
    heroAnim: 'unarmedIdle',
    princessAnim: 'unarmedIdle',
    kiss: true,
    sparks: 0xf43f5e,
  },
  {
    speaker: '💋 Angelina responde:',
    text: '¿Te gusta el conjuntito? Sin sombrero de bruja y con encaje carmesí… ¡más te vale no llamarme Zendaya esta noche! 😏🔥',
    duration: 7.0,
    shot: 'twirl',
    heroAnim: 'cheer',
    princessAnim: 'interact',
    kiss: false,
    sparks: 0xfb7185,
  },
  {
    speaker: '😏 Borja dice:',
    text: 'Contigo delante me olvido del VAR, del Barça y de todo… ¡ven que te coja en brazos, princesa! 🌹💋',
    duration: 7.8,
    shot: 'dipKiss',
    heroAnim: 'embrace',
    princessAnim: 'embrace',
    kiss: true,
    sparks: 0xf43f5e,
  },
  {
    speaker: '💋 Angelina responde:',
    text: 'Ya tengo tu Coca-Cola fría, champán y las sábanas calientes… ¡sube a la cama real y echa el pestillo! 🍾🛏️',
    duration: 7.2,
    shot: 'bedSit',
    heroAnim: 'sitIdle',
    princessAnim: 'sitIdle',
    kiss: false,
    sparks: 0xfacc15,
  },
  {
    speaker: '😏 Borja dice:',
    text: '¡Apaguen los focos del estadio! Esta prórroga se juega boca con boca sobre el colchón real… 😘🔥',
    duration: 7.5,
    shot: 'bedKiss',
    heroAnim: 'sitIdle',
    princessAnim: 'sitIdle',
    kiss: true,
    sparks: 0xf43f5e,
  },
  {
    speaker: '💋 Angelina responde:',
    text: 'Cuelga el cartel de "no molestar" hasta mañana a mediodía… ¡que esta noche no nos salva ni la campana! 🔥🛏️',
    duration: 7.0,
    shot: 'underCovers',
    heroAnim: 'lieIdle',
    princessAnim: 'lieIdle',
    kiss: false,
    sparks: 0xf43f5e,
  },
  {
    speaker: '😏 Borja dice:',
    text: '¡Que tiemble la torre entera! Misión cumplida, Angelina… y que Zendaya coja sitio para la vuelta. 👑💋🎆',
    duration: 7.5,
    shot: 'craneFinale',
    heroAnim: 'sitIdle',
    princessAnim: 'sitIdle',
    kiss: true,
    sparks: 0xfacc15,
  },
];

function endVictoryCutsceneUI() {
  document.body.classList.remove('is-cutscene');
  if (cinemaBarsEl) cinemaBarsEl.hidden = true;
  if (cutsceneControlsEl) cutsceneControlsEl.hidden = true;
  if (speechEl) {
    speechEl.classList.remove('is-cutscene');
    speechEl.hidden = true;
  }
  state.victoryPaused = false;
  if (btnCutscenePause) btnCutscenePause.textContent = '⏸️ Pausar';
}

function finishVictoryCutscene() {
  endVictoryCutsceneUI();
  state.victoryBeat = VICTORY_BEATS.length;
  const totalSecs = Math.round(state.totalTime);
  victoryStatsEl.textContent = `Sobres totales recogidos: ✉️ ${state.totalEnvelopes} · Tiempo total: ${totalSecs}s`;
  modalVictory.showModal();
}

function resetEntityPose(mesh) {
  if (!mesh) return;
  mesh.rotation.set(0, mesh.rotation.y, 0);
  if (mesh.userData?.body) {
    mesh.userData.body.rotation.set(0, 0, 0);
  }
  const bones = mesh.userData?.bones;
  if (!bones) return;
  for (const key of Object.keys(bones)) {
    const b = bones[key];
    if (b) b.rotation.set(0, 0, 0);
  }
}

function applyCutsceneBonePose(mesh, pose, blend = 0.25) {
  const bones = mesh?.userData?.bones;
  if (!bones) return;
  for (const [boneKey, targetRot] of Object.entries(pose)) {
    const b = bones[boneKey];
    if (!b) continue;
    if (targetRot.x !== undefined) b.rotation.x += (targetRot.x - b.rotation.x) * blend;
    if (targetRot.y !== undefined) b.rotation.y += (targetRot.y - b.rotation.y) * blend;
    if (targetRot.z !== undefined) b.rotation.z += (targetRot.z - b.rotation.z) * blend;
  }
}

function enterVictoryBeat(idx) {
  state.victoryBeat = idx;
  state.victoryBeatTimer = 0;
  state.victoryHeartTimer = 0;
  const beat = VICTORY_BEATS[idx];
  if (!beat) return;

  if (cutsceneProgressEl) {
    cutsceneProgressEl.textContent = `Escena ${idx + 1} / ${VICTORY_BEATS.length}`;
  }
  if (btnCutsceneNext) {
    btnCutsceneNext.textContent = idx === VICTORY_BEATS.length - 1 ? 'Finalizar 👑' : 'Siguiente ⏭️';
  }

  // Keep speech bubble visible for the full beat duration (plus buffer)
  showCutsceneLine(beat.speaker, beat.text, beat.duration + 0.5);

  if (heroMesh?.userData?.anim && beat.heroAnim) {
    heroMesh.userData.anim.play(beat.heroAnim, 0.22, { timeScale: beat.kiss ? 0.55 : 1 });
  }
  if (princessMesh?.userData?.anim && beat.princessAnim) {
    princessMesh.userData.anim.play(beat.princessAnim, 0.22, { timeScale: beat.kiss ? 0.55 : 1 });
  }

  const fxOrigin = victoryAnchor.clone().add(new THREE.Vector3(0, 1.5, 0.7));
  if (beat.kiss) {
    sound.playKiss();
    spawnKissHearts(fxOrigin, 12);
  }
  if (beat.sparks) {
    spawnParticles(fxOrigin, beat.sparks, 22, 6);
  }
}

function triggerVictoryCutscene() {
  const lvl = LEVELS[LEVELS.length - 1];
  const pPos = new THREE.Vector3(...lvl.goal.pos);
  victoryAnchor.copy(pPos);

  sound.playVictory();
  state.mode = 'victory';
  state.victoryTimer = 0;
  state.victoryBeat = 0;
  state.victoryBeatTimer = 0;
  state.victoryPaused = false;
  state.victoryHeartTimer = 0;

  document.body.classList.add('is-cutscene');
  if (cinemaBarsEl) cinemaBarsEl.hidden = false;
  if (cutsceneControlsEl) cutsceneControlsEl.hidden = false;
  if (speechEl) speechEl.classList.add('is-cutscene');
  if (btnCutscenePause) btnCutscenePause.textContent = '⏸️ Pausar';

  // Crear la cama real en la torre si aún no existe
  if (!royalBedMesh && worldGroup) {
    royalBedMesh = createRoyalBed();
    royalBedMesh.position.set(pPos.x, pPos.y - 0.1, pPos.z + 0.4);
    worldGroup.add(royalBedMesh);
  }

  // Luz cálida romántica junto a la cama real
  if (!romanticLight) {
    romanticLight = new THREE.PointLight(0xfb7185, 2.2, 12, 1.6);
    romanticLight.position.set(pPos.x, pPos.y + 2.6, pPos.z + 1.8);
    scene.add(romanticLight);
  }

  resetEntityPose(heroMesh);
  resetEntityPose(princessMesh);

  // Posición inicial para la entrada cinematográfica
  player.pos.set(pPos.x - 1.9, pPos.y, pPos.z + 1.5);
  player.vel.set(0, 0, 0);
  heroMesh.position.copy(player.pos);
  heroMesh.rotation.set(0, Math.PI * 0.4, 0);

  if (princessMesh) {
    princessMesh.position.set(pPos.x + 0.55, pPos.y, pPos.z + 0.95);
    princessMesh.rotation.set(0, -Math.PI * 0.35, 0);
  }
  if (shadowDisc) shadowDisc.visible = false;

  enterVictoryBeat(0);
}

function updateVictoryCutscene(dt, time) {
  const beat = VICTORY_BEATS[state.victoryBeat];
  if (!beat) return;

  if (!state.victoryPaused) {
    state.victoryTimer += dt;
    state.victoryBeatTimer += dt;
  }

  const animDt = state.victoryPaused ? 0 : dt;
  if (heroMesh?.userData?.anim) heroMesh.userData.anim.update(animDt);
  if (princessMesh?.userData?.anim) princessMesh.userData.anim.update(animDt);

  const p = victoryAnchor;
  const smooth = 1 - Math.exp(-5.5 * dt);
  const tBeat = Math.min(1, state.victoryBeatTimer / Math.max(0.1, beat.duration));

  if (heroMesh && princessMesh) {
    const sway = Math.sin(time * 2.2) * 0.04;
    if (beat.shot === 'walkIn') {
      const targetHX = p.x - 0.55;
      const targetHZ = p.z + 1.15;
      heroMesh.position.x += (targetHX - heroMesh.position.x) * smooth * 0.55;
      heroMesh.position.z += (targetHZ - heroMesh.position.z) * smooth * 0.55;
      heroMesh.position.y += (p.y - heroMesh.position.y) * smooth;
      heroMesh.rotation.y += (Math.PI * 0.48 - heroMesh.rotation.y) * smooth;

      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.52, p.y, p.z + 1.15), smooth);
      princessMesh.rotation.y += (-Math.PI * 0.48 - princessMesh.rotation.y) * smooth;
      if (tBeat > 0.7 && heroMesh.userData.anim) {
        heroMesh.userData.anim.play('cheer', 0.25);
      }
    } else if (beat.shot === 'kissClose') {
      // Beso apasionado cara a cara frente a la cama
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.23, p.y, p.z + 1.18), smooth);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.23, p.y, p.z + 1.18), smooth);
      heroMesh.rotation.set(0, Math.PI * 0.5 + sway, 0);
      princessMesh.rotation.set(0, -Math.PI * 0.5 - sway, 0);

      applyCutsceneBonePose(heroMesh, {
        spine: { x: 0.16, y: 0, z: 0 },
        head: { x: 0.08, y: 0, z: 0.24 },
        upperArmL: { x: -0.95, y: 0.35, z: 0.25 },
        upperArmR: { x: -0.95, y: -0.35, z: -0.25 },
      }, 0.45);
      applyCutsceneBonePose(princessMesh, {
        spine: { x: 0.16, y: 0, z: 0 },
        head: { x: 0.08, y: 0, z: -0.24 },
        upperArmL: { x: -0.88, y: 0.32, z: 0.2 },
        upperArmR: { x: -0.88, y: -0.32, z: -0.2 },
      }, 0.45);
    } else if (beat.shot === 'twirl') {
      // Angelina da una vuelta coqueta luciendo su lencería
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.72, p.y, p.z + 1.2), smooth);
      heroMesh.rotation.set(0, Math.PI * 0.42, 0);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.68, p.y, p.z + 1.15), smooth);
      const spinAngle = -Math.PI * 0.3 + Math.min(1, tBeat * 1.35) * Math.PI * 2;
      princessMesh.rotation.set(0, spinAngle, 0);
    } else if (beat.shot === 'dipKiss') {
      // Inclinación de película (Hollywood dip) con beso profundo
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.18, p.y, p.z + 1.22), smooth);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.24, p.y - 0.04, p.z + 1.22), smooth);
      heroMesh.rotation.set(0.24, Math.PI * 0.48 + sway, 0);
      princessMesh.rotation.set(-0.34, -Math.PI * 0.52 - sway, 0);

      applyCutsceneBonePose(heroMesh, {
        spine: { x: 0.22, y: 0, z: 0 },
        head: { x: 0.12, y: 0, z: 0.26 },
        upperArmL: { x: -1.1, y: 0.4, z: 0.2 },
        upperArmR: { x: -1.1, y: -0.4, z: -0.2 },
      }, 0.5);
      applyCutsceneBonePose(princessMesh, {
        spine: { x: -0.1, y: 0, z: 0 },
        head: { x: 0.15, y: 0, z: -0.26 },
        upperArmL: { x: -1.0, y: 0.35, z: 0.35 },
        upperArmR: { x: -1.0, y: -0.35, z: -0.35 },
      }, 0.5);
    } else if (beat.shot === 'bedSit') {
      // Sentados juntos sobre la cama real
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.42, p.y + 0.32, p.z - 0.15), smooth);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.42, p.y + 0.32, p.z - 0.15), smooth);
      heroMesh.rotation.set(0, 0.38, 0);
      princessMesh.rotation.set(0, -0.38, 0);
      applyCutsceneBonePose(heroMesh, { head: { x: 0, y: -0.22, z: 0.06 } }, 0.35);
      applyCutsceneBonePose(princessMesh, { head: { x: 0, y: 0.22, z: -0.06 } }, 0.35);
    } else if (beat.shot === 'bedKiss') {
      // Beso apasionado sentados en la cama real
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.24, p.y + 0.32, p.z - 0.12), smooth);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.24, p.y + 0.32, p.z - 0.12), smooth);
      heroMesh.rotation.set(0, Math.PI * 0.45 + sway, 0);
      princessMesh.rotation.set(0, -Math.PI * 0.45 - sway, 0);

      applyCutsceneBonePose(heroMesh, {
        spine: { x: 0.2, y: 0, z: 0 },
        head: { x: 0.08, y: 0, z: 0.25 },
        upperArmL: { x: -0.95, y: 0.38, z: 0.22 },
        upperArmR: { x: -0.95, y: -0.38, z: -0.22 },
      }, 0.45);
      applyCutsceneBonePose(princessMesh, {
        spine: { x: 0.2, y: 0, z: 0 },
        head: { x: 0.08, y: 0, z: -0.25 },
        upperArmL: { x: -0.9, y: 0.35, z: 0.22 },
        upperArmR: { x: -0.9, y: -0.35, z: -0.22 },
      }, 0.45);
    } else if (beat.shot === 'underCovers') {
      // Bajo el edredón carmesí animado
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.34, p.y + 0.38, p.z + 0.15), smooth);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.34, p.y + 0.38, p.z + 0.15), smooth);
      heroMesh.rotation.set(-0.35, 0.25, 0);
      princessMesh.rotation.set(-0.35, -0.25, 0);
    } else if (beat.shot === 'craneFinale') {
      // Último beso triunfal con fuegos artificiales
      heroMesh.position.lerp(new THREE.Vector3(p.x - 0.25, p.y + 0.32, p.z - 0.1), smooth);
      princessMesh.position.lerp(new THREE.Vector3(p.x + 0.25, p.y + 0.32, p.z - 0.1), smooth);
      heroMesh.rotation.set(0, Math.PI * 0.44 + sway, 0);
      princessMesh.rotation.set(0, -Math.PI * 0.44 - sway, 0);
      applyCutsceneBonePose(heroMesh, {
        spine: { x: 0.16, y: 0, z: 0 },
        head: { x: 0.06, y: 0, z: 0.22 },
      }, 0.45);
      applyCutsceneBonePose(princessMesh, {
        spine: { x: 0.16, y: 0, z: 0 },
        head: { x: 0.06, y: 0, z: -0.22 },
      }, 0.45);
    }
  }

  // Emisión continua de corazones durante los besos
  if (beat.kiss && !state.victoryPaused) {
    state.victoryHeartTimer += dt;
    if (state.victoryHeartTimer >= 0.48) {
      state.victoryHeartTimer = 0;
      const mid = heroMesh && princessMesh
        ? heroMesh.position.clone().lerp(princessMesh.position, 0.5).add(new THREE.Vector3(0, 1.45, 0))
        : p.clone().add(new THREE.Vector3(0, 1.5, 0.5));
      spawnKissHearts(mid, 4);
    }
  }

  // Animación del edredón carmesí y corazón de la cama
  if (royalBedMesh?.userData?.blanket) {
    const lively = beat.shot === 'underCovers' ? 2.1 : beat.shot === 'bedKiss' ? 1.4 : 0.8;
    royalBedMesh.userData.blanket.position.y = 0.82 + Math.abs(Math.sin(time * (6.5 + lively * 1.6))) * (0.07 * lively);
    royalBedMesh.userData.blanket.rotation.z = Math.sin(time * (5.8 + lively * 1.4)) * (0.03 * lively);
    royalBedMesh.userData.heart.rotation.y += dt * (2.2 + lively * 0.8);
  }

  if (romanticLight) {
    romanticLight.color.setHex(beat.kiss ? 0xf43f5e : 0xfb923c);
    romanticLight.intensity = beat.kiss ? 2.9 + Math.sin(time * 4) * 0.35 : 2.1;
  }

  // Avanzar automáticamente al siguiente beat tras el tiempo de lectura cómodo
  if (!state.victoryPaused && state.victoryBeatTimer >= beat.duration) {
    const nextIdx = state.victoryBeat + 1;
    if (nextIdx >= VICTORY_BEATS.length) {
      finishVictoryCutscene();
    } else {
      enterVictoryBeat(nextIdx);
    }
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      particles.splice(i, 1);
      continue;
    }
    p.vel.y -= (p.gravity ?? 18) * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    if (p.isHeart) {
      p.mesh.rotation.y += dt * 2.2;
      const ratio = Math.min(1, p.life / (p.maxLife || 1.6));
      p.mesh.scale.setScalar(0.55 + Math.sin(ratio * Math.PI) * 0.65);
    } else {
      p.mesh.scale.setScalar(Math.max(0.1, p.life * 1.4));
    }
  }
}

function updateCamera(dt, time) {
  if (state.mode === 'victory' && princessMesh) {
    const beat = VICTORY_BEATS[state.victoryBeat] || VICTORY_BEATS[0];
    const focus = heroMesh && princessMesh
      ? heroMesh.position.clone().lerp(princessMesh.position, 0.5)
      : princessMesh.position.clone();
    const smooth = 1 - Math.exp(-3.2 * dt);
    let idealCam = new THREE.Vector3(focus.x, focus.y + 2.4, focus.z + 5.8);
    let lookY = focus.y + 1.1;

    if (beat.shot === 'walkIn') {
      const sweep = Math.sin(time * 0.45) * 0.55;
      idealCam.set(focus.x + Math.sin(sweep) * 5.2, focus.y + 2.0, focus.z + Math.cos(sweep) * 5.2);
      lookY = focus.y + 1.15;
    } else if (beat.shot === 'kissClose') {
      const orbit = Math.sin(time * 0.55) * 0.65;
      idealCam.set(focus.x + Math.sin(orbit) * 2.55, focus.y + 1.55, focus.z + Math.cos(orbit) * 2.55);
      lookY = focus.y + 1.32;
    } else if (beat.shot === 'twirl') {
      const angle = Math.sin(time * 0.5) * 0.5;
      idealCam.set(focus.x + Math.sin(angle) * 4.4, focus.y + 1.75, focus.z + Math.cos(angle) * 4.4);
      lookY = focus.y + 1.05;
    } else if (beat.shot === 'dipKiss') {
      const orbit = 0.45 + Math.sin(time * 0.5) * 0.55;
      idealCam.set(focus.x + Math.sin(orbit) * 2.65, focus.y + 1.48, focus.z + Math.cos(orbit) * 2.65);
      lookY = focus.y + 1.18;
    } else if (beat.shot === 'bedSit') {
      const angle = Math.sin(time * 0.4) * 0.45;
      idealCam.set(victoryAnchor.x + Math.sin(angle) * 4.9, victoryAnchor.y + 2.35, victoryAnchor.z + Math.cos(angle) * 4.9);
      lookY = victoryAnchor.y + 1.1;
    } else if (beat.shot === 'bedKiss') {
      const orbit = Math.sin(time * 0.5) * 0.5;
      idealCam.set(focus.x + Math.sin(orbit) * 2.85, focus.y + 1.5, focus.z + Math.cos(orbit) * 2.85);
      lookY = focus.y + 1.18;
    } else if (beat.shot === 'underCovers') {
      const angle = Math.sin(time * 0.65) * 0.72;
      idealCam.set(victoryAnchor.x + Math.sin(angle) * 5.2, victoryAnchor.y + 2.6, victoryAnchor.z + Math.cos(angle) * 5.2);
      lookY = victoryAnchor.y + 1.05;
    } else if (beat.shot === 'craneFinale') {
      const pull = Math.min(1, state.victoryBeatTimer / Math.max(1, beat.duration));
      const dist = 3.8 + pull * 4.2;
      const height = 1.8 + pull * 2.1;
      const angle = Math.sin(time * 0.4) * 0.5;
      idealCam.set(victoryAnchor.x + Math.sin(angle) * dist, victoryAnchor.y + height, victoryAnchor.z + Math.cos(angle) * dist);
      lookY = victoryAnchor.y + 1.25;
    }

    camera.position.lerp(idealCam, smooth);
    camera.lookAt(focus.x, lookY, focus.z);
    return;
  }

  const curLvl = LEVELS[state.levelIndex];
  if (state.cameraShake > 0) state.cameraShake = Math.max(0, state.cameraShake - dt);
  const shakeX = state.cameraShake > 0 ? (Math.random() - 0.5) * state.cameraShake * 0.9 : 0;
  const shakeY = state.cameraShake > 0 ? (Math.random() - 0.5) * state.cameraShake * 0.9 : 0;

  if (curLvl?.mode === 'metalslug') {
    const idealX = player.pos.x + 3.8 + shakeX;
    const idealY = player.pos.y + 4.8 + shakeY;
    const idealZ = 15.2;
    const smooth = 1 - Math.exp(-9 * dt);
    camera.position.x += (idealX - camera.position.x) * smooth;
    camera.position.y += (idealY - camera.position.y) * smooth;
    camera.position.z += (idealZ - camera.position.z) * smooth;
    camera.lookAt(player.pos.x + 3.2, player.pos.y + 1.4, 0);
    dirLight.position.set(player.pos.x + 14, player.pos.y + 26, player.pos.z + 16);
    dirLight.target.position.copy(player.pos);
    return;
  }

  const dist = 10.5;
  const height = 5.4;
  const idealX = player.pos.x + Math.sin(state.cameraYaw) * dist;
  const idealZ = player.pos.z + Math.cos(state.cameraYaw) * dist;
  const idealY = player.pos.y + height;

  const smooth = 1 - Math.exp(-8 * dt);
  camera.position.x += (idealX - camera.position.x) * smooth;
  camera.position.y += (idealY - camera.position.y) * smooth;
  camera.position.z += (idealZ - camera.position.z) * smooth;
  camera.lookAt(player.pos.x, player.pos.y + 1.3, player.pos.z);

  // Mantener luz direccional centrada cerca de Borja
  dirLight.position.set(player.pos.x + 14, player.pos.y + 26, player.pos.z + 16);
  dirLight.target.position.copy(player.pos);
}

// Bucle principal
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const time = now / 1000;

  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) toastEl.hidden = true;
  }

  if (state.speechTimer > 0) {
    state.speechTimer -= dt;
    if (state.speechTimer <= 0) speechEl.hidden = true;
  }

  if (state.mode === 'playing') {
    state.levelTime += dt;
    state.totalTime += dt;
    if (state.timeRemaining !== null) {
      const prevSec = Math.ceil(state.timeRemaining);
      state.timeRemaining -= dt;
      if (Math.ceil(state.timeRemaining) !== prevSec) updateHUD();
      if (state.timeRemaining <= 0) {
        const lvl = LEVELS[state.levelIndex];
        state.timeRemaining = lvl.timeLimit || 45;
        respawnBorja();
        showToast('⏱️ ¡Se acabó el tiempo! Vuelve a intentarlo', 2.4);
      }
    }
    state.autoJokeTimer -= dt;
    if (state.autoJokeTimer <= 0) {
      state.autoJokeTimer = 18;
      if (speechEl.hidden) showBorjaJoke('general', 4.4);
    }

    updatePlatforms(time);
    updatePlayer(dt);
    updateWorldItems(dt, time);
    updateParticles(dt);
    updateCamera(dt, time);
  } else if (state.mode === 'victory') {
    updateVictoryCutscene(dt, time);
    updateParticles(dt);
    updateCamera(dt, time);
  }

  // Animación sutil del entorno (lava y nubes 3D)
  if (lavaMesh?.material?.map) {
    lavaMesh.material.map.offset.x = (time * 0.03) % 1;
    lavaMesh.material.map.offset.y = (time * 0.018) % 1;
  }
  if (skyDecor) {
    for (const child of skyDecor.children) {
      if (child.userData?.speed) {
        child.position.x = child.userData.baseX + Math.sin(time * 0.08 * child.userData.speed) * 4.5;
      }
    }
  }
  if (ambientDust) {
    ambientDust.position.y = Math.sin(time * 0.45) * 0.6;
    ambientDust.rotation.y = Math.sin(time * 0.12) * 0.04;
  }

  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Registro PWA del Service Worker
if ('serviceWorker' in navigator) {
  try {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch {
    // Ignorar en entornos sin SW
  }
}

// Capturar errores inesperados en móvil para mostrarlos en pantalla
window.addEventListener('error', (e) => {
  showToast(`⚠️ Error: ${e.message}`, 6.0);
});
window.addEventListener('unhandledrejection', (e) => {
  showToast(`⚠️ Error: ${e.reason?.message || e.reason}`, 6.0);
});

// Arranque inicial con precarga de modelos .glb, cielos HDRI y texturas PBR
const params = new URLSearchParams(window.location.search);
async function boot() {
  if (btnStartPlay) {
    btnStartPlay.disabled = true;
    btnStartPlay.textContent = 'Cargando mundo 3D…';
  }
  await preloadAssets((done, total) => {
    if (btnStartPlay) {
      btnStartPlay.textContent = `Cargando mundo 3D (${Math.round((done / total) * 100)}%)…`;
    }
  });
  if (btnStartPlay) {
    btnStartPlay.disabled = false;
    btnStartPlay.textContent = '¡Jugar con Borja!';
  }

  const nivelParam = parseInt(params.get('nivel'), 10);
  if (params.get('escena') === 'final') {
    loadLevel(LEVELS.length - 1);
    triggerVictoryCutscene();
  } else if (Number.isInteger(nivelParam) && nivelParam >= 1 && nivelParam <= LEVELS.length) {
    loadLevel(nivelParam - 1);
    state.mode = 'playing';
  } else {
    loadLevel(0);
    modalStart.showModal();
  }
  requestAnimationFrame(animate);
}
boot();
