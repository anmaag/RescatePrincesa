import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const MODEL_PATHS = {
  hero_borja: './assets/models/hero_borja.glb',
  princess_angelina: './assets/models/princess_angelina.glb',
  enemy_fan: './assets/models/enemy_fan.glb',
  enemy_monster: './assets/models/enemy_monster.glb',
  boss_flick: './assets/models/boss_flick.glb',
  bed_royal: './assets/models/bed_royal.glb',
  pillar: './assets/models/pillar.glb',
  torch: './assets/models/torch.glb',
  table_terrace: './assets/models/table_terrace.glb',
  barrel: './assets/models/barrel.glb',
  wall_arch: './assets/models/wall_arch.glb',
  banner_red: './assets/models/banner_red.glb',
  banner_blue: './assets/models/banner_blue.glb',
};

const HDRI_PATHS = {
  day: './assets/hdri/day_sky.hdr',
  sunset: './assets/hdri/sunset_sky.hdr',
  night: './assets/hdri/night_sky.hdr',
};

const PBR_PATHS = {
  grass: ['grass_diff.jpg', 'grass_nor.jpg', 'grass_rough.jpg'],
  rock: ['rock_diff.jpg', 'rock_nor.jpg', 'rock_rough.jpg'],
  cobble: ['cobble_diff.jpg', 'cobble_nor.jpg', 'cobble_rough.jpg'],
  wood: ['wood_diff.jpg', 'wood_nor.jpg', 'wood_rough.jpg'],
  marble: ['marble_diff.jpg', 'marble_nor.jpg', 'marble_rough.jpg'],
};

const modelCache = new Map();
const hdriCache = new Map();
const pbrCache = new Map();

let preloadPromise = null;

function configureTexture(tex, isSRGB = false) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function preloadAssets(onProgress = null) {
  if (preloadPromise) return preloadPromise;

  const gltfLoader = new GLTFLoader();
  const rgbeLoader = new RGBELoader();
  const texLoader = new THREE.TextureLoader();

  const modelKeys = Object.keys(MODEL_PATHS);
  const hdriKeys = Object.keys(HDRI_PATHS);
  const pbrKeys = Object.keys(PBR_PATHS);
  const total = modelKeys.length + hdriKeys.length + pbrKeys.length;
  let loaded = 0;

  const bump = () => {
    loaded += 1;
    if (onProgress) onProgress(loaded, total);
  };

  const modelJobs = modelKeys.map((key) =>
    gltfLoader
      .loadAsync(MODEL_PATHS[key])
      .then((gltf) => {
        modelCache.set(key, gltf);
      })
      .catch((err) => {
        console.warn(`No se pudo cargar modelo ${key}:`, err);
      })
      .finally(bump)
  );

  const hdriJobs = hdriKeys.map((key) =>
    rgbeLoader
      .loadAsync(HDRI_PATHS[key])
      .then((tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        hdriCache.set(key, tex);
      })
      .catch((err) => {
        console.warn(`No se pudo cargar HDRI ${key}:`, err);
      })
      .finally(bump)
  );

  const pbrJobs = pbrKeys.map((key) => {
    const [diff, nor, rough] = PBR_PATHS[key];
    return Promise.all([
      texLoader.loadAsync(`./assets/textures/${diff}`),
      texLoader.loadAsync(`./assets/textures/${nor}`),
      texLoader.loadAsync(`./assets/textures/${rough}`),
    ])
      .then(([map, normalMap, roughnessMap]) => {
        configureTexture(map, true);
        configureTexture(normalMap, false);
        configureTexture(roughnessMap, false);
        pbrCache.set(key, { map, normalMap, roughnessMap });
      })
      .catch((err) => {
        console.warn(`No se pudo cargar set PBR ${key}:`, err);
      })
      .finally(bump);
  });

  preloadPromise = Promise.all([...modelJobs, ...hdriJobs, ...pbrJobs]);
  return preloadPromise;
}

export function getModel(key) {
  const gltf = modelCache.get(key);
  if (!gltf) return null;
  const cloned = SkeletonUtils.clone(gltf.scene);
  return { scene: cloned, animations: gltf.animations || [] };
}

export function getHDRI(key = 'day') {
  return hdriCache.get(key) || hdriCache.get('day') || null;
}

export function getPBRSet(name) {
  return pbrCache.get(name) || null;
}

const CLIP_CANDIDATES = {
  idle: ['Idle', 'Unarmed_Idle', 'Idle_A', 'Idle_B'],
  unarmedIdle: ['Unarmed_Idle', 'Idle'],
  walk: ['Walking_A', 'Walking_B', 'Walking_C'],
  run: ['Running_A', 'Running_B', 'Walking_A', 'Walking_B', 'Walk'],
  jump: ['Jump_Full_Short', 'Jump_Idle', 'Jump_Start', 'Jump_Full_Long'],
  cheer: ['Cheer', 'Use_Item', 'Spellcast_Shoot', 'Wave', 'Interact'],
  interact: ['Interact', 'Use_Item', 'PickUp'],
  embrace: ['Spellcast_Raise', 'Blocking', 'Interact'],
  sitDown: ['Sit_Chair_Down', 'Sit_Floor_Down'],
  sitIdle: ['Sit_Chair_Idle', 'Sit_Floor_Idle', 'Sit_Chair_Pose'],
  lieDown: ['Lie_Down'],
  lieIdle: ['Lie_Idle', 'Lie_Pose'],
};

function findClip(animations, stateName) {
  if (!animations?.length) return null;
  const names = CLIP_CANDIDATES[stateName] || [];
  for (const candidate of names) {
    const exact = animations.find((a) => a.name === candidate);
    if (exact) return exact;
  }
  const lc = stateName.toLowerCase();
  const partial = animations.find((a) => a.name.toLowerCase().includes(lc));
  return partial || animations[0];
}

const ONCE_STATES = new Set(['jump', 'sitDown', 'lieDown']);

export function createAnimController(root, animations) {
  if (!animations?.length) {
    return {
      play() {},
      update() {},
      setTimeScale() {},
      current: null,
    };
  }

  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map();
  let currentName = null;
  let currentAction = null;

  const getAction = (stateName, loopOnce = ONCE_STATES.has(stateName)) => {
    if (actions.has(stateName)) return actions.get(stateName);
    const clip = findClip(animations, stateName);
    if (!clip) return null;
    const action = mixer.clipAction(clip);
    if (loopOnce) {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
    actions.set(stateName, action);
    return action;
  };

  return {
    get current() {
      return currentName;
    },
    play(stateName, fade = 0.18, options = {}) {
      const { loopOnce = ONCE_STATES.has(stateName), timeScale = 1 } = options;
      if (stateName === currentName) {
        if (currentAction) currentAction.timeScale = timeScale;
        return;
      }
      const next = getAction(stateName, loopOnce);
      if (!next) return;
      next.reset();
      next.timeScale = timeScale;
      next.fadeIn(fade);
      next.play();
      if (currentAction && currentAction !== next) {
        currentAction.fadeOut(fade);
      }
      currentAction = next;
      currentName = stateName;
    },
    setTimeScale(scale = 1) {
      if (currentAction) currentAction.timeScale = scale;
    },
    update(dt) {
      mixer.update(dt);
    },
  };
}
