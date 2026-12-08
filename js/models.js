import * as THREE from 'three';

const jerseyTextureCache = new Map();

export function createBarcaJerseyTexture(numberText = '') {
  const key = String(numberText);
  if (jerseyTextureCache.has(key)) return jerseyTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Franjas verticales azulgrana
  const stripes = 8;
  const stripeW = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#004d98' : '#a50044';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Cuello dorado
  ctx.fillStyle = '#edbb00';
  ctx.fillRect(0, 0, canvas.width, 14);
  ctx.fillRect(0, canvas.height - 8, canvas.width, 8);

  // Escudo estilizado en el pecho (cara frontal)
  ctx.fillStyle = '#edbb00';
  ctx.beginPath();
  ctx.roundRect(46, 28, 30, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#004d98';
  ctx.fillRect(50, 32, 11, 14);
  ctx.fillStyle = '#a50044';
  ctx.fillRect(61, 32, 11, 14);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(50, 48, 22, 10);

  // Dorsal en la espalda
  if (numberText) {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numberText, 192, 68);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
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
  ctx.roundRect(12, 8, 232, 48, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.55, 1);
  return sprite;
}

export function createHero() {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.8 });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const body = new THREE.Group();
  group.add(body);

  // Piernas
  const legGeo = new THREE.BoxGeometry(0.24, 0.52, 0.24);
  const leftLeg = new THREE.Mesh(legGeo, darkMat);
  leftLeg.position.set(-0.18, 0.26, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, darkMat);
  rightLeg.position.set(0.18, 0.26, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  // Torso blanco y dorado de Borja (contrasta con el azulgrana rival)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.42), whiteMat);
  torso.position.y = 0.86;
  torso.castShadow = true;
  body.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.45), goldMat);
  belt.position.y = 0.6;
  body.add(belt);

  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
  emblem.position.set(0, 0.92, 0.24);
  body.add(emblem);

  // Capa roja
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.78, 0.06), capeMat);
  cape.position.set(0, 0.82, -0.25);
  cape.rotation.x = 0.18;
  cape.castShadow = true;
  body.add(cape);

  // Brazos
  const armGeo = new THREE.BoxGeometry(0.2, 0.56, 0.2);
  const leftArm = new THREE.Mesh(armGeo, whiteMat);
  leftArm.position.set(-0.46, 0.88, 0);
  leftArm.castShadow = true;
  body.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, whiteMat);
  rightArm.position.set(0.46, 0.88, 0);
  rightArm.castShadow = true;
  body.add(rightArm);

  // Lata de Coca-Cola en la mano izquierda de Borja
  const colaCan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 })
  );
  colaCan.position.set(0, -0.28, 0.1);
  leftArm.add(colaCan);
  const colaStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.083, 0.083, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0xffffff })
  );
  colaStripe.position.y = 0.02;
  colaCan.add(colaStripe);

  // Cabeza
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.5), skinMat);
  head.position.y = 1.5;
  head.castShadow = true;
  body.add(head);

  // Cigarrillo Marlboro en la comisura de la boca con brasa encendida
  const cig = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  cig.rotation.x = Math.PI / 2;
  cig.rotation.z = -0.18;
  cig.position.set(0.14, 1.38, 0.34);
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0 })
  );
  ember.position.set(0, 0.12, 0);
  cig.add(ember);
  body.add(cig);

  // Pelo y coronilla dorada
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.54), hairMat);
  hair.position.set(0, 1.72, -0.02);
  body.add(hair);

  const headband = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.54), goldMat);
  headband.position.y = 1.62;
  body.add(headband);

  // Ojos
  const eyeGeo = new THREE.BoxGeometry(0.08, 0.1, 0.04);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.12, 1.5, 0.25);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.12, 1.5, 0.25);
  body.add(eyeL, eyeR);

  group.userData = { body, leftLeg, rightLeg, leftArm, rightArm, cape, torsoMat: whiteMat, capeMat };
  return group;
}

export function setHeroTheme(heroMesh, theme = 'neutral') {
  if (!heroMesh?.userData?.torsoMat || !heroMesh?.userData?.capeMat) return;
  const { torsoMat, capeMat } = heroMesh.userData;
  if (theme === 'green') {
    torsoMat.color.setHex(0x16a34a);
    capeMat.color.setHex(0x15803d);
  } else if (theme === 'red') {
    torsoMat.color.setHex(0xdc2626);
    capeMat.color.setHex(0x991b1b);
  } else {
    torsoMat.color.setHex(0xe2e8f0);
    capeMat.color.setHex(0x64748b);
  }
}

export function createPrincess() {
  const group = new THREE.Group();
  const dressMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.25 });

  // Falda real
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.0, 12), dressMat);
  skirt.position.y = 0.5;
  skirt.castShadow = true;
  group.add(skirt);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.45, 10), trimMat);
  waist.position.y = 1.08;
  group.add(waist);

  // Brazos saludando
  const armGeo = new THREE.BoxGeometry(0.16, 0.46, 0.16);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.38, 1.24, 0);
  leftArm.rotation.z = 0.6;
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.38, 1.24, 0);
  rightArm.rotation.z = -0.6;
  group.add(leftArm, rightArm);

  // Cabeza y pelo
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 12), hairMat);
  hair.position.set(0, 1.6, -0.05);
  group.add(hair);

  // Corona
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.22, 6), goldMat);
  crown.position.y = 1.92;
  group.add(crown);

  // Corazón flotante
  const heart = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.5 })
  );
  heart.position.y = 2.35;
  group.add(heart);

  // Etiqueta con su nombre
  const tag = createNameTag('👑 Angelina', 'rgba(190, 24, 93, 0.9)', '#fef08a');
  tag.position.y = 2.85;
  group.add(tag);

  group.userData = { leftArm, rightArm, heart };
  return group;
}

export function createEnemy(type = 'fan') {
  const group = new THREE.Group();
  const isMonster = type === 'monster' || type === 'flick';
  const isBoss = type === 'lluis' || type === 'andres' || type === 'flick';

  const scale = type === 'flick' ? 1.55 : isBoss ? 1.32 : 1.0;
  const numberMap = { fan: '12', monster: '66', lluis: '10', andres: '9', flick: '1' };
  const jerseyTex = createBarcaJerseyTexture(numberMap[type] || '10');
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.55 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x003366, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({
    color: type === 'flick' ? 0x6d28d9 : isMonster ? 0x22c55e : 0xfdba74,
    roughness: 0.6,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xfef08a : 0x0f172a,
    emissive: isBoss ? 0xef4444 : 0x000000,
    emissiveIntensity: isBoss ? 0.8 : 0,
  });

  // Piernas
  const legGeo = new THREE.BoxGeometry(0.22, 0.42, 0.22);
  const leftLeg = new THREE.Mesh(legGeo, shortsMat);
  leftLeg.position.set(-0.16, 0.21, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, shortsMat);
  rightLeg.position.set(0.16, 0.21, 0);
  rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  // Torso con camiseta del Barça
  const torsoW = isMonster ? 0.78 : 0.64;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 0.66, 0.42), jerseyMat);
  torso.position.y = 0.74;
  torso.castShadow = true;
  group.add(torso);

  // Brazos
  const armGeo = new THREE.BoxGeometry(0.18, 0.48, 0.18);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-(torsoW / 2 + 0.12), 0.76, 0);
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(torsoW / 2 + 0.12, 0.76, 0);
  group.add(leftArm, rightArm);

  // Cabeza
  const head = new THREE.Mesh(
    isMonster ? new THREE.BoxGeometry(0.6, 0.52, 0.52) : new THREE.BoxGeometry(0.5, 0.48, 0.48),
    skinMat
  );
  head.position.y = 1.34;
  head.castShadow = true;
  group.add(head);

  // Ojos enfadados
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.04), eyeMat);
  eyeL.position.set(-0.12, 1.36, 0.26);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.04), eyeMat);
  eyeR.position.set(0.12, 1.36, 0.26);
  group.add(eyeL, eyeR);

  // Detalles según tipo
  if (isMonster) {
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    const hornGeo = new THREE.ConeGeometry(0.09, 0.34, 8);
    const hornL = new THREE.Mesh(hornGeo, hornMat);
    hornL.position.set(-0.22, 1.72, 0);
    hornL.rotation.z = 0.28;
    const hornR = new THREE.Mesh(hornGeo, hornMat);
    hornR.position.set(0.22, 1.72, 0);
    hornR.rotation.z = -0.28;
    group.add(hornL, hornR);
  } else {
    // Gorra / pelo para la gente rival (Lluis lleva gorra verde del partido)
    const capColor = type === 'lluis' ? 0x16a34a : type === 'andres' ? 0x004d98 : 0x1e293b;
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.16, 0.52),
      new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.6 })
    );
    cap.position.y = 1.62;
    group.add(cap);
  }

  if (type === 'lluis') {
    // Banda verde de líder y palo de golf en la mano derecha
    const sash = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.14, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 })
    );
    sash.position.y = 0.85;
    group.add(sash);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.15, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 })
    );
    shaft.position.set(torsoW / 2 + 0.18, 0.52, 0.25);
    shaft.rotation.x = 0.45;
    const clubHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.1, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 })
    );
    clubHead.position.set(torsoW / 2 + 0.18, 0.05, 0.52);
    group.add(shaft, clubHead);
  }

  if (type === 'flick') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.95, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
    );
    cape.position.set(0, 0.72, -0.28);
    cape.rotation.x = 0.2;
    group.add(cape);
  }

  // Etiqueta flotante para jefes con nombre
  if (type === 'lluis') {
    const tag = createNameTag('⛳ Lluis (BOX)', 'rgba(21, 128, 61, 0.94)', '#fde047');
    tag.position.y = 2.25;
    group.add(tag);
  } else if (type === 'andres') {
    const tag = createNameTag('😈 Andrés', 'rgba(0, 77, 152, 0.92)', '#fde047');
    tag.position.y = 2.25;
    group.add(tag);
  } else if (type === 'flick') {
    const tag = createNameTag('💀 Hansi Flick', 'rgba(127, 29, 29, 0.95)', '#fef08a');
    tag.position.y = 2.4;
    group.add(tag);
  }

  group.scale.setScalar(scale);
  group.userData = { leftLeg, rightLeg, leftArm, rightArm, baseScale: scale };
  return group;
}

export function createEnvelope() {
  const group = new THREE.Group();

  const paperMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.4 });
  const billMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    emissive: 0x15803d,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const sealMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.3 });

  // Sobre
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.48, 0.12), paperMat);
  body.castShadow = true;
  group.add(body);

  // Billete verde asomando por arriba
  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.06), billMat);
  bill.position.set(0, 0.24, 0);
  bill.rotation.z = 0.08;
  group.add(bill);

  // Sello dorado
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.15, 12), sealMat);
  seal.rotation.x = Math.PI / 2;
  group.add(seal);

  return group;
}

export function createColaCan() {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.25,
    metalness: 0.45,
    roughness: 0.25,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });

  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.64, 14), redMat);
  can.castShadow = true;
  group.add(can);

  const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 14), silverMat);
  topRim.position.y = 0.34;
  group.add(topRim);

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.14, 14), whiteMat);
  stripe.rotation.z = 0.18;
  group.add(stripe);

  return group;
}

export function createPepsiCan() {
  const group = new THREE.Group();
  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.28,
    metalness: 0.45,
    roughness: 0.25,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });

  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.64, 14), blueMat);
  can.castShadow = true;
  group.add(can);

  const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 14), silverMat);
  topRim.position.y = 0.34;
  group.add(topRim);

  const whiteBand = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.246, 0.12, 14), whiteMat);
  whiteBand.rotation.z = -0.15;
  group.add(whiteBand);

  const redBand = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.06, 14), redMat);
  redBand.position.y = 0.08;
  redBand.rotation.z = -0.15;
  group.add(redBand);

  return group;
}

export function createBouncePad(isGold = false) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const topMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0xfacc15 : 0xef4444,
    emissive: isGold ? 0xca8a04 : 0x991b1b,
    emissiveIntensity: isGold ? 0.5 : 0.25,
    roughness: 0.35,
  });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 12), baseMat);
  stem.position.y = 0.18;
  group.add(stem);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 0.28, 16), topMat);
  cap.position.y = 0.44;
  cap.castShadow = true;
  group.add(cap);

  return group;
}

export function createCheckpoint() {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.3 })
  );
  pole.position.y = 1.25;
  pole.castShadow = true;
  group.add(pole);

  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.2,
    side: THREE.DoubleSide,
  });
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.06), flagMat);
  flag.position.set(0.48, 2.15, 0);
  group.add(flag);

  group.userData = { flag, flagMat };
  return group;
}

export function createPortal() {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.5,
    roughness: 0.2,
  });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.22, 12, 28), ringMat);
  torus.position.y = 1.65;
  torus.castShadow = true;
  group.add(torus);

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
  );
  inner.position.y = 1.65;
  group.add(inner);

  group.userData = { torus, inner };
  return group;
}

export function createCastleTower() {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 });

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 3.2, 12), stoneMat);
  wall.position.y = -1.6;
  wall.receiveShadow = true;
  group.add(wall);

  // Almenas alrededor
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.6), stoneMat);
    merlon.position.set(Math.cos(angle) * 3.1, 0.35, Math.sin(angle) * 3.1);
    merlon.rotation.y = -angle;
    group.add(merlon);
  }

  // Arco decorativo trasero
  const arch = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 8), roofMat);
  arch.position.set(0, 4.2, -2.8);
  group.add(arch);

  return group;
}

export function createRoyalBed() {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.25 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.55 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

  // Base de la cama y colchón
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 3.6), woodMat);
  frame.position.y = 0.21;
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.36, 3.36), mattressMat);
  mattress.position.y = 0.56;
  mattress.receiveShadow = true;
  group.add(mattress);

  // Cabecero real con remates dorados
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 0.24), woodMat);
  headboard.position.set(0, 1.05, -1.72);
  headboard.castShadow = true;
  group.add(headboard);

  const crownBar = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.18, 0.3), goldMat);
  crownBar.position.set(0, 1.98, -1.72);
  group.add(crownBar);

  // Corazón dorado sobre el cabecero
  const heart = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.65 })
  );
  heart.position.set(0, 2.38, -1.72);
  group.add(heart);

  // Almohadas
  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.65), pillowMat);
  pillowL.position.set(-0.7, 0.84, -1.18);
  const pillowR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.65), pillowMat);
  pillowR.position.set(0.7, 0.84, -1.18);
  group.add(pillowL, pillowR);

  // Manta carmesí animada
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.32, 2.2), velvetMat);
  blanket.position.set(0, 0.82, 0.42);
  blanket.castShadow = true;
  group.add(blanket);

  // Mesita de noche con Coca-Cola, Marlboro, champán y velas
  const table = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.95), woodMat);
  table.position.set(2.25, 0.325, -1.1);
  table.castShadow = true;
  group.add(table);

  const cola = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.26, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 })
  );
  cola.position.set(2.05, 0.78, -1.25);
  group.add(cola);

  const pack = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.24, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  pack.position.set(2.38, 0.77, -1.22);
  group.add(pack);

  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.2, roughness: 0.3 })
  );
  bottle.position.set(2.22, 0.86, -0.9);
  group.add(bottle);

  const candleMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7 });
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0 });
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8), candleMat);
  candle.position.set(-2.1, 0.55, -1.2);
  const candleBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.75), woodMat);
  candleBase.position.set(-2.1, 0.225, -1.2);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), flameMat);
  flame.position.set(-2.1, 0.7, -1.2);
  group.add(candleBase, candle, flame);

  group.userData = { blanket, heart };
  return group;
}

export function createDecoration(type = 'tree') {
  const group = new THREE.Group();
  if (type === 'tree') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 1.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    trunk.position.y = 0.7;
    trunk.castShadow = true;
    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 2.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 })
    );
    leaves.position.y = 2.2;
    leaves.castShadow = true;
    group.add(trunk, leaves);
  } else if (type === 'torch') {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, 1.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
    );
    post.position.y = 0.75;
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.9 })
    );
    flame.position.y = 1.68;
    group.add(post, flame);
  } else if (type === 'ballot') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    box.position.y = 0.55;
    box.castShadow = true;
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.08, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    slot.position.y = 1.12;
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.36, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 })
    );
    paper.position.set(0, 1.24, 0);
    paper.rotation.x = 0.15;
    group.add(box, slot, paper);
  } else if (type === 'pillar') {
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.42, 3.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
    );
    col.position.y = 1.6;
    col.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.3, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
    );
    cap.position.y = 3.2;
    group.add(col, cap);
  } else if (type === 'cola_giant') {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 1.7, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 })
    );
    can.position.y = 0.85;
    can.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.35, 14),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    stripe.position.y = 0.9;
    stripe.rotation.z = 0.2;
    group.add(can, stripe);
  } else if (type === 'pack') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1.15, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    base.position.y = 0.58;
    base.castShadow = true;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.42, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
    );
    top.position.y = 0.98;
    group.add(base, top);
  } else if (type === 'goalpost') {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), postMat);
    leftP.position.set(-2.2, 1.3, 0);
    const rightP = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), postMat);
    rightP.position.set(2.2, 1.3, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.56, 8), postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.6, 0);
    group.add(leftP, rightP, bar);
  } else if (type === 'floodlight') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 })
    );
    pole.position.y = 2.1;
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.55, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.85 })
    );
    lamp.position.y = 4.2;
    group.add(pole, lamp);
  }
  return group;
}
