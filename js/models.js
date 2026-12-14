import * as THREE from 'three';
import { createAnimController, getModel, getPBRSet } from './assets.js?v=21';
import { getTexture, getTextureSet } from './textures.js?v=20';

const jerseyTextureCache = new Map();

const HIDDEN_WEAPON_RE = /(knife|crossbow|quiver|axe|sword|mug|spellbook|staff|wand|shield|dagger|bow)/i;
function hideWeapons(root) {
  root.traverse((obj) => {
    if (obj.name && HIDDEN_WEAPON_RE.test(obj.name) && (obj.isMesh || obj.isGroup || obj.isObject3D)) {
      if (!/(head|hand|arm|leg|body|torso|chest|spine|hips|foot)/i.test(obj.name)) {
        obj.visible = false;
      }
    }
  });
}

function normalizeGLB(root, targetHeight = 1.85) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const scale = size.y > 0.001 ? targetHeight / size.y : 1;
  root.scale.multiplyScalar(scale);
  root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.material) {
        obj.material = obj.material.clone();
      }
    }
  });
  return root;
}

function clonePBRRepeat(pbr, rx, ry) {
  const map = pbr.map.clone();
  const normalMap = pbr.normalMap.clone();
  const roughnessMap = pbr.roughnessMap.clone();
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap, roughnessMap };
}

function createRoundedRectShape(w, h, r) {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + rad, -hh);
  shape.lineTo(hw - rad, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  shape.lineTo(hw, hh - rad);
  shape.quadraticCurveTo(hw, hh, hw - rad, hh);
  shape.lineTo(-hw + rad, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  shape.lineTo(-hw, -hh + rad);
  shape.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return shape;
}

function createRoundedBoxGeometry(w, h, d, radius = 0.25, bevel = 0.08) {
  const shape = createRoundedRectShape(Math.max(0.05, w - bevel * 2), Math.max(0.05, d - bevel * 2), radius);
  const extrudeDepth = Math.max(0.02, h - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  });
  // Rotate so extrusion axis (Z) becomes vertical Y, centered at origin
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -extrudeDepth / 2, 0);
  // Normalize UVs smoothly across top/sides for clean tiling
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / Math.max(w, 1) + 0.5, pos.getZ(i) / Math.max(d, 1) + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function createHeartGeometry(scale = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(0.45, -0.05, 0.55, 0.35, 0.24, 0.45);
  s.bezierCurveTo(0.08, 0.5, 0.0, 0.35, 0, 0.25);
  s.bezierCurveTo(0.0, 0.35, -0.08, 0.5, -0.24, 0.45);
  s.bezierCurveTo(-0.55, 0.35, -0.45, -0.05, 0, -0.35);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.center();
  geo.scale(scale, scale, scale);
  geo.computeVertexNormals();
  return geo;
}

function createCanProfileGeometry(radius = 0.24, height = 0.64) {
  const half = height / 2;
  const pts = [
    new THREE.Vector2(0, -half),
    new THREE.Vector2(radius * 0.78, -half),
    new THREE.Vector2(radius * 0.94, -half + height * 0.08),
    new THREE.Vector2(radius, -half + height * 0.14),
    new THREE.Vector2(radius, half - height * 0.14),
    new THREE.Vector2(radius * 0.88, half - height * 0.05),
    new THREE.Vector2(radius * 0.84, half),
    new THREE.Vector2(0, half),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function createEyeAssembly(irisColor = 0x1e293b, emissiveColor = 0x000000, emissiveIntensity = 0, radius = 0.068) {
  const eye = new THREE.Group();
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
  );
  sclera.scale.set(0.92, 1.08, 0.55);
  eye.add(sclera);

  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.62, 10, 8),
    new THREE.MeshStandardMaterial({
      color: irisColor,
      emissive: emissiveColor,
      emissiveIntensity,
      roughness: 0.15,
    })
  );
  iris.position.set(0, 0, radius * 0.34);
  iris.scale.set(0.92, 1.02, 0.45);
  eye.add(iris);

  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.24, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  glint.position.set(radius * 0.24, radius * 0.26, radius * 0.55);
  eye.add(glint);

  return eye;
}

export function createBarcaJerseyTexture(numberText = '') {
  const key = String(numberText);
  if (jerseyTextureCache.has(key)) return jerseyTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Franjas verticales azulgrana con degradado sutil
  const stripes = 10;
  const stripeW = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    const grad = ctx.createLinearGradient(i * stripeW, 0, (i + 1) * stripeW, 0);
    if (i % 2 === 0) {
      grad.addColorStop(0, '#003d7a');
      grad.addColorStop(0.5, '#0057ab');
      grad.addColorStop(1, '#003d7a');
    } else {
      grad.addColorStop(0, '#880036');
      grad.addColorStop(0.5, '#b8004c');
      grad.addColorStop(1, '#880036');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Cuello y ribete dorado
  ctx.fillStyle = '#edbb00';
  ctx.fillRect(0, 0, canvas.width, 22);
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);

  // Escudo estilizado en el pecho
  ctx.fillStyle = '#edbb00';
  ctx.beginPath();
  ctx.roundRect(108, 56, 54, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#004d98';
  ctx.fillRect(114, 63, 21, 24);
  ctx.fillStyle = '#a50044';
  ctx.fillRect(135, 63, 21, 24);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(114, 90, 42, 19);

  // Dorsal en la espalda
  if (numberText) {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 6;
    ctx.font = 'bold 94px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(numberText, 384, 136);
    ctx.fillText(numberText, 384, 136);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  jerseyTextureCache.set(key, texture);
  return texture;
}

export function createNameTag(text, bgColor = 'rgba(15, 23, 42, 0.88)', textColor = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(10, 8, 236, 48, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.3, 0.58, 1);
  return sprite;
}

export function createPlatform(pDef, levelId = 1) {
  const [w, h, dLen] = pDef.size;
  const group = new THREE.Group();

  const isGoalGold = pDef.topColor === 0xfef08a || pDef.topColor === 0xfde047;
  const isMoving = Boolean(pDef.move);

  // Determine procedural PBR texture set per level theme
  let topTexName = 'stone';
  let baseTexName = 'rock';
  if (isGoalGold) {
    topTexName = 'gold';
    baseTexName = levelId === 6 ? 'castleStone' : 'stone';
  } else if (levelId === 1) {
    topTexName = pDef.topColor === 0x22c55e || pDef.topColor === 0x4ade80 ? 'grass' : 'marble';
    baseTexName = 'stone';
  } else if (levelId === 2) {
    topTexName = pDef.color === 0xb45309 ? 'wood' : pDef.color === 0x0284c7 ? 'marble' : 'grass';
    baseTexName = 'rock';
  } else if (levelId === 3) {
    topTexName = pDef.color === 0xdc2626 ? 'marble' : 'wood';
    baseTexName = 'rock';
  } else if (levelId === 4) {
    topTexName = 'volcanic';
    baseTexName = 'volcanic';
  } else if (levelId === 5) {
    topTexName = pDef.color === 0x004d98 || pDef.color === 0xa50044 ? 'marble' : 'pitch';
    baseTexName = 'stone';
  } else if (levelId === 6) {
    topTexName = pDef.topColor === 0x818cf8 ? 'marble' : 'castleStone';
    baseTexName = 'castleStone';
  }

  const topSet = getTextureSet(topTexName);
  const baseSet = getTextureSet(baseTexName);

  // Map to real photographic Poly Haven PBR sets when loaded
  const pbrMapName = {
    grass: 'grass',
    marble: 'marble',
    wood: 'wood',
    castleStone: 'cobble',
    stone: 'cobble',
    rock: 'rock',
  };
  const isStreet = levelId === 1 && !isGoalGold;
  const isFootballPitch = levelId === 3 && !isGoalGold && topTexName === 'pitch';
  const isBoardArena = levelId === 5 && !isGoalGold;
  const topPBR = !isGoalGold && !isStreet && !isFootballPitch && !isBoardArena && pbrMapName[topTexName] ? getPBRSet(pbrMapName[topTexName]) : null;
  const basePBR = pbrMapName[baseTexName] ? getPBRSet(pbrMapName[baseTexName]) : null;
  const rxTop = Math.max(1, w / 4.2);
  const ryTop = Math.max(1, dLen / 4.2);
  const topPhoto = topPBR ? clonePBRRepeat(topPBR, rxTop, ryTop) : null;
  const basePhoto = basePBR ? clonePBRRepeat(basePBR, rxTop, Math.max(1, h / 2.2)) : null;

  // Sculpted beveled top deck — EXACT top surface sits at y = +h / 2
  const deckH = Math.min(0.46, h * 0.42);
  const bevel = Math.min(0.11, deckH * 0.28);
  const radius = Math.min(0.65, Math.min(w, dLen) * 0.16);
  const topGeo = createRoundedBoxGeometry(w + 0.14, deckH, dLen + 0.14, radius, bevel);

  const topMat = isStreet
    ? new THREE.MeshStandardMaterial({
        map: getTexture('streetAsphalt'),
        roughness: 0.78,
        metalness: 0.04,
      })
    : isFootballPitch
    ? new THREE.MeshStandardMaterial({
        map: getTexture('stadiumPitch'),
        roughness: 0.78,
        metalness: 0.02,
      })
    : isBoardArena
      ? new THREE.MeshStandardMaterial({
          map: getTexture('boardGame'),
          roughness: 0.36,
          metalness: 0.06,
        })
      : topPhoto
        ? new THREE.MeshStandardMaterial({
            map: topPhoto.map,
            normalMap: topPhoto.normalMap,
            normalScale: new THREE.Vector2(0.85, 0.85),
            roughnessMap: topPhoto.roughnessMap,
            color: topTexName === 'pitch' ? 0x4ade80 : topTexName === 'grass' ? 0xa3e635 : new THREE.Color(pDef.topColor).lerp(new THREE.Color(0xffffff), 0.58),
            roughness: topTexName === 'marble' ? 0.35 : 0.85,
            metalness: topTexName === 'marble' ? 0.08 : 0.02,
          })
        : new THREE.MeshStandardMaterial({
            map: topSet.map,
            bumpMap: topSet.bumpMap,
            bumpScale: topTexName === 'grass' ? 0.08 : 0.045,
            color: isGoalGold ? 0xfef08a : new THREE.Color(pDef.topColor).lerp(new THREE.Color(0xffffff), 0.35),
            roughness: isGoalGold ? 0.22 : topTexName === 'marble' ? 0.28 : 0.72,
            metalness: isGoalGold ? 0.72 : topTexName === 'marble' ? 0.08 : 0.04,
          });

  if (topSet.emissiveMap && levelId === 4) {
    topMat.emissive = new THREE.Color(pDef.topColor === 0xf97316 ? 0xf97316 : 0xea580c);
    topMat.emissiveMap = topSet.emissiveMap;
    topMat.emissiveIntensity = pDef.topColor === 0xf97316 ? 0.9 : 0.45;
  }

  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.y = h / 2 - deckH / 2;
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // Sculpted tapered rock/pedestal underside (no sharp Minecraft cube!)
  const bodyH = Math.max(0.45, h - deckH * 0.65);
  const bodyMat = basePhoto
    ? new THREE.MeshStandardMaterial({
        map: basePhoto.map,
        normalMap: basePhoto.normalMap,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: basePhoto.roughnessMap,
        color: new THREE.Color(pDef.color).lerp(new THREE.Color(0xffffff), 0.48),
        roughness: 0.92,
        metalness: 0.04,
      })
    : new THREE.MeshStandardMaterial({
        map: baseSet.map,
        bumpMap: baseSet.bumpMap,
        bumpScale: 0.08,
        color: new THREE.Color(pDef.color).lerp(new THREE.Color(0xffffff), 0.25),
        roughness: 0.86,
        metalness: 0.05,
      });

  if (isMoving) {
    // Sleek glowing hover-ring rim on moving platforms
    const bodyGeo = createRoundedBoxGeometry(w * 0.94, bodyH, dLen * 0.94, radius * 0.85, 0.12);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = h / 2 - deckH * 0.65 - bodyH / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    const glowMat = new THREE.MeshStandardMaterial({
      color: pDef.topColor,
      emissive: pDef.topColor,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const trim = new THREE.Mesh(
      createRoundedBoxGeometry(w + 0.02, 0.14, dLen + 0.02, radius, 0.04),
      glowMat
    );
    trim.position.y = h / 2 - deckH - 0.04;
    group.add(trim);
  } else {
    // Rounded rock/island upper collar
    const upperBody = new THREE.Mesh(
      createRoundedBoxGeometry(w * 0.96, bodyH, dLen * 0.96, radius * 0.95, 0.16),
      bodyMat
    );
    upperBody.position.y = h / 2 - deckH * 0.65 - bodyH / 2;
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    group.add(upperBody);

    // Sculpted floating island craggy rock cluster underneath (more natural than a single smooth cone)
    const cragRadius = Math.min(w, dLen) * 0.44;
    const cragDepth = Math.min(4.4, Math.max(1.8, Math.min(w, dLen) * 0.48));
    const mainCrag = new THREE.Mesh(new THREE.DodecahedronGeometry(cragRadius * 0.88, 0), bodyMat);
    mainCrag.scale.set(
      (w / Math.min(w, dLen)) * 0.92,
      cragDepth / (cragRadius * 1.45),
      (dLen / Math.min(w, dLen)) * 0.92
    );
    mainCrag.rotation.set(0.25, 0.4, 0.15);
    mainCrag.position.y = -h / 2 - cragDepth * 0.34;
    mainCrag.receiveShadow = true;
    group.add(mainCrag);

    // Secondary surrounding rock outcrops for silhouette depth
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(cragRadius * (0.34 + (i % 2) * 0.08), 0), bodyMat);
      rock.position.set(
        Math.cos(a) * w * 0.24,
        -h / 2 - cragDepth * (0.28 + (i % 2) * 0.16),
        Math.sin(a) * dLen * 0.24
      );
      rock.rotation.set(i * 0.7, i * 1.1, 0.3);
      group.add(rock);
    }
  }

  // Lush grass tufts & pebbles on Level 2 meadow islands
  if (levelId === 2 && !isGoalGold && !isMoving && topTexName === 'grass') {
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 });
    const count = Math.min(8, Math.floor((w + dLen) / 2.2));
    for (let i = 0; i < count; i++) {
      const side = i % 4;
      const t = ((i * 37) % 100) / 100 - 0.5;
      const tx = side === 0 ? -w * 0.43 : side === 1 ? w * 0.43 : t * w * 0.72;
      const tz = side === 2 ? -dLen * 0.43 : side === 3 ? dLen * 0.43 : t * dLen * 0.72;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i % 3) * 0.06, 7, 6), tuftMat);
      tuft.position.set(tx, h / 2 - 0.02, tz);
      tuft.scale.set(1.25, 0.55, 1.25);
      group.add(tuft);
    }
  }

  group.position.set(...pDef.pos);
  return group;
}

export function createHero() {
  const group = new THREE.Group();
  const glb = getModel('hero_borja');

  if (glb) {
    const body = new THREE.Group();
    const model = normalizeGLB(glb.scene, 1.9);
    hideWeapons(model);
    body.add(model);
    group.add(body);

    const anim = createAnimController(model, glb.animations);
    anim.play('idle', 0.05);

    const tintMats = [];
    model.traverse((obj) => {
      if (obj.isMesh && obj.material && !tintMats.includes(obj.material)) {
        tintMats.push(obj.material);
      }
    });

    // Compensate local scale for bone-attached props
    const modelScale = model.scale.x || 1;
    const inv = 1 / modelScale;

    // Capa sutil con color político anclada al hueso del pecho
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.62,
      side: THREE.DoubleSide,
      bumpMap: getTexture('fabricBump'),
      bumpScale: 0.02,
    });
    const capeGeo = new THREE.PlaneGeometry(0.56, 0.78, 4, 6);
    const cPos = capeGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const y = cPos.getY(i);
      const t = (0.39 - y) / 0.78;
      cPos.setZ(i, -Math.pow(t, 1.5) * 0.16);
    }
    capeGeo.translate(0, -0.39, 0);
    capeGeo.computeVertexNormals();
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.castShadow = true;
    const chestBone = model.getObjectByName('chest');
    if (chestBone) {
      cape.scale.setScalar(inv);
      cape.position.set(0, 0.34 * inv, -0.22 * inv);
      cape.rotation.x = 0.22;
      chestBone.add(cape);
    } else {
      cape.position.set(0, 1.25, -0.3);
      cape.rotation.x = 0.22;
      body.add(cape);
    }

    // Lata de Coca-Cola realista anclada a la mano izquierda (handslot.l)
    const colaGroup = new THREE.Group();
    const colaCan = new THREE.Mesh(
      createCanProfileGeometry(0.088, 0.27),
      new THREE.MeshStandardMaterial({ map: getTexture('colaCan'), metalness: 0.72, roughness: 0.18 })
    );
    const colaRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.01, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 })
    );
    colaRim.rotation.x = Math.PI / 2;
    colaRim.position.y = 0.13;
    colaGroup.add(colaCan, colaRim);

    const handL = model.getObjectByName('handslot.l') || model.getObjectByName('hand.l');
    if (handL) {
      colaGroup.scale.setScalar(inv);
      colaGroup.position.set(0, 0.06 * inv, 0.02 * inv);
      colaGroup.rotation.set(0.35, 0, -0.15);
      handL.add(colaGroup);
    } else {
      colaGroup.position.set(-0.36, 0.9, 0.18);
      body.add(colaGroup);
    }

    // Cigarrillo Marlboro realista anclado al hueso de la cabeza (comisura de la boca)
    const cig = new THREE.Group();
    const cigPaper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
    );
    cigPaper.position.y = 0.09;
    const cigFilter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.055, 10),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })
    );
    cigFilter.position.y = 0.0;
    const cigAsh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.018, 0.022, 8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 })
    );
    cigAsh.position.y = 0.168;
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 2.0 })
    );
    ember.position.y = 0.182;
    cig.add(cigFilter, cigPaper, cigAsh, ember);

    const headBone = model.getObjectByName('head');
    if (headBone) {
      cig.scale.setScalar(inv);
      cig.position.set(0.09 * inv, 0.22 * inv, 0.34 * inv);
      cig.rotation.set(Math.PI / 2 + 0.08, 0, -0.2);
      headBone.add(cig);
    } else {
      cig.rotation.x = Math.PI / 2;
      cig.position.set(0.11, 1.38, 0.34);
      body.add(cig);
    }

    const dummyPivot = { rotation: { x: 0, y: 0, z: 0 } };
    group.userData = {
      body,
      model,
      anim,
      isGLB: true,
      tintMats,
      ember,
      leftLeg: dummyPivot,
      rightLeg: dummyPivot,
      leftArm: dummyPivot,
      rightArm: dummyPivot,
      cape,
      torsoMat: capeMat,
      capeMat,
      bones: {
        hips: model.getObjectByName('hips'),
        spine: model.getObjectByName('spine'),
        chest: model.getObjectByName('chest'),
        head: model.getObjectByName('head'),
        upperArmL: model.getObjectByName('upperarm.l'),
        upperArmR: model.getObjectByName('upperarm.r'),
        lowerArmL: model.getObjectByName('lowerarm.l'),
        lowerArmR: model.getObjectByName('lowerarm.r'),
      },
    };
    return group;
  }

  const fabricBump = getTexture('fabricBump');

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.52,
    bumpMap: fabricBump,
    bumpScale: 0.015,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.58 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4a2912, roughness: 0.72 });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.62,
    side: THREE.DoubleSide,
    bumpMap: fabricBump,
    bumpScale: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.74 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const shoeAccentMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });

  const body = new THREE.Group();
  group.add(body);

  // Piernas con pivote en la cadera y zapatillas esculpidas
  const buildLeg = (xOffset) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.52, 0);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.26, 6, 12), pantsMat);
    leg.position.y = -0.22;
    leg.castShadow = true;
    legPivot.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), shoeMat);
    shoe.position.set(0, -0.42, 0.07);
    shoe.scale.set(0.95, 0.68, 1.45);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 6, 14), shoeAccentMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, -0.42, 0.04);
    legPivot.add(stripe);

    return legPivot;
  };

  const leftLeg = buildLeg(-0.18);
  const rightLeg = buildLeg(0.18);
  body.add(leftLeg, rightLeg);

  // Torso redondeado (túnica estilizada)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.66, 18), whiteMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.325, 16, 12), whiteMat);
  chest.position.y = 1.06;
  chest.scale.set(1.05, 0.68, 0.78);
  chest.castShadow = true;
  body.add(chest);

  const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.048, 8, 20), goldMat);
  skirtHem.rotation.x = Math.PI / 2;
  skirtHem.position.y = 0.56;
  body.add(skirtHem);

  // Cinturón y hebilla dorada
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.055, 8, 20), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.66;
  body.add(belt);

  const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), goldMat);
  buckle.position.set(0, 0.66, 0.35);
  buckle.scale.set(1.15, 0.9, 0.45);
  body.add(buckle);

  // Emblema dorado en el pecho
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 1), goldMat);
  emblem.position.set(0, 0.98, 0.31);
  emblem.scale.set(1, 1.15, 0.5);
  body.add(emblem);

  // Capa curvada con movimiento
  const capeGeo = new THREE.PlaneGeometry(0.62, 0.88, 6, 8);
  const cPos = capeGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const t = (0.44 - y) / 0.88; // 0 top -> 1 bottom
    cPos.setX(i, x * (0.78 + t * 0.42));
    cPos.setZ(i, -Math.pow(t, 1.6) * 0.22 - Math.abs(x) * 0.08);
  }
  capeGeo.translate(0, -0.44, 0);
  capeGeo.computeVertexNormals();
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 1.18, -0.26);
  cape.rotation.x = 0.16;
  cape.castShadow = true;
  body.add(cape);

  // Broches dorados en los hombros
  const claspL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), goldMat);
  claspL.position.set(-0.24, 1.18, -0.14);
  const claspR = claspL.clone();
  claspR.position.x = 0.24;
  body.add(claspL, claspR);

  // Brazos articulados con manos redondeadas
  const buildArm = (xOffset) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.12, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.3, 6, 12), whiteMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), skinMat);
    hand.position.y = -0.4;
    hand.castShadow = true;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = buildArm(-0.41);
  const rightArm = buildArm(0.41);
  body.add(leftArm, rightArm);

  // Lata de Coca-Cola brillante en la mano izquierda
  const colaTex = getTexture('colaCan');
  const colaCan = new THREE.Mesh(
    createCanProfileGeometry(0.085, 0.26),
    new THREE.MeshStandardMaterial({ map: colaTex, metalness: 0.55, roughness: 0.22 })
  );
  colaCan.position.set(0, -0.44, 0.12);
  colaCan.rotation.x = 0.25;
  leftArm.add(colaCan);

  // Cabeza expresiva redondeada
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12), skinMat);
  neck.position.y = 1.26;
  body.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), skinMat);
  head.position.y = 1.54;
  head.scale.set(1.0, 1.03, 0.96);
  head.castShadow = true;
  body.add(head);

  // Orejas y nariz
  const earGeo = new THREE.SphereGeometry(0.07, 10, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.3, 1.52, 0);
  const earR = earL.clone();
  earR.position.x = 0.3;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
  nose.position.set(0, 1.51, 0.3);
  nose.scale.set(0.95, 0.85, 1.15);
  body.add(earL, earR, nose);

  // Ojos expresivos y cejas
  const eyeL = createEyeAssembly(0x3b2314, 0, 0, 0.068);
  eyeL.position.set(-0.11, 1.57, 0.265);
  const eyeR = createEyeAssembly(0x3b2314, 0, 0, 0.068);
  eyeR.position.set(0.11, 1.57, 0.265);
  body.add(eyeL, eyeR);

  const browGeo = new THREE.CapsuleGeometry(0.018, 0.08, 4, 6);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.rotation.z = Math.PI / 2 - 0.14;
  browL.position.set(-0.11, 1.66, 0.27);
  const browR = browL.clone();
  browR.rotation.z = Math.PI / 2 + 0.14;
  browR.position.x = 0.11;
  body.add(browL, browR);

  // Pelo con volumen y cinta dorada
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.325, 18, 14), hairMat);
  hairCap.position.set(0, 1.6, -0.04);
  hairCap.scale.set(1.03, 0.9, 1.02);
  hairCap.castShadow = true;
  body.add(hairCap);

  const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), hairMat);
  quiff.position.set(0.03, 1.82, 0.14);
  quiff.scale.set(1.3, 0.72, 1.1);
  body.add(quiff);

  const tuftL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), hairMat);
  tuftL.position.set(-0.22, 1.72, 0.08);
  const tuftR = tuftL.clone();
  tuftR.position.x = 0.22;
  body.add(tuftL, tuftR);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.036, 8, 24), goldMat);
  headband.rotation.x = Math.PI / 2 - 0.15;
  headband.position.set(0, 1.68, 0.01);
  body.add(headband);

  // Cigarrillo Marlboro con filtro y brasa encendida
  const cig = new THREE.Group();
  const cigPaper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
  );
  cigPaper.position.y = 0.09;
  const cigFilter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.021, 0.06, 8),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
  );
  cigFilter.position.y = -0.02;
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.5 })
  );
  ember.position.y = 0.19;
  cig.add(cigPaper, cigFilter, ember);
  cig.rotation.x = Math.PI / 2 + 0.08;
  cig.rotation.z = -0.22;
  cig.position.set(0.11, 1.43, 0.27);
  body.add(cig);

  group.userData = { body, leftLeg, rightLeg, leftArm, rightArm, cape, torsoMat: whiteMat, capeMat };
  return group;
}

export function setHeroTheme(heroMesh, theme = 'neutral') {
  if (!heroMesh?.userData) return;
  const { torsoMat, capeMat, isGLB, tintMats } = heroMesh.userData;
  const tintHex = theme === 'green' ? 0x22c55e : theme === 'red' ? 0xef4444 : 0xe2e8f0;
  const capeHex = theme === 'green' ? 0x15803d : theme === 'red' ? 0x991b1b : 0x64748b;

  if (torsoMat) torsoMat.color.setHex(tintHex);
  if (capeMat) capeMat.color.setHex(capeHex);

  if (isGLB && Array.isArray(tintMats)) {
    const subtleTint = new THREE.Color(theme === 'green' ? 0x86efac : theme === 'red' ? 0xfca5a5 : 0xffffff);
    for (const m of tintMats) {
      if (m.color) m.color.copy(subtleTint);
    }
  }
}

let lingerieTexCache = null;
function createLingerieTexture() {
  if (lingerieTexCache) return lingerieTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base warm skin tone
  ctx.fillStyle = '#f5cba7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm shading
  const skinGrad = ctx.createLinearGradient(0, 0, 0, 512);
  skinGrad.addColorStop(0, 'rgba(255, 228, 204, 0.25)');
  skinGrad.addColorStop(1, 'rgba(217, 155, 118, 0.22)');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Crimson & black satin corset / bodysuit base
  const satinGrad = ctx.createLinearGradient(0, 120, 0, 420);
  satinGrad.addColorStop(0, '#be123c');
  satinGrad.addColorStop(0.45, '#881337');
  satinGrad.addColorStop(1, '#1e1b2e');
  ctx.fillStyle = satinGrad;
  ctx.fillRect(0, 130, 512, 260);

  // Scalloped black lace trim along top & bottom
  ctx.fillStyle = '#18181b';
  for (let x = 0; x <= 512; x += 24) {
    ctx.beginPath();
    ctx.arc(x, 130, 13, 0, Math.PI, false);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, 390, 13, 0, Math.PI, true);
    ctx.fill();
  }

  // Delicate satin straps
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(110, 0, 22, 140);
  ctx.fillRect(380, 0, 22, 140);

  // Heart-shaped lace bustier & corsetry boning lines
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
  ctx.lineWidth = 4;
  for (const bx of [128, 200, 256, 312, 384]) {
    ctx.beginPath();
    ctx.moveTo(bx, 150);
    ctx.lineTo(bx, 370);
    ctx.stroke();
  }

  // Lace floral pattern overlay
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.45)';
  ctx.lineWidth = 2;
  for (let y = 165; y <= 360; y += 36) {
    for (let x = 24; x <= 490; x += 44) {
      ctx.beginPath();
      ctx.arc(x + ((y / 36) % 2) * 20, y, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Satin waist ribbon & bow
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, 258, 512, 18);
  ctx.fillStyle = '#fda4af';
  ctx.beginPath();
  ctx.ellipse(244, 267, 14, 9, -0.25, 0, Math.PI * 2);
  ctx.ellipse(268, 267, 14, 9, 0.25, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  lingerieTexCache = tex;
  return tex;
}

let stockingTexCache = null;
function createStockingTexture() {
  if (stockingTexCache) return stockingTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Upper thigh warm skin
  ctx.fillStyle = '#f5cba7';
  ctx.fillRect(0, 0, 256, 72);

  // Crimson lace garter band
  ctx.fillStyle = '#be123c';
  ctx.fillRect(0, 68, 256, 20);
  ctx.fillStyle = '#18181b';
  for (let x = 0; x <= 256; x += 16) {
    ctx.beginPath();
    ctx.arc(x, 88, 8, 0, Math.PI, false);
    ctx.fill();
  }

  // Sheer dark burgundy-black thigh-high stockings
  const stockGrad = ctx.createLinearGradient(0, 88, 0, 224);
  stockGrad.addColorStop(0, '#3b0718');
  stockGrad.addColorStop(0.5, '#1f1024');
  stockGrad.addColorStop(1, '#18181b');
  ctx.fillStyle = stockGrad;
  ctx.fillRect(0, 88, 256, 136);

  // Crimson heels at the bottom
  ctx.fillStyle = '#e11d48';
  ctx.fillRect(0, 224, 256, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  stockingTexCache = tex;
  return tex;
}

export function createPrincess() {
  const group = new THREE.Group();
  const glb = getModel('princess_angelina');
  if (glb) {
    hideWeapons(glb.scene);
    // Remove witch-like mage hat and heavy cape before normalizing height
    glb.scene.traverse((obj) => {
      if (obj.name && /mage_hat|mage_cape/i.test(obj.name)) {
        obj.visible = false;
      }
    });

    const model = normalizeGLB(glb.scene, 1.85);
    const lingerieMat = new THREE.MeshStandardMaterial({
      map: createLingerieTexture(),
      roughness: 0.42,
      metalness: 0.08,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf5cba7,
      roughness: 0.48,
      metalness: 0.04,
    });
    const stockingMat = new THREE.MeshStandardMaterial({
      map: createStockingTexture(),
      roughness: 0.45,
      metalness: 0.06,
    });

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      if (/mage_body/i.test(obj.name)) {
        obj.material = lingerieMat;
      } else if (/mage_arm/i.test(obj.name)) {
        obj.material = skinMat;
      } else if (/mage_leg/i.test(obj.name)) {
        obj.material = stockingMat;
      }
    });
    group.add(model);

    const anim = createAnimController(model, glb.animations);
    anim.play('cheer', 0.1);

    const inv = 1 / (model.scale.x || 1);
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.38, metalness: 0.12 });
    const laceMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.44, metalness: 0.14 });
    const darkLaceMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, side: THREE.DoubleSide });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 });

    // Cabello dorado ondulado + tiara real directamente sobre la cabeza (sin sombrero de bruja)
    const headDecor = new THREE.Group();
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), hairMat);
    hairCap.position.set(0, 0.33, -0.05);
    hairCap.scale.set(1.06, 0.96, 1.08);
    headDecor.add(hairCap);

    const backWaves = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.36, 8, 14), hairMat);
    backWaves.position.set(0, 0.08, -0.2);
    backWaves.scale.set(1.16, 1.0, 0.68);
    headDecor.add(backWaves);

    for (const side of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 6, 10), hairMat);
      lock.position.set(side * 0.23, 0.14, 0.04);
      lock.rotation.z = side * -0.18;
      headDecor.add(lock);
    }

    const crown = new THREE.Group();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.1, 16), goldMat);
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 8), goldMat);
      spike.position.set(Math.cos(a) * 0.145, 0.095, Math.sin(a) * 0.145);
      crown.add(spike);
    }
    const tiaraGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.048, 0),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.15 })
    );
    tiaraGem.position.set(0, 0.02, 0.16);
    crown.add(tiaraGem);
    crown.position.set(0, 0.56, 0.01);
    headDecor.add(crown);

    const pHead = model.getObjectByName('head');
    if (pHead) {
      headDecor.scale.setScalar(inv);
      pHead.add(headDecor);
    } else {
      headDecor.position.y = 1.48;
      group.add(headDecor);
    }

    // Gargantilla de encaje carmesí en el cuello/pecho
    const chestBone = model.getObjectByName('chest');
    if (chestBone) {
      const choker = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 18), laceMat);
      choker.rotation.x = Math.PI / 2;
      choker.scale.setScalar(inv);
      choker.position.set(0, 0.36 * inv, 0.02 * inv);
      chestBone.add(choker);
    }

    // Volante de encaje y liguero en la cadera
    const hipsBone = model.getObjectByName('hips');
    if (hipsBone) {
      const laceBelt = new THREE.Group();
      const garterSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.16, 18, 1, true), darkLaceMat);
      garterSkirt.position.y = -0.02;
      const ribbonRing = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.026, 8, 20), laceMat);
      ribbonRing.rotation.x = Math.PI / 2;
      ribbonRing.position.y = 0.04;
      laceBelt.add(garterSkirt, ribbonRing);
      laceBelt.scale.setScalar(inv);
      hipsBone.add(laceBelt);
    }

    const heart = new THREE.Mesh(
      createHeartGeometry(0.48),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.9, roughness: 0.2 })
    );
    heart.position.y = 2.45;
    group.add(heart);

    const tag = createNameTag('👑 Angelina', 'rgba(190, 24, 93, 0.92)', '#fef08a');
    tag.position.y = 2.98;
    group.add(tag);

    const dummyPivot = { rotation: { x: 0, y: 0, z: 0 } };
    group.userData = {
      anim,
      model,
      isGLB: true,
      leftArm: dummyPivot,
      rightArm: dummyPivot,
      heart,
      bones: {
        hips: model.getObjectByName('hips'),
        spine: model.getObjectByName('spine'),
        chest: chestBone,
        head: pHead,
        upperArmL: model.getObjectByName('upperarm.l'),
        upperArmR: model.getObjectByName('upperarm.r'),
        lowerArmL: model.getObjectByName('lowerarm.l'),
        lowerArmR: model.getObjectByName('lowerarm.r'),
      },
    };
    return group;
  }

  const fabricBump = getTexture('fabricBump');

  const lingerieMat = new THREE.MeshStandardMaterial({
    color: 0xbe123c,
    roughness: 0.36,
    metalness: 0.14,
    bumpMap: fabricBump,
    bumpScale: 0.015,
  });
  const blackLaceMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.1 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4, metalness: 0.12 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });

  // Piernas estilizadas con medias oscuras y liguero carmesí
  for (const x of [-0.14, 0.14]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 6, 10), skinMat);
    thigh.position.set(x, 0.62, 0);
    const garter = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 14), lingerieMat);
    garter.rotation.x = Math.PI / 2;
    garter.position.set(x, 0.52, 0);
    const stocking = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 6, 10), blackLaceMat);
    stocking.position.set(x, 0.26, 0);
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.18), lingerieMat);
    heel.position.set(x, 0.05, 0.03);
    group.add(thigh, garter, stocking, heel);
  }

  // Culotte y volante de encaje en la cadera
  const hipLace = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 18), blackLaceMat);
  hipLace.position.y = 0.88;
  group.add(hipLace);

  // Corsé / lencería ajustada
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.46, 16), lingerieMat);
  bodice.position.y = 1.18;
  bodice.castShadow = true;
  group.add(bodice);

  // Brazos suaves saludando
  const buildArm = (x, rotZ) => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.32, 0);
    arm.rotation.z = rotZ;
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3, 6, 10), skinMat);
    limb.position.y = -0.18;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
    hand.position.y = -0.38;
    arm.add(limb, hand);
    return arm;
  };
  const leftArm = buildArm(-0.29, 0.6);
  const rightArm = buildArm(0.29, -0.6);
  group.add(leftArm, rightArm);

  // Cabeza y rostro expresivo
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  group.add(head);

  const eyeL = createEyeAssembly(0x0284c7, 0, 0, 0.056);
  eyeL.position.set(-0.1, 1.64, 0.24);
  const eyeR = createEyeAssembly(0x0284c7, 0, 0, 0.056);
  eyeR.position.set(0.1, 1.64, 0.24);
  group.add(eyeL, eyeR);

  // Mejillas rosadas
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.7 });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), cheekMat);
  cheekL.position.set(-0.16, 1.56, 0.21);
  cheekL.scale.set(1.2, 0.7, 0.4);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.16;
  group.add(cheekL, cheekR);

  // Cabello dorado ondulado
  const hairMain = new THREE.Mesh(new THREE.SphereGeometry(0.305, 18, 14), hairMat);
  hairMain.position.set(0, 1.66, -0.05);
  hairMain.castShadow = true;
  group.add(hairMain);

  const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 8, 14), hairMat);
  backHair.position.set(0, 1.38, -0.18);
  backHair.scale.set(1.15, 1.0, 0.72);
  group.add(backHair);

  // Tiara real de 5 puntas con gema
  const crownGroup = new THREE.Group();
  crownGroup.position.y = 1.94;
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.12, 16), goldMat);
  crownGroup.add(crownBand);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), goldMat);
    spike.position.set(Math.cos(a) * 0.15, 0.11, Math.sin(a) * 0.15);
    crownGroup.add(spike);
  }
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.15 })
  );
  gem.position.set(0, 0.02, 0.175);
  crownGroup.add(gem);
  group.add(crownGroup);

  // Corazón 3D real flotando
  const heart = new THREE.Mesh(
    createHeartGeometry(0.45),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.2 })
  );
  heart.position.y = 2.38;
  group.add(heart);

  const tag = createNameTag('👑 Angelina', 'rgba(190, 24, 93, 0.9)', '#fef08a');
  tag.position.y = 2.9;
  group.add(tag);

  group.userData = { leftArm, rightArm, heart };
  return group;
}

export function createSoccerBall(radius = 0.42) {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 22, 18),
    new THREE.MeshStandardMaterial({
      map: getTexture('soccerBall'),
      roughness: 0.34,
      metalness: 0.08,
    })
  );
  ball.castShadow = true;
  ball.receiveShadow = true;
  group.add(ball);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.5, radius * 2.5),
    new THREE.MeshBasicMaterial({ map: getTexture('softShadow'), transparent: true, opacity: 0.65, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -radius + 0.03;
  group.add(shadow);

  group.userData = { ball };
  return group;
}

export const DECOR_COLLIDERS = {
  barrel: { halfX: 0.56, halfZ: 0.56, height: 1.15, solidTop: true },
  table: { halfX: 0.95, halfZ: 0.72, height: 1.25, solidTop: true },
  console: { halfX: 0.92, halfZ: 0.58, height: 1.85, solidTop: false },
  dice: { halfX: 0.62, halfZ: 0.62, height: 1.16, solidTop: true },
  meeple: { halfX: 0.48, halfZ: 0.48, height: 1.45, solidTop: false },
  pack: { halfX: 0.45, halfZ: 0.25, height: 1.18, solidTop: true },
  cola_giant: { halfX: 0.64, halfZ: 0.64, height: 1.75, solidTop: false },
  pillar: { halfX: 0.56, halfZ: 0.56, height: 3.4, solidTop: false },
  ballot: { halfX: 0.58, halfZ: 0.58, height: 1.15, solidTop: true },
  crate: { halfX: 0.78, halfZ: 0.78, height: 1.35, solidTop: true },
  barricade: { halfX: 0.65, halfZ: 1.55, height: 1.15, solidTop: true },
  van: { halfX: 2.3, halfZ: 1.2, height: 2.2, solidTop: true },
  tree: { halfX: 0.45, halfZ: 0.45, height: 2.8, solidTop: false },
};

export function createProjectile(isEnemy = false) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: isEnemy ? 0xff4500 : 0xfacc15,
    emissive: isEnemy ? 0xef4444 : 0xf97316,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(isEnemy ? 0.38 : 0.2, 12, 10),
    mat
  );
  if (!isEnemy) {
    core.scale.set(1.5, 0.85, 0.85);
  } else {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.065, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.15, 10),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.85 })
    );
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.62;
    group.add(halo, tail);
  }
  group.add(core);
  return group;
}

export function createEnemy(type = 'fan') {
  const group = new THREE.Group();
  const isBoss = type === 'lluis' || type === 'andres' || type === 'flick' || type === 'captain';
  const scale = type === 'flick' ? 1.55 : type === 'captain' ? 1.42 : isBoss ? 1.32 : 1.0;

  // Sombra de contacto suave bajo todos los enemigos
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.MeshBasicMaterial({ map: getTexture('softShadow'), transparent: true, opacity: 0.62, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  group.add(contactShadow);

  // Monstruo esquelético y jefe Hansi Flick usan modelos .glb animados
  const useGLBMonster = type === 'monster' || type === 'flick';
  const modelKey = type === 'flick' ? 'boss_flick' : 'enemy_monster';
  const glb = useGLBMonster ? getModel(modelKey) : null;

  if (glb) {
    const model = normalizeGLB(glb.scene, 1.85);
    hideWeapons(model);
    const tintHex = type === 'flick' ? 0xc084fc : 0xf472b6;
    model.traverse((obj) => {
      if (obj.isMesh && obj.material?.color) {
        obj.material.color.lerp(new THREE.Color(tintHex), 0.22);
      }
    });
    group.add(model);

    const anim = createAnimController(model, glb.animations);
    anim.play('run', 0.1);

    // Anillo azulgrana en el suelo para identificar claramente al rival del Barça
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.045, 8, 24),
      new THREE.MeshStandardMaterial({
        color: type === 'flick' ? 0xa855f7 : 0x004d98,
        emissive: type === 'flick' ? 0x7e22ce : 0xa50044,
        emissiveIntensity: 0.75,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    group.add(ring);

    if (type === 'flick') {
      const tag = createNameTag('💀 Hansi Flick', 'rgba(127, 29, 29, 0.95)', '#fef08a');
      tag.position.y = 2.45;
      group.add(tag);
    }

    group.scale.setScalar(scale);
    const dummyPivot = { rotation: { x: 0, y: 0, z: 0 } };
    group.userData = { anim, isGLB: true, leftLeg: dummyPivot, rightLeg: dummyPivot, leftArm: dummyPivot, rightArm: dummyPivot, baseScale: scale };
    return group;
  }

  const isMonster = type === 'monster' || type === 'flick';
  const numberMap = { fan: '12', monster: '66', lluis: '10', andres: '9', flick: '1', captain: '10' };
  const jerseyTex = createBarcaJerseyTexture(numberMap[type] || '10');
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.5,
    bumpMap: getTexture('fabricBump'),
    bumpScale: 0.015,
  });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x003366, roughness: 0.68 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xa50044, roughness: 0.65 });
  const cleatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({
    color: type === 'flick' ? 0x6d28d9 : isMonster ? 0x22c55e : 0xfdba74,
    roughness: 0.58,
  });

  // Piernas redondeadas con medias y botas
  const buildLeg = (xOffset) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.44, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.14, 6, 10), shortsMat);
    thigh.position.y = -0.1;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 6, 10), sockMat);
    shin.position.y = -0.28;
    legPivot.add(shin);

    const cleat = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), cleatMat);
    cleat.position.set(0, -0.38, 0.06);
    cleat.scale.set(0.95, 0.62, 1.45);
    cleat.castShadow = true;
    legPivot.add(cleat);

    return legPivot;
  };

  const leftLeg = buildLeg(-0.16);
  const rightLeg = buildLeg(0.16);
  group.add(leftLeg, rightLeg);

  // Torso atlético redondeado con camiseta del Barça
  const torsoRTop = isMonster ? 0.38 : 0.3;
  const torsoRBot = isMonster ? 0.32 : 0.28;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(torsoRTop, torsoRBot, 0.66, 20), jerseyMat);
  torso.position.y = 0.78;
  torso.scale.set(1.08, 1, 0.8);
  torso.castShadow = true;
  group.add(torso);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(torsoRTop * 0.98, 16, 12), jerseyMat);
  shoulderCap.position.y = 1.0;
  shoulderCap.scale.set(1.08, 0.5, 0.8);
  group.add(shoulderCap);

  // Brazos redondeados
  const buildArm = (xOffset) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.0, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), skinMat);
    arm.position.y = -0.18;
    arm.castShadow = true;
    armPivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), skinMat);
    hand.position.y = -0.38;
    armPivot.add(hand);
    return armPivot;
  };

  const leftArm = buildArm(-(torsoRTop + 0.12));
  const rightArm = buildArm(torsoRTop + 0.12);
  group.add(leftArm, rightArm);

  // Cabeza orgánica
  const headR = isMonster ? 0.32 : 0.28;
  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 18, 14), skinMat);
  head.position.y = 1.4;
  head.castShadow = true;
  group.add(head);

  // Ojos enfadados expresivos
  const eyeL = createEyeAssembly(
    isBoss ? 0xef4444 : 0x0f172a,
    isBoss ? 0xef4444 : 0x000000,
    isBoss ? 0.9 : 0,
    isMonster ? 0.068 : 0.056
  );
  eyeL.position.set(-0.1, 1.42, headR * 0.88);
  const eyeR = createEyeAssembly(
    isBoss ? 0xef4444 : 0x0f172a,
    isBoss ? 0xef4444 : 0x000000,
    isBoss ? 0.9 : 0,
    isMonster ? 0.068 : 0.056
  );
  eyeR.position.set(0.1, 1.42, headR * 0.88);
  group.add(eyeL, eyeR);

  // Cejas fruncidas
  const browMat = new THREE.MeshStandardMaterial({ color: isMonster ? 0x14532d : 0x1e293b, roughness: 0.7 });
  const browGeo = new THREE.CapsuleGeometry(0.018, 0.09, 4, 6);
  const browL = new THREE.Mesh(browGeo, browMat);
  browL.position.set(-0.1, 1.5, headR * 0.92);
  browL.rotation.z = Math.PI / 2 - 0.35;
  const browR = browL.clone();
  browR.position.x = 0.1;
  browR.rotation.z = Math.PI / 2 + 0.35;
  group.add(browL, browR);

  if (isMonster) {
    // Cuernos curvados
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
    const hornGeo = new THREE.ConeGeometry(0.085, 0.34, 12);
    const hornL = new THREE.Mesh(hornGeo, hornMat);
    hornL.position.set(-0.2, 1.72, 0.02);
    hornL.rotation.z = 0.38;
    const hornR = new THREE.Mesh(hornGeo, hornMat);
    hornR.position.set(0.2, 1.72, 0.02);
    hornR.rotation.z = -0.38;
    group.add(hornL, hornR);
  } else {
    // Gorra deportiva redondeada con visera
    const capColor = type === 'lluis' ? 0x16a34a : type === 'andres' ? 0x004d98 : 0x1e293b;
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
    dome.position.y = 1.44;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(headR * 0.85, headR * 0.88, 0.04, 14), capMat);
    brim.position.set(0, 1.46, 0.22);
    brim.scale.set(1.0, 1, 0.85);
    brim.rotation.x = 0.1;
    group.add(dome, brim);
  }

  if (type === 'lluis') {
    // Banda verde de líder y palo de golf metálico
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.055, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 })
    );
    sash.rotation.set(Math.PI / 2 - 0.3, 0.25, 0.45);
    sash.position.y = 0.86;
    group.add(sash);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 1.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
    );
    shaft.position.set(torsoRTop + 0.18, 0.56, 0.26);
    shaft.rotation.x = 0.42;
    const clubHead = new THREE.Mesh(
      createRoundedBoxGeometry(0.16, 0.11, 0.28, 0.04, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.22 })
    );
    clubHead.position.set(torsoRTop + 0.18, 0.06, 0.54);
    group.add(shaft, clubHead);
  }

  if (type === 'flick') {
    // Capa oscura y pelo plateado
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 1.05, 4, 6),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, side: THREE.DoubleSide })
    );
    cape.position.set(0, 0.68, -0.34);
    cape.rotation.x = 0.22;
    group.add(cape);

    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.04, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 1.0 })
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.05;
    group.add(aura);
  }

  if (type === 'lluis') {
    const tag = createNameTag('⛳ Lluis (BOX)', 'rgba(21, 128, 61, 0.94)', '#fde047');
    tag.position.y = 2.3;
    group.add(tag);
  } else if (type === 'andres') {
    const tag = createNameTag('😈 Andrés', 'rgba(0, 77, 152, 0.92)', '#fde047');
    tag.position.y = 2.3;
    group.add(tag);
  } else if (type === 'captain') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.03, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(0.42, 0.96, 0);
    group.add(band);
    const tag = createNameTag('⚽ Capitán Culé', 'rgba(153, 27, 27, 0.94)', '#fde047');
    tag.position.y = 2.35;
    group.add(tag);
  } else if (type === 'flick') {
    const tag = createNameTag('💀 Hansi Flick', 'rgba(127, 29, 29, 0.95)', '#fef08a');
    tag.position.y = 2.45;
    group.add(tag);
  }

  // Balón de fútbol rodando a los pies de los futbolistas del Barça
  let dribbleBall = null;
  if (!isMonster && type !== 'lluis') {
    dribbleBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({ map: getTexture('soccerBall'), roughness: 0.35 })
    );
    dribbleBall.position.set(0.18, 0.22, 0.48);
    dribbleBall.castShadow = true;
    group.add(dribbleBall);
  }

  group.scale.setScalar(scale);
  group.userData = { leftLeg, rightLeg, leftArm, rightArm, dribbleBall, baseScale: scale };
  return group;
}

export function createEnvelope() {
  const group = new THREE.Group();

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.35,
    metalness: 0.15,
    emissive: 0xfde047,
    emissiveIntensity: 0.14,
  });
  const billMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x15803d,
    emissiveIntensity: 0.32,
    roughness: 0.38,
  });
  const sealMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.2 });

  const body = new THREE.Mesh(createRoundedBoxGeometry(0.76, 0.48, 0.12, 0.05, 0.02), paperMat);
  body.castShadow = true;
  group.add(body);

  const bill = new THREE.Mesh(createRoundedBoxGeometry(0.56, 0.28, 0.05, 0.03, 0.01), billMat);
  bill.position.set(0, 0.25, 0);
  bill.rotation.z = 0.08;
  group.add(bill);

  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18), sealMat);
  seal.rotation.x = Math.PI / 2;
  group.add(seal);

  return group;
}

export function createColaCan() {
  const group = new THREE.Group();
  const canTex = getTexture('colaCan');
  const redMat = new THREE.MeshStandardMaterial({
    map: canTex,
    metalness: 0.62,
    roughness: 0.2,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.14,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });

  const can = new THREE.Mesh(createCanProfileGeometry(0.24, 0.66), redMat);
  can.castShadow = true;
  group.add(can);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 8, 20), silverMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.325;
  group.add(rim);

  return group;
}

export function createPepsiCan() {
  const group = new THREE.Group();
  const canTex = getTexture('pepsiCan');
  const blueMat = new THREE.MeshStandardMaterial({
    map: canTex,
    metalness: 0.62,
    roughness: 0.2,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.18,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });

  const can = new THREE.Mesh(createCanProfileGeometry(0.24, 0.66), blueMat);
  can.castShadow = true;
  group.add(can);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 8, 20), silverMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.325;
  group.add(rim);

  return group;
}

export function createBouncePad(isGold = false) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
  const topMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0xfacc15 : 0xef4444,
    emissive: isGold ? 0xca8a04 : 0x991b1b,
    emissiveIntensity: isGold ? 0.65 : 0.32,
    roughness: 0.28,
    metalness: isGold ? 0.6 : 0.12,
  });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.52, 0.38, 18), baseMat);
  stem.position.y = 0.19;
  group.add(stem);

  // Smooth mushroom-cap bounce pad
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), topMat);
  cap.position.y = 0.26;
  cap.scale.y = 0.52;
  cap.castShadow = true;
  group.add(cap);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), spotMat);
    spot.position.set(Math.cos(a) * 0.45, 0.58, Math.sin(a) * 0.45);
    spot.scale.y = 0.4;
    group.add(spot);
  }

  return group;
}

export function createCheckpoint() {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.2 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.18, 16), goldMat);
  base.position.y = 0.09;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.55, 12), metalMat);
  pole.position.y = 1.28;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), goldMat);
  finial.position.y = 2.6;
  group.add(finial);

  const flagGeo = new THREE.PlaneGeometry(0.96, 0.56, 8, 2);
  const fPos = flagGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const u = (fPos.getX(i) + 0.48) / 0.96;
    fPos.setZ(i, Math.sin(u * Math.PI * 2) * 0.06 * u);
  }
  flagGeo.computeVertexNormals();

  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.5,
  });
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0.5, 2.18, 0);
  group.add(flag);

  group.userData = { flag, flagMat };
  return group;
}

export function createPortal() {
  const group = new THREE.Group();
  const goldSet = getTextureSet('gold');
  const ringMat = new THREE.MeshStandardMaterial({
    map: goldSet.map,
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.48,
    metalness: 0.8,
    roughness: 0.22,
  });

  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.2, 16, 36), ringMat);
  torus.position.y = 1.68;
  torus.castShadow = true;
  group.add(torus);

  // Ornamental halo gems around the portal ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), ringMat);
    gem.position.set(Math.cos(a) * 1.66, 1.68 + Math.sin(a) * 1.66, 0);
    group.add(gem);
  }

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(1.26, 32),
    new THREE.MeshBasicMaterial({
      map: getTexture('portalSwirl'),
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    })
  );
  inner.position.y = 1.68;
  group.add(inner);

  const portalGlow = new THREE.PointLight(0x38bdf8, 2.2, 10);
  portalGlow.position.set(0, 1.8, 0.5);
  group.add(portalGlow);

  group.userData = { torus, inner };
  return group;
}

export function createCastleTower() {
  const group = new THREE.Group();
  const castleSet = getTextureSet('castleStone');
  const stoneMat = new THREE.MeshStandardMaterial({
    map: castleSet.map,
    bumpMap: castleSet.bumpMap,
    bumpScale: 0.08,
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.85, 3.2, 24), stoneMat);
  wall.position.y = -1.6;
  wall.receiveShadow = true;
  group.add(wall);

  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const merlon = new THREE.Mesh(createRoundedBoxGeometry(0.85, 0.72, 0.58, 0.1, 0.04), stoneMat);
    merlon.position.set(Math.cos(angle) * 3.15, 0.36, Math.sin(angle) * 3.15);
    merlon.rotation.y = -angle;
    merlon.castShadow = true;
    group.add(merlon);
  }

  // Fairytale conical turret spire behind Angelina
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.0, 2.8, 20), stoneMat);
  spireBase.position.set(0, 1.4, -2.9);
  group.add(spireBase);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.0, 20), roofMat);
  roof.position.set(0, 4.2, -2.9);
  group.add(roof);

  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), goldMat);
  tip.position.set(0, 5.75, -2.9);
  group.add(tip);

  return group;
}

export function createRoyalBed() {
  const group = new THREE.Group();
  const woodSet = getTextureSet('wood');
  const fabricBump = getTexture('fabricBump');

  const bedGLB = getModel('bed_royal');
  if (bedGLB) {
    const model = normalizeGLB(bedGLB.scene, 1.55);
    model.scale.multiplyScalar(1.35);
    model.position.y = 0;
    group.add(model);
  }

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodSet.map,
    bumpMap: woodSet.bumpMap,
    bumpScale: 0.04,
    color: 0x92400e,
    roughness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.2 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, bumpMap: fabricBump, bumpScale: 0.015 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.5, bumpMap: fabricBump, bumpScale: 0.025 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });

  // Base redondeada de la cama (solo si no se cargó bed_royal.glb)
  if (!bedGLB) {
    const frame = new THREE.Mesh(createRoundedBoxGeometry(3.25, 0.44, 3.65, 0.22, 0.06), woodMat);
    frame.position.y = 0.22;
    frame.castShadow = true;
    frame.receiveShadow = true;
    group.add(frame);

    const mattress = new THREE.Mesh(createRoundedBoxGeometry(2.96, 0.36, 3.36, 0.2, 0.08), mattressMat);
    mattress.position.y = 0.56;
    mattress.receiveShadow = true;
    group.add(mattress);

    const headboard = new THREE.Mesh(createRoundedBoxGeometry(3.2, 1.82, 0.26, 0.18, 0.05), woodMat);
    headboard.position.set(0, 1.05, -1.72);
    headboard.castShadow = true;
    group.add(headboard);

    const crownBar = new THREE.Mesh(createRoundedBoxGeometry(3.38, 0.2, 0.32, 0.08, 0.04), goldMat);
    crownBar.position.set(0, 1.98, -1.72);
    group.add(crownBar);

    const pillowGeo = createRoundedBoxGeometry(1.1, 0.24, 0.65, 0.14, 0.08);
    const pillowL = new THREE.Mesh(pillowGeo, pillowMat);
    pillowL.position.set(-0.7, 0.84, -1.18);
    const pillowR = new THREE.Mesh(pillowGeo, pillowMat);
    pillowR.position.set(0.7, 0.84, -1.18);
    group.add(pillowL, pillowR);
  }
  // Corazón 3D real sobre el cabecero
  const heart = new THREE.Mesh(
    createHeartGeometry(0.75),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.9, roughness: 0.22 })
  );
  heart.position.set(0, 2.48, -1.72);
  group.add(heart);

  // Edredón carmesí acolchado animado
  const blanket = new THREE.Mesh(createRoundedBoxGeometry(3.02, 0.34, 2.2, 0.2, 0.09), velvetMat);
  blanket.position.set(0, 0.82, 0.42);
  blanket.castShadow = true;
  group.add(blanket);

  // Mesita de noche con Coca-Cola, Marlboro y champán
  const table = new THREE.Mesh(createRoundedBoxGeometry(0.95, 0.65, 0.95, 0.12, 0.04), woodMat);
  table.position.set(2.25, 0.325, -1.1);
  table.castShadow = true;
  group.add(table);

  const cola = new THREE.Mesh(
    createCanProfileGeometry(0.09, 0.28),
    new THREE.MeshStandardMaterial({ map: getTexture('colaCan'), metalness: 0.6, roughness: 0.2 })
  );
  cola.position.set(2.05, 0.79, -1.25);
  group.add(cola);

  const pack = new THREE.Mesh(
    createRoundedBoxGeometry(0.18, 0.24, 0.1, 0.02, 0.01),
    new THREE.MeshStandardMaterial({ map: getTexture('marlboroPack'), roughness: 0.45 })
  );
  pack.position.set(2.38, 0.77, -1.22);
  group.add(pack);

  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.12, 0.44, 14),
    new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.3, roughness: 0.22 })
  );
  bottle.position.set(2.22, 0.87, -0.9);
  group.add(bottle);

  const candleBase = new THREE.Mesh(createRoundedBoxGeometry(0.76, 0.45, 0.76, 0.1, 0.04), woodMat);
  candleBase.position.set(-2.1, 0.225, -1.2);
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.065, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
  );
  candle.position.set(-2.1, 0.56, -1.2);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.5 })
  );
  flame.scale.y = 1.4;
  flame.position.set(-2.1, 0.72, -1.2);
  group.add(candleBase, candle, flame);

  group.userData = { blanket, heart };
  return group;
}

export function createDecoration(type = 'tree') {
  const group = new THREE.Group();
  if (type === 'tree') {
    const woodSet = getTextureSet('wood');
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.32, 1.55, 12),
      new THREE.MeshStandardMaterial({ map: woodSet.map, color: 0x78350f, roughness: 0.9 })
    );
    trunk.position.y = 0.76;
    trunk.castShadow = true;
    group.add(trunk);

    // Lush organic multi-sphere canopy (no pointy low-poly Minecraft cone!)
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.76 });
    const puffs = [
      [0, 2.05, 0, 0.92, leafMat1],
      [-0.55, 1.78, 0.2, 0.6, leafMat2],
      [0.52, 1.82, -0.18, 0.62, leafMat2],
      [0.12, 2.58, 0.1, 0.66, leafMat2],
    ];
    for (const [x, y, z, r, mat] of puffs) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
      p.position.set(x, y, z);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);
    }
  } else if (type === 'torch') {
    const torchGLB = getModel('torch');
    if (torchGLB) {
      group.add(normalizeGLB(torchGLB.scene, 1.9));
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.8 })
      );
      glow.position.y = 1.85;
      group.add(glow);
      return group;
    }
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.52, 10), metalMat);
    post.position.y = 0.76;
    post.castShadow = true;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.24, 12), metalMat);
    bowl.position.y = 1.56;
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.5 })
    );
    flame.scale.y = 1.5;
    flame.position.y = 1.82;
    group.add(post, bowl, flame);
  } else if (type === 'ballot') {
    const box = new THREE.Mesh(
      createRoundedBoxGeometry(1.1, 1.1, 1.1, 0.12, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.08, transparent: true, opacity: 0.88 })
    );
    box.position.y = 0.55;
    box.castShadow = true;
    const slot = new THREE.Mesh(
      createRoundedBoxGeometry(0.56, 0.08, 0.14, 0.03, 0.01),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    slot.position.y = 1.11;
    const paper = new THREE.Mesh(
      createRoundedBoxGeometry(0.42, 0.36, 0.04, 0.02, 0.008),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.48 })
    );
    paper.position.set(0, 1.24, 0);
    paper.rotation.x = 0.15;
    group.add(box, slot, paper);
  } else if (type === 'pillar') {
    const pillarGLB = getModel('pillar');
    if (pillarGLB) {
      group.add(normalizeGLB(pillarGLB.scene, 3.4));
      return group;
    }
    const marbleSet = getTextureSet('marble');
    const colMat = new THREE.MeshStandardMaterial({ map: marbleSet.map, bumpMap: marbleSet.bumpMap, bumpScale: 0.03, roughness: 0.38 });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 3.2, 20), colMat);
    col.position.y = 1.6;
    col.castShadow = true;
    const cap = new THREE.Mesh(createRoundedBoxGeometry(1.06, 0.3, 1.06, 0.12, 0.04), colMat);
    cap.position.y = 3.2;
    const base = new THREE.Mesh(createRoundedBoxGeometry(1.08, 0.26, 1.08, 0.12, 0.04), colMat);
    base.position.y = 0.13;
    group.add(base, col, cap);
  } else if (type === 'cola_giant') {
    const can = new THREE.Mesh(
      createCanProfileGeometry(0.62, 1.75),
      new THREE.MeshStandardMaterial({ map: getTexture('colaCan'), metalness: 0.62, roughness: 0.22 })
    );
    can.position.y = 0.88;
    can.castShadow = true;
    group.add(can);
  } else if (type === 'pack') {
    const pack = new THREE.Mesh(
      createRoundedBoxGeometry(0.82, 1.18, 0.42, 0.06, 0.025),
      new THREE.MeshStandardMaterial({ map: getTexture('marlboroPack'), roughness: 0.42 })
    );
    pack.position.y = 0.59;
    pack.castShadow = true;
    group.add(pack);
  } else if (type === 'goalpost') {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.3 });
    const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 12), postMat);
    leftP.position.set(-2.2, 1.3, 0);
    const rightP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 12), postMat);
    rightP.position.set(2.2, 1.3, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.56, 12), postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.6, 0);
    const net = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.6, 8, 5),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.4 })
    );
    net.position.set(0, 1.3, -0.35);
    group.add(leftP, rightP, bar, net);
  } else if (type === 'floodlight') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 4.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.3 })
    );
    pole.position.y = 2.1;
    const lamp = new THREE.Mesh(
      createRoundedBoxGeometry(1.18, 0.58, 0.32, 0.08, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.15 })
    );
    lamp.position.y = 4.25;
    group.add(pole, lamp);
  } else if (type === 'table') {
    const glb = getModel('table_terrace');
    if (glb) group.add(normalizeGLB(glb.scene, 1.25));
  } else if (type === 'barrel') {
    const glb = getModel('barrel');
    if (glb) group.add(normalizeGLB(glb.scene, 1.15));
  } else if (type === 'arch') {
    const glb = getModel('wall_arch');
    if (glb) group.add(normalizeGLB(glb.scene, 3.6));
  } else if (type === 'banner_red') {
    const glb = getModel('banner_red');
    if (glb) group.add(normalizeGLB(glb.scene, 2.8));
  } else if (type === 'banner_blue') {
    const glb = getModel('banner_blue');
    if (glb) group.add(normalizeGLB(glb.scene, 2.8));
  } else if (type === 'estanco_sign') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const leftPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 10), poleMat);
    leftPole.position.set(-2.1, 1.6, 0);
    const rightPole = leftPole.clone();
    rightPole.position.x = 2.1;
    const frame = new THREE.Mesh(
      createRoundedBoxGeometry(4.6, 1.65, 0.24, 0.14, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.22 })
    );
    frame.position.y = 2.85;
    frame.castShadow = true;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(4.35, 1.42),
      new THREE.MeshStandardMaterial({
        map: getTexture('estancoSign'),
        emissive: 0xffffff,
        emissiveMap: getTexture('estancoSign'),
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    face.position.set(0, 2.85, 0.13);
    const faceBack = face.clone();
    faceBack.rotation.y = Math.PI;
    faceBack.position.z = -0.13;
    const warmLight = new THREE.PointLight(0xfbbf24, 2.0, 12);
    warmLight.position.set(0, 2.8, 1.2);
    group.add(leftPole, rightPole, frame, face, faceBack, warmLight);
  } else if (type === 'dice') {
    const die = new THREE.Mesh(
      createRoundedBoxGeometry(1.15, 1.15, 1.15, 0.22, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.22, metalness: 0.05 })
    );
    die.position.y = 0.58;
    die.castShadow = true;
    const pipMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
    const pipGeo = new THREE.SphereGeometry(0.09, 10, 8);
    // Top face (5 pips) & Front face (3 pips)
    for (const [px, pz] of [[-0.28, -0.28], [0.28, -0.28], [0, 0], [-0.28, 0.28], [0.28, 0.28]]) {
      const p = new THREE.Mesh(pipGeo, pipMat);
      p.position.set(px, 1.15, pz);
      p.scale.y = 0.35;
      group.add(p);
    }
    for (const [px, py] of [[-0.26, 0.84], [0, 0.58], [0.26, 0.32]]) {
      const p = new THREE.Mesh(pipGeo, pipMat);
      p.position.set(px, py, 0.57);
      p.scale.z = 0.35;
      group.add(p);
    }
    group.add(die);
  } else if (type === 'console') {
    const stand = new THREE.Mesh(
      createRoundedBoxGeometry(1.8, 0.85, 1.1, 0.12, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 })
    );
    stand.position.y = 0.42;
    stand.castShadow = true;
    const tv = new THREE.Mesh(
      createRoundedBoxGeometry(1.65, 1.0, 0.1, 0.08, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 })
    );
    tv.position.set(0, 1.4, -0.25);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 0.84),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    screen.position.set(0, 1.4, -0.19);
    const psTower = new THREE.Mesh(
      createRoundedBoxGeometry(0.24, 0.68, 0.42, 0.06, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 })
    );
    psTower.position.set(-0.55, 1.18, 0.15);
    const switchRed = new THREE.Mesh(
      createRoundedBoxGeometry(0.42, 0.24, 0.08, 0.03, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.35 })
    );
    switchRed.position.set(0.45, 0.97, 0.22);
    group.add(stand, tv, screen, psTower, switchRed);
  } else if (type === 'meeple') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32, metalness: 0.1 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 14), mat);
    body.position.y = 0.55;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mat);
    head.position.y = 1.25;
    head.castShadow = true;
    group.add(body, head);
  } else if (type === 'crate') {
    const woodSet = getTextureSet('wood');
    const crateMat = new THREE.MeshStandardMaterial({
      map: woodSet.map,
      bumpMap: woodSet.bumpMap,
      bumpScale: 0.04,
      color: 0xd97706,
      roughness: 0.72,
    });
    const box = new THREE.Mesh(createRoundedBoxGeometry(1.5, 1.35, 1.5, 0.12, 0.04), crateMat);
    box.position.y = 0.675;
    box.castShadow = true;
    box.receiveShadow = true;
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 });
    const strap1 = new THREE.Mesh(createRoundedBoxGeometry(1.56, 0.14, 1.56, 0.04, 0.01), strapMat);
    strap1.position.y = 0.25;
    const strap2 = strap1.clone();
    strap2.position.y = 1.12;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.4, metalness: 0.6 })
    );
    star.position.set(0, 0.68, 0.76);
    star.scale.set(1, 1, 0.35);
    group.add(box, strap1, strap2, star);
  } else if (type === 'van') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x004d98, roughness: 0.35, metalness: 0.25 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xa50044, roughness: 0.4 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.5 });

    const body = new THREE.Mesh(createRoundedBoxGeometry(4.4, 1.55, 2.2, 0.24, 0.08), bodyMat);
    body.position.y = 1.15;
    body.castShadow = true;
    body.receiveShadow = true;
    const stripe = new THREE.Mesh(createRoundedBoxGeometry(4.46, 0.34, 2.24, 0.08, 0.02), stripeMat);
    stripe.position.y = 1.05;
    const windshield = new THREE.Mesh(createRoundedBoxGeometry(0.18, 0.62, 1.8, 0.06, 0.02), glassMat);
    windshield.position.set(-2.14, 1.48, 0);
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 16);
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[-1.35, 1.08], [1.35, 1.08], [-1.35, -1.08], [1.35, -1.08]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.42, wz);
      w.castShadow = true;
      group.add(w);
    }
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.5 })
    );
    beacon.position.set(-1.1, 2.04, 0);
    group.add(body, stripe, windshield, beacon);
  } else if (type === 'barricade') {
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
    for (let row = 0; row < 2; row++) {
      for (let i = -1; i <= 1; i++) {
        const bag = new THREE.Mesh(createRoundedBoxGeometry(0.9, 0.46, 1.0, 0.18, 0.08), bagMat);
        bag.position.set(row * 0.06, 0.23 + row * 0.42, i * 0.96);
        bag.castShadow = true;
        bag.receiveShadow = true;
        group.add(bag);
      }
    }
    const bar = new THREE.Mesh(createRoundedBoxGeometry(0.24, 0.18, 3.05, 0.05, 0.02), hazardMat);
    bar.position.y = 1.06;
    group.add(bar);
  }
  return group;
}

export function createAmbientDust(levelId = 1) {
  const count = 90;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 44;
    positions[i * 3 + 1] = 1 + Math.random() * 14;
    positions[i * 3 + 2] = -Math.random() * 88 + 10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const colorHex = levelId === 5 ? 0xfb923c : levelId === 4 || levelId === 6 ? 0xfde68a : levelId >= 7 ? 0x93c5fd : 0xffffff;
  const mat = new THREE.PointsMaterial({
    color: colorHex,
    size: levelId === 5 ? 0.34 : 0.24,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}
