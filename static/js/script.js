import * as THREE from 'three';

/* ============================================================================
   AJITH ACADEMY — 3D Animated Cartoon School Experience
   7 Cinematic 3D Scenes + Smooth Camera Choreography + Scroll Storytelling
   ========================================================================== */

const SCENE_SPACING = 76;

const PALETTE = {
  pink: 0xff5d9e,
  softPink: 0xff9ec7,
  orange: 0xff8c42,
  warmYellow: 0xffd166,
  turquoise: 0x1ecbe1,
  softTurquoise: 0x8be9f5,
  purple: 0x845ec2,
  softPurple: 0xb39cd0,
  mint: 0x38d399,
  cream: 0xfff6eb,
  wood: 0xd99b66,
  darkWood: 0x9b643b,
  navy: 0x25224a,
  white: 0xffffff,
  skyBlue: 0x74d4ff
};

const SKIN_TONES = [0xffd2b3, 0xf5ba93, 0xd9926b, 0xb56d49, 0x8d5236, 0xffe0cc];
const HAIR_COLORS = [0x221b2e, 0x4b2e20, 0x8b4513, 0xd48b29, 0x1a1a2e, 0xa8324a];
const OUTFIT_COLORS = [
  PALETTE.pink,
  PALETTE.orange,
  PALETTE.turquoise,
  PALETTE.purple,
  PALETTE.warmYellow,
  PALETTE.mint,
  0x4d96ff
];

// DOM References
const canvas = document.getElementById('academy-canvas');
const loaderScreen = document.getElementById('loader-screen');
const loaderProgress = document.getElementById('loader-progress');
const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
const navMenu = document.getElementById('nav-links');
const menuToggle = document.getElementById('menu-toggle');
const railDots = Array.from(document.querySelectorAll('.rail-dot'));
const sections = Array.from(document.querySelectorAll('.story-section'));
const soundToggle = document.getElementById('sound-toggle');
const soundIcon = document.getElementById('sound-icon');
const orbitToggle = document.getElementById('orbit-toggle');
const admissionsForm = document.getElementById('admissions-form');
const formSuccess = document.getElementById('form-success');
const welcomeNameEl = document.getElementById('welcome-student-name');
const welcomeGradeEl = document.getElementById('welcome-grade');
const celebrateAgainBtn = document.getElementById('celebrate-again-btn');
const replayTourBtn = document.getElementById('replay-tour-btn');

// Renderer, Scene & Camera
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88dbff);
scene.fog = new THREE.FogExp2(0x9ee3ff, 0.0052);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 420);

// Lighting Rig (Shadow frustum tracks active scene target for crisp cartoon shadows)
const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0x7ec896, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.9);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 95;
const d = 28;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

const fillLight = new THREE.DirectionalLight(0xbbe8ff, 0.65);
fillLight.position.set(-20, 15, -18);
scene.add(fillLight);

// Audio Synthesizer (Zero external assets needed)
let soundEnabled = false;
let audioCtx = null;

function playChime(freq = 523.25, duration = 0.16, type = 'sine') {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, audioCtx.currentTime + duration);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio restriction errors gracefully
  }
}

soundToggle.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
  soundToggle.classList.toggle('active', soundEnabled);
  if (soundEnabled) playChime(587.33, 0.18, 'triangle');
});

let gentleMotionEnabled = true;
orbitToggle.addEventListener('click', () => {
  gentleMotionEnabled = !gentleMotionEnabled;
  orbitToggle.classList.toggle('active', gentleMotionEnabled);
});

menuToggle.addEventListener('click', () => {
  navMenu.classList.toggle('open');
});

// Shared Geometries & Material Helpers
const matCache = new Map();
function toonMat(color, roughness = 0.45, metalness = 0.05) {
  const key = `${color}_${roughness}_${metalness}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness
      })
    );
  }
  return matCache.get(key);
}

function makeCanvasTex(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function enableShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}

// Procedural Sky Dome & Clouds
function buildSkyAndClouds(animables) {
  const skyGeo = new THREE.SphereGeometry(290, 32, 20);
  const skyTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#4bb8ff');
    grad.addColorStop(0.5, '#92e1ff');
    grad.addColorStop(0.85, '#ffe7f5');
    grad.addColorStop(1, '#fff3d6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  sky.position.set(SCENE_SPACING * 3, 20, 0);
  scene.add(sky);

  // Rolling Pastel Campus Ground Strip
  const groundGeo = new THREE.PlaneGeometry(760, 260, 40, 12);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    if (Math.abs(z) > 22) {
      const hill = Math.sin(x * 0.045) * Math.cos(z * 0.05) * 3.2 + (Math.abs(z) - 22) * 0.06;
      posAttr.setY(i, Math.max(0, hill));
    }
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, toonMat(0x88e07c, 0.85, 0));
  ground.position.set(SCENE_SPACING * 3, -0.05, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  // Connecting Campus Ribbon Path
  const pathGeo = new THREE.BoxGeometry(520, 0.14, 7.5);
  const pathMesh = new THREE.Mesh(pathGeo, toonMat(0xffe7c7, 0.8, 0));
  pathMesh.position.set(SCENE_SPACING * 3, 0.02, 13.5);
  pathMesh.receiveShadow = true;
  scene.add(pathMesh);

  // Fluffy Cartoon Clouds
  const cloudGroup = new THREE.Group();
  const cloudMat = toonMat(0xffffff, 0.9, 0);
  for (let i = 0; i < 28; i++) {
    const c = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 1.6 + ((i + p) % 3) * 0.55;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), cloudMat);
      puff.position.set((p - 1) * 1.9, (p % 2) * 0.65, ((p * 7) % 3 - 1) * 0.6);
      c.add(puff);
    }
    c.position.set(
      -40 + i * 21,
      24 + (i % 5) * 3.2,
      -32 + ((i * 19) % 45)
    );
    const scale = 0.8 + (i % 4) * 0.25;
    c.scale.setScalar(scale);
    cloudGroup.add(c);
    animables.clouds.push({
      mesh: c,
      baseX: c.position.x,
      baseY: c.position.y,
      speed: 0.25 + (i % 4) * 0.1,
      phase: i * 0.8
    });
  }
  scene.add(cloudGroup);
}

// Decorative Cartoon Tree & Bush Builders
function createCartoonTree(x, z, scale = 1, leafColor = 0x43d477) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 2.2, 10),
    toonMat(PALETTE.darkWood, 0.7)
  );
  trunk.position.y = 1.1;
  g.add(trunk);

  const canopyMat = toonMat(leafColor, 0.55);
  const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 14), canopyMat);
  p1.position.y = 2.9;
  const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), canopyMat);
  p2.position.set(0.85, 2.5, 0.35);
  const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), canopyMat);
  p3.position.set(-0.85, 2.55, -0.25);
  g.add(p1, p2, p3);

  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// ============================================================================
// Detailed Cartoon Character Factory
// ============================================================================
function createCartoonCharacter(opts = {}) {
  const {
    skin = SKIN_TONES[0],
    hairColor = HAIR_COLORS[0],
    shirtColor = PALETTE.pink,
    pantsColor = PALETTE.navy,
    hairStyle = 0, // 0..4
    sitting = false,
    role = 'student', // 'student' | 'lecturer' | 'scientist' | 'athlete' | 'greeter'
    glasses = false,
    accessory = null, // 'pointer' | 'book' | 'flask' | 'cap'
    scale = 1
  } = opts;

  const root = new THREE.Group();
  const charPivot = new THREE.Group();
  root.add(charPivot);

  // Torso
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = sitting ? 0.62 : 0.92;
  charPivot.add(torsoPivot);

  const shirtTone = role === 'scientist' ? 0xf7fbff : shirtColor;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.3, 0.68, 16),
    toonMat(shirtTone, 0.5)
  );
  torso.position.y = 0.32;
  torsoPivot.add(torso);

  // Collar / Tie / Labcoat lapel details
  if (role === 'lecturer') {
    const tie = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.32, 6),
      toonMat(PALETTE.orange, 0.4)
    );
    tie.rotation.x = Math.PI;
    tie.position.set(0, 0.42, 0.27);
    torsoPivot.add(tie);
  } else if (role === 'scientist') {
    const shirtUnder = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.48, 0.06),
      toonMat(shirtColor, 0.5)
    );
    shirtUnder.position.set(0, 0.36, 0.25);
    torsoPivot.add(shirtUnder);
  } else {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.04, 8, 16),
      toonMat(PALETTE.white, 0.5)
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.64;
    torsoPivot.add(collar);
  }

  // Head
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.72;
  torsoPivot.add(headPivot);

  const skinMat = toonMat(skin, 0.48);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), skinMat);
  head.position.y = 0.28;
  headPivot.add(head);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.08, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.35, 0.27, 0);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.35, 0.27, 0);
  headPivot.add(leftEar, rightEar);

  // Expressive Eyes + Catchlights
  const eyeWhiteMat = toonMat(0xffffff, 0.2);
  const pupilMat = toonMat(0x1b1630, 0.15);
  const cheekMat = toonMat(0xff80a8, 0.6);

  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.125, 0.3, 0.31);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), eyeWhiteMat);
    sclera.scale.set(1, 1.18, 0.65);
    eyeGroup.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), pupilMat);
    pupil.position.set(0, 0, 0.032);
    eyeGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeWhiteMat);
    glint.position.set(0.016, 0.02, 0.062);
    eyeGroup.add(glint);

    // Eyebrow
    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.025, 0.025),
      toonMat(hairColor, 0.6)
    );
    brow.position.set(0, 0.1, 0.02);
    brow.rotation.z = side * -0.08;
    eyeGroup.add(brow);

    headPivot.add(eyeGroup);

    // Rosy Cheek
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), cheekMat);
    cheek.scale.set(1.2, 0.75, 0.45);
    cheek.position.set(side * 0.21, 0.21, 0.27);
    headPivot.add(cheek);
  });

  // Cute Nose & Smile
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), skinMat);
  nose.position.set(0, 0.25, 0.36);
  headPivot.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.018, 8, 16, Math.PI),
    toonMat(0xd9486d, 0.4)
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.19, 0.335);
  headPivot.add(smile);

  // Glasses
  if (glasses || role === 'lecturer') {
    const frameMat = toonMat(role === 'scientist' ? PALETTE.turquoise : 0x2c2544, 0.3);
    [-0.125, 0.125].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 20), frameMat);
      rim.position.set(gx, 0.3, 0.355);
      headPivot.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.018), frameMat);
    bridge.position.set(0, 0.31, 0.36);
    headPivot.add(bridge);
  }

  // Hair Styles
  const hairMat = toonMat(hairColor, 0.55);
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.382, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.3;
  hairCap.rotation.x = -0.22;
  headPivot.add(hairCap);

  if (hairStyle % 5 === 1) {
    // Ponytail / Bun
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), hairMat);
    bun.position.set(0, 0.58, -0.25);
    headPivot.add(bun);
  } else if (hairStyle % 5 === 2) {
    // Spiky cartoon tufts
    for (let s = -2; s <= 2; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), hairMat);
      spike.position.set(s * 0.09, 0.66 - Math.abs(s) * 0.03, 0.06);
      spike.rotation.z = -s * 0.22;
      spike.rotation.x = 0.2;
      headPivot.add(spike);
    }
  } else if (hairStyle % 5 === 3) {
    // Twin Puffs
    [-1, 1].forEach((side) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), hairMat);
      puff.position.set(side * 0.33, 0.52, -0.08);
      headPivot.add(puff);
    });
  } else if (hairStyle % 5 === 4) {
    // Bob cut side locks
    [-1, 1].forEach((side) => {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 10), hairMat);
      lock.position.set(side * 0.32, 0.22, -0.05);
      headPivot.add(lock);
    });
  }

  if (accessory === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      toonMat(PALETTE.orange, 0.4)
    );
    capDome.position.y = 0.35;
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      toonMat(PALETTE.pink, 0.4)
    );
    brim.position.set(0, 0.42, 0.14);
    headPivot.add(capDome, brim);
  }

  // Arms
  function makeArm(side) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.33, 0.56, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 8, 12), toonMat(shirtTone, 0.5));
    sleeve.position.y = -0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), skinMat);
    hand.position.y = -0.43;
    armPivot.add(sleeve, hand);
    return { armPivot, hand };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoPivot.add(leftArm.armPivot, rightArm.armPivot);

  if (accessory === 'pointer') {
    const wand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.02, 0.85, 8),
      toonMat(PALETTE.warmYellow, 0.3)
    );
    wand.rotation.x = Math.PI / 2;
    wand.position.set(0, -0.44, 0.38);
    rightArm.armPivot.add(wand);
  } else if (accessory === 'book') {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.07, 0.32),
      toonMat(PALETTE.purple, 0.4)
    );
    book.position.set(0, -0.44, 0.15);
    leftArm.armPivot.add(book);
  } else if (accessory === 'flask') {
    const flask = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.22, 12),
      toonMat(PALETTE.turquoise, 0.2, 0.1)
    );
    flask.position.set(0, -0.44, 0.14);
    rightArm.armPivot.add(flask);
  }

  // Legs
  function makeLeg(side) {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.13, sitting ? 0.62 : 0.92, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.42, 8, 12), toonMat(pantsColor, 0.55));
    legMesh.position.y = -0.26;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), toonMat(0xffffff, 0.35));
    shoe.position.set(0, -0.54, 0.06);
    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.29), toonMat(PALETTE.pink, 0.4));
    shoeSole.position.set(0, -0.59, 0.06);
    legPivot.add(legMesh, shoe, shoeSole);
    if (sitting) {
      legPivot.rotation.x = -Math.PI / 2 + 0.12;
      legPivot.position.z = 0.06;
    }
    return legPivot;
  }

  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);
  charPivot.add(leftLegPivot, rightLegPivot);

  root.scale.setScalar(scale);
  enableShadows(root);

  return {
    group: root,
    charPivot,
    pivots: {
      torso: torsoPivot,
      head: headPivot,
      leftArm: leftArm.armPivot,
      rightArm: rightArm.armPivot,
      leftLeg: leftLegPivot,
      rightLeg: rightLegPivot
    },
    jumpTimer: 0
  };
}

// ============================================================================
// SCENE 1: Beautiful Colourful 3D Cartoon School Building (x = 0)
// ============================================================================
function buildScene1SchoolBuilding(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(0, 0, 0);

  // Courtyard Plaza
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16, 16.5, 0.25, 36), toonMat(0xffe9d2, 0.8));
  plaza.position.set(0, 0.08, 4);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Main Central School Building
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(14, 7.2, 8), toonMat(PALETTE.cream, 0.55));
  mainBody.position.set(0, 3.6, -3);
  g.add(mainBody);

  // Left & Right Colourful Wings (Pink & Turquoise)
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 7), toonMat(PALETTE.softPink, 0.5));
  leftWing.position.set(-10.2, 2.7, -2.5);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.4, 7), toonMat(PALETTE.softTurquoise, 0.5));
  rightWing.position.set(10.2, 2.7, -2.5);
  g.add(leftWing, rightWing);

  // Pitched Cartoon Roofs
  const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 3.8, 4), toonMat(PALETTE.purple, 0.45));
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.position.set(0, 9.1, -3);
  g.add(mainRoof);

  const leftRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.8, 4), toonMat(PALETTE.orange, 0.45));
  leftRoof.rotation.y = Math.PI / 4;
  leftRoof.position.set(-10.2, 6.8, -2.5);
  const rightRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.8, 4), toonMat(PALETTE.pink, 0.45));
  rightRoof.rotation.y = Math.PI / 4;
  rightRoof.position.set(10.2, 6.8, -2.5);
  g.add(leftRoof, rightRoof);

  // Iconic Clock Tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.2, 3.4), toonMat(PALETTE.warmYellow, 0.45));
  tower.position.set(0, 11.4, -3);
  const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.4, 4), toonMat(PALETTE.pink, 0.4));
  towerSpire.rotation.y = Math.PI / 4;
  towerSpire.position.set(0, 15.6, -3);
  g.add(tower, towerSpire);

  // Clock Face + Animated Hands
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.2, 24), toonMat(0xffffff, 0.25));
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 12.1, -1.25);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 10, 24), toonMat(PALETTE.purple, 0.35));
  clockRim.position.set(0, 12.1, -1.16);
  g.add(clockFace, clockRim);

  const minuteHand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.08), toonMat(PALETTE.navy, 0.3));
  minuteHand.position.set(0, 12.1, -1.12);
  minuteHand.geometry.translate(0, 0.32, 0);
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.08), toonMat(PALETTE.pink, 0.3));
  hourHand.position.set(0, 12.1, -1.1);
  hourHand.geometry.translate(0, 0.2, 0);
  g.add(minuteHand, hourHand);
  animables.clockHands = { minuteHand, hourHand };

  // AJITH ACADEMY Marquee Sign
  const signTex = makeCanvasTex(1024, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#ff5d9e');
    grad.addColorStop(0.5, '#845ec2');
    grad.addColorStop(1, '#1ecbe1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 92px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AJITH ACADEMY', w / 2, h / 2 - 12);
    ctx.font = 'bold 34px Nunito, sans-serif';
    ctx.fillStyle = '#fff5b8';
    ctx.fillText('WHERE IMAGINATION LEARNS TO FLY', w / 2, h / 2 + 64);
  });
  const marquee = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 2.2, 0.35),
    [
      toonMat(PALETTE.warmYellow), toonMat(PALETTE.warmYellow),
      toonMat(PALETTE.warmYellow), toonMat(PALETTE.warmYellow),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }),
      toonMat(PALETTE.purple)
    ]
  );
  marquee.position.set(0, 7.6, 1.3);
  g.add(marquee);

  // Welcoming Entrance Arch & Striped Awning
  const archFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 1.4), toonMat(PALETTE.turquoise, 0.45));
  archFrame.position.set(0, 2.1, 1.2);
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.1, 0.2), toonMat(PALETTE.purple, 0.4));
  doorLeft.position.set(-0.7, 1.65, 1.92);
  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.1, 0.2), toonMat(PALETTE.purple, 0.4));
  doorRight.position.set(0.7, 1.65, 1.92);
  g.add(archFrame, doorLeft, doorRight);

  for (let s = -3; s <= 3; s++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.25, 1.8),
      toonMat(s % 2 === 0 ? PALETTE.pink : 0xffffff, 0.4)
    );
    stripe.position.set(s * 0.66, 4.25, 2.2);
    stripe.rotation.x = 0.25;
    g.add(stripe);
  }

  // Cheerful Windows on Main & Wings
  const windowGlassMat = toonMat(0xbef3ff, 0.15, 0.1);
  const frameMat = toonMat(PALETTE.orange, 0.45);
  [-4.4, 4.4].forEach((wx) => {
    [2.3, 5.1].forEach((wy) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 0.25), frameMat);
      frame.position.set(wx, wy, 1.05);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 0.3), windowGlassMat);
      pane.position.set(wx, wy, 1.08);
      g.add(frame, pane);
    });
  });

  [-11.6, -8.8, 8.8, 11.6].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.7, 0.25), toonMat(PALETTE.warmYellow, 0.45));
    frame.position.set(wx, 2.8, 1.02);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.3), windowGlassMat);
    pane.position.set(wx, 2.8, 1.05);
    g.add(frame, pane);
  });

  // Yellow Cartoon School Bus
  const bus = new THREE.Group();
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.3, 2.3), toonMat(PALETTE.warmYellow, 0.35));
  busBody.position.y = 1.6;
  const busHood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 2.1), toonMat(PALETTE.orange, 0.35));
  busHood.position.set(-3.2, 1.15, 0);
  const busStripe = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.28, 2.35), toonMat(PALETTE.navy, 0.4));
  busStripe.position.y = 1.35;
  bus.add(busBody, busHood, busStripe);

  for (let w = -2; w <= 2; w++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 2.36), windowGlassMat);
    win.position.set(w * 1.02, 2.05, 0);
    bus.add(win);
  }
  [[-2.1, 1.15], [1.9, 1.15], [-2.1, -1.15], [1.9, -1.15]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.38, 16), toonMat(0x222233, 0.7));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.55, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12), toonMat(0xffffff, 0.4));
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.55, wz);
    bus.add(wheel, hub);
  });
  bus.position.set(-10.5, 0, 8.8);
  bus.rotation.y = 0.32;
  g.add(bus);
  clickables.push({ mesh: bus, onClick: () => playChime(440, 0.25, 'square') });

  // Waving School Flags
  [-6.5, 6.5].forEach((fx, idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 10), toonMat(0xffffff, 0.3));
    pole.position.set(fx, 2.6, 5.5);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.95, 0.08),
      toonMat(idx === 0 ? PALETTE.pink : PALETTE.turquoise, 0.45)
    );
    flag.position.set(fx + 0.8, 4.5, 5.5);
    g.add(pole, flag);
    animables.flags.push({ mesh: flag, phase: idx * 1.4 });
  });

  // Cartoon Trees around Campus
  g.add(createCartoonTree(-16.5, 1.5, 1.25, 0x45d47a));
  g.add(createCartoonTree(-14.5, -9, 1.05, 0x3bc294));
  g.add(createCartoonTree(16.2, 2.2, 1.2, 0x57db6a));
  g.add(createCartoonTree(14.8, -8.5, 1.1, 0x3bc294));

  // Welcoming Mascot & Students outside Entrance
  const c1 = createCartoonCharacter({
    skin: SKIN_TONES[1],
    hairColor: HAIR_COLORS[0],
    shirtColor: PALETTE.pink,
    hairStyle: 1,
    scale: 1.05
  });
  c1.group.position.set(3.2, 0.2, 6.2);
  c1.group.rotation.y = -0.3;
  g.add(c1.group);
  animables.characters.push({ char: c1, mode: 'wave', phase: 0.2 });
  clickables.push({ mesh: c1.group, char: c1 });

  const c2 = createCartoonCharacter({
    skin: SKIN_TONES[2],
    hairColor: HAIR_COLORS[2],
    shirtColor: PALETTE.turquoise,
    hairStyle: 2,
    accessory: 'cap',
    scale: 1.0
  });
  c2.group.position.set(-3.1, 0.2, 6.6);
  c2.group.rotation.y = 0.28;
  g.add(c2.group);
  animables.characters.push({ char: c2, mode: 'wave', phase: 1.7 });
  clickables.push({ mesh: c2.group, char: c2 });

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// SCENE 2: High-Quality 3D Classroom (x = 76)
// 1 Lecturer + 16 Students at Desks, Pink/Orange/Turquoise/Purple,
// Smart Board, Laptops, Books, Windows, Decorative Floating Planets
// ============================================================================
function buildScene2Classroom(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(SCENE_SPACING, 0, 0);

  const roomW = 22;
  const roomD = 18;
  const roomH = 9.2;

  // Colourful Checkered Pastel Floor
  const floorTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const size = w / 8;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#ffe8f3' : '#dff9fd';
        ctx.fillRect(x * size, y * size, size, size);
      }
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(3, 3);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(roomW, 0.5, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 })
  );
  floor.position.y = 0.25;
  floor.receiveShadow = true;
  g.add(floor);

  // Back Wall (Turquoise with Pink & Purple Trim)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.6), toonMat(0x63dce8, 0.55));
  backWall.position.set(0, roomH / 2 + 0.5, -roomD / 2);
  g.add(backWall);

  const wallStripe = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.2, 1.3, 0.68), toonMat(PALETTE.pink, 0.45));
  wallStripe.position.set(0, 1.15, -roomD / 2);
  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.3, 0.7, 0.75), toonMat(PALETTE.purple, 0.45));
  topCrown.position.set(0, roomH + 0.2, -roomD / 2);
  g.add(wallStripe, topCrown);

  // Left Wall (Soft Purple with 3 Large Bright Windows)
  const leftWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.4, roomD), toonMat(PALETTE.softPurple, 0.5));
  leftWallLower.position.set(-roomW / 2, 1.7, 0);
  const leftWallUpper = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, roomD), toonMat(PALETTE.purple, 0.5));
  leftWallUpper.position.set(-roomW / 2, roomH - 0.4, 0);
  g.add(leftWallLower, leftWallUpper);

  // Window Pillars & Sunlit Glass Panes
  [-9, -3, 3, 9].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.6, 1.5), toonMat(PALETTE.orange, 0.45));
    pillar.position.set(-roomW / 2, 5.5, pz);
    g.add(pillar);
  });
  [-6, 0, 6].forEach((wz) => {
    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 4.8, 4.4),
      new THREE.MeshStandardMaterial({
        color: 0xcff8ff,
        emissive: 0x7ae8ff,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.65,
        roughness: 0.1
      })
    );
    winGlass.position.set(-roomW / 2, 5.4, wz);
    // Pink & Orange Cartoon Curtains
    [-2.05, 2.05].forEach((cz) => {
      const curtain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.44, 4.9, 10),
        toonMat(PALETTE.pink, 0.6)
      );
      curtain.position.set(-roomW / 2 + 0.42, 5.4, wz + cz);
      g.add(curtain);
    });
    g.add(winGlass);
  });

  // Right Accent Wall Pillars (Low cutaway wall so camera sees clearly inside)
  const rightLowWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, roomD), toonMat(PALETTE.orange, 0.5));
  rightLowWall.position.set(roomW / 2, 1.6, 0);
  g.add(rightLowWall);

  // Colourful Bookshelves on Right Wall
  [-4.5, 2.5].forEach((bz) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 4.2), toonMat(PALETTE.purple, 0.45));
    shelf.position.set(roomW / 2 - 0.85, 2.3, bz);
    g.add(shelf);
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 7; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.65, 0.32),
          toonMat(OUTFIT_COLORS[(row + b) % OUTFIT_COLORS.length], 0.45)
        );
        bk.position.set(roomW / 2 - 0.82, 1.15 + row * 1.05, bz - 1.45 + b * 0.48);
        g.add(bk);
      }
    }
  });

  // SMART BOARD on Front (Back) Wall
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.8, 0.35), toonMat(PALETTE.orange, 0.4));
  boardFrame.position.set(0, 5.3, -roomD / 2 + 0.42);
  g.add(boardFrame);

  const smartBoardTex = makeCanvasTex(1024, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(1, '#312e81');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Header
    ctx.fillStyle = '#1ecbe1';
    ctx.font = 'bold 42px Fredoka, sans-serif';
    ctx.fillText('AJITH ACADEMY • COSMIC SCIENCE & MATH', 44, 68);

    // Geometry Diagram
    ctx.strokeStyle = '#ff5d9e';
    ctx.lineWidth = 6;
    ctx.strokeRect(54, 115, 250, 175);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.fillText('a² + b² = c²', 95, 210);

    // Solar System Sketch
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.arc(540, 260, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    [95, 145, 195].forEach((r) => {
      ctx.beginPath();
      ctx.ellipse(540, 260, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.fillStyle = '#1ecbe1';
    ctx.beginPath();
    ctx.arc(635, 260, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5d9e';
    ctx.beginPath();
    ctx.arc(415, 220, 20, 0, Math.PI * 2);
    ctx.fill();

    // Chart bars
    const bars = [120, 180, 230, 160];
    bars.forEach((bh, idx) => {
      ctx.fillStyle = ['#ff5d9e', '#ff8c42', '#1ecbe1', '#ffd166'][idx];
      ctx.fillRect(775 + idx * 52, 415 - bh, 36, bh);
    });

    ctx.fillStyle = '#a5f3fc';
    ctx.font = 'bold 26px Nunito, sans-serif';
    ctx.fillText('Interactive Smart Board v3.0 • Lesson Active', 44, 465);
  });

  const smartScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(10.8, 4.1),
    new THREE.MeshStandardMaterial({
      map: smartBoardTex,
      emissiveMap: smartBoardTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.25
    })
  );
  smartScreen.position.set(0, 5.3, -roomD / 2 + 0.62);
  g.add(smartScreen);

  // Lecturer Podium & Lecturer Desk
  const podium = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.4), toonMat(PALETTE.purple, 0.45));
  podium.position.set(-4.2, 1.18, -5.6);
  const teacherLaptop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.6), toonMat(PALETTE.turquoise, 0.3));
  teacherLaptop.position.set(-4.2, 1.9, -5.6);
  const teacherScreen = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.58, 0.05), toonMat(0xffffff, 0.2));
  teacherScreen.position.set(-4.2, 2.18, -5.85);
  teacherScreen.rotation.x = -0.2;
  g.add(podium, teacherLaptop, teacherScreen);

  // ONE LECTURER teaching & facing the 16 students
  const lecturer = createCartoonCharacter({
    skin: SKIN_TONES[2],
    hairColor: HAIR_COLORS[0],
    shirtColor: PALETTE.purple,
    pantsColor: 0x2a2448,
    hairStyle: 1,
    role: 'lecturer',
    glasses: true,
    accessory: 'pointer',
    scale: 1.22
  });
  lecturer.group.position.set(-1.5, 0.5, -5.9);
  lecturer.group.rotation.y = 0.22; // Facing students while gesturing toward board
  g.add(lecturer.group);
  animables.characters.push({ char: lecturer, mode: 'teach', phase: 0 });
  clickables.push({ mesh: lecturer.group, char: lecturer });

  // 16 STUDENTS SITTING AT 16 DESKS (4 columns x 4 rows), FACING THE LECTURER!
  const deskCols = [-6.3, -2.1, 2.1, 6.3];
  const deskRows = [-2.2, 1.0, 4.2, 7.4];
  const deskColors = [PALETTE.pink, PALETTE.orange, PALETTE.turquoise, PALETTE.purple];

  let studentIndex = 0;
  deskRows.forEach((rz, rIdx) => {
    deskCols.forEach((dx, cIdx) => {
      const accentColor = deskColors[(rIdx + cIdx) % deskColors.length];

      // Student Desk
      const deskGroup = new THREE.Group();
      deskGroup.position.set(dx, 0.5, rz);

      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.25), toonMat(0xfff1dc, 0.45));
      deskTop.position.y = 1.22;
      const deskTrim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 1.29), toonMat(accentColor, 0.4));
      deskTrim.position.y = 1.12;
      deskGroup.add(deskTop, deskTrim);

      [[-0.88, -0.48], [0.88, -0.48], [-0.88, 0.48], [0.88, 0.48]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.12, 8), toonMat(PALETTE.purple, 0.4));
        leg.position.set(lx, 0.56, lz);
        deskGroup.add(leg);
      });

      // Open Cartoon Laptop on Desk
      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.48), toonMat(accentColor, 0.35));
      lapBase.position.set(-0.22, 1.31, 0.05);
      const lapScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.46, 0.04),
        new THREE.MeshStandardMaterial({
          color: 0xaef6ff,
          emissive: 0x38d9f5,
          emissiveIntensity: 0.45
        })
      );
      lapScreen.position.set(-0.22, 1.53, -0.17);
      lapScreen.rotation.x = -0.18;
      deskGroup.add(lapBase, lapScreen);

      // Stacked Textbooks on Desk
      const book1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.09, 0.56),
        toonMat(OUTFIT_COLORS[(studentIndex + 1) % OUTFIT_COLORS.length], 0.45)
      );
      book1.position.set(0.58, 1.34, 0.05);
      const book2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.08, 0.52),
        toonMat(OUTFIT_COLORS[(studentIndex + 3) % OUTFIT_COLORS.length], 0.45)
      );
      book2.position.set(0.58, 1.42, 0.05);
      book2.rotation.y = 0.14;
      deskGroup.add(book1, book2);

      // Colourful Chair behind Desk (z + 0.95)
      const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.85), toonMat(accentColor, 0.45));
      chairSeat.position.set(0, 0.72, 0.95);
      const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.12), toonMat(accentColor, 0.45));
      chairBack.position.set(0, 1.15, 1.34);
      const chairLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 10), toonMat(0xffffff, 0.4));
      chairLeg.position.set(0, 0.36, 0.95);
      deskGroup.add(chairSeat, chairBack, chairLeg);

      g.add(deskGroup);

      // Sitting Student Character facing the lecturer (rotation.y = Math.PI)
      const student = createCartoonCharacter({
        skin: SKIN_TONES[studentIndex % SKIN_TONES.length],
        hairColor: HAIR_COLORS[(studentIndex * 2) % HAIR_COLORS.length],
        shirtColor: OUTFIT_COLORS[studentIndex % OUTFIT_COLORS.length],
        pantsColor: PALETTE.navy,
        hairStyle: studentIndex % 5,
        sitting: true,
        glasses: studentIndex % 5 === 0,
        scale: 0.95
      });
      student.group.position.set(dx, 0.62, rz + 0.92);
      student.group.rotation.y = Math.PI + ((studentIndex % 3) - 1) * 0.06; // Facing -Z (towards lecturer & board)
      g.add(student.group);

      animables.characters.push({
        char: student,
        mode: studentIndex % 4 === 0 ? 'raiseHand' : 'listen',
        phase: studentIndex * 0.55
      });
      clickables.push({ mesh: student.group, char: student });

      studentIndex++;
    });
  });

  // DECORATIVE FLOATING PLANETS overhead in the Classroom
  const planetConfigs = [
    { x: -6.5, y: 8.6, z: -3.5, r: 0.85, color: PALETTE.pink, ring: true, ringColor: PALETTE.warmYellow },
    { x: -1.8, y: 9.4, z: 0.8, r: 0.62, color: PALETTE.turquoise, ring: false },
    { x: 3.4, y: 8.9, z: -2.2, r: 0.95, color: PALETTE.orange, ring: true, ringColor: 0xffffff },
    { x: 7.0, y: 8.5, z: 3.6, r: 0.7, color: PALETTE.purple, ring: false },
    { x: -3.6, y: 9.1, z: 5.2, r: 0.55, color: PALETTE.warmYellow, ring: false }
  ];

  planetConfigs.forEach((p, idx) => {
    const pGroup = new THREE.Group();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(p.r, 22, 18),
      new THREE.MeshStandardMaterial({
        color: p.color,
        emissive: p.color,
        emissiveIntensity: 0.16,
        roughness: 0.35
      })
    );
    pGroup.add(sphere);

    if (p.ring) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(p.r * 1.55, 0.11, 10, 32),
        toonMat(p.ringColor, 0.35)
      );
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = 0.35;
      pGroup.add(ring);
    }

    // Glowing Star Satellites
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: PALETTE.warmYellow,
        emissive: PALETTE.warmYellow,
        emissiveIntensity: 0.5
      })
    );
    star.position.set(p.r * 1.4, p.r * 0.8, 0);
    pGroup.add(star);

    pGroup.position.set(p.x, p.y, p.z);
    g.add(pGroup);
    animables.planets.push({ mesh: pGroup, baseY: p.y, phase: idx * 1.1 });
    clickables.push({ mesh: pGroup, onClick: () => playChime(659.25 + idx * 55, 0.22, 'triangle') });
  });

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// SCENE 3: 3D Science Laboratory (x = 152)
// ============================================================================
function buildScene3ScienceLab(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(SCENE_SPACING * 2, 0, 0);

  // Lab Floor & Futuristic Back Wall
  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 16), toonMat(0xe5f9ff, 0.45));
  floor.position.y = 0.25;
  floor.receiveShadow = true;
  g.add(floor);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(20, 8.6, 0.6), toonMat(PALETTE.purple, 0.5));
  wall.position.set(0, 4.5, -7.8);
  g.add(wall);

  // Periodic Table Wall Display
  const pTableTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e1b3a';
    ctx.font = 'bold 26px Fredoka, sans-serif';
    ctx.fillText('PERIODIC TABLE OF DISCOVERY', 28, 34);
    const cols = ['#ff5d9e', '#ff8c42', '#1ecbe1', '#845ec2', '#38d399'];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 12; c++) {
        if (r === 0 && c > 0 && c < 11) continue;
        ctx.fillStyle = cols[(r + c) % cols.length];
        ctx.fillRect(22 + c * 39, 52 + r * 36, 33, 30);
      }
    }
  });
  const pBoard = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 4.1, 0.25),
    new THREE.MeshStandardMaterial({ map: pTableTex, roughness: 0.35 })
  );
  pBoard.position.set(-2.5, 5.0, -7.4);
  g.add(pBoard);

  // Giant Animated 3D DNA Double Helix
  const dnaGroup = new THREE.Group();
  dnaGroup.position.set(6.4, 4.4, -5.2);
  for (let i = -7; i <= 7; i++) {
    const angle = i * 0.48;
    const y = i * 0.38;
    const x1 = Math.cos(angle) * 1.1;
    const z1 = Math.sin(angle) * 1.1;
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), toonMat(PALETTE.pink, 0.3));
    b1.position.set(x1, y, z1);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), toonMat(PALETTE.turquoise, 0.3));
    b2.position.set(-x1, y, -z1);
    const rung = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8),
      toonMat(PALETTE.warmYellow, 0.4)
    );
    rung.position.set(0, y, 0);
    rung.rotation.z = Math.PI / 2;
    rung.rotation.y = -angle;
    dnaGroup.add(b1, b2, rung);
  }
  g.add(dnaGroup);
  animables.rotators.push({ mesh: dnaGroup, speedY: 0.7 });

  // Two Colourful Lab Benches with Bubbling Flasks & Microscopes
  [-3.8, 2.4].forEach((bx, idx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 2.2), toonMat(PALETTE.turquoise, 0.45));
    bench.position.set(bx, 1.2, -1.2 + idx * 3.8);
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 2.4), toonMat(0x25224a, 0.3));
    top.position.set(bx, 1.98, -1.2 + idx * 3.8);
    g.add(bench, top);

    // Glowing Flasks
    const flaskColors = [PALETTE.pink, PALETTE.mint, PALETTE.orange];
    flaskColors.forEach((fc, fIdx) => {
      const fx = bx - 1.5 + fIdx * 1.2;
      const fz = -1.2 + idx * 3.8;
      const flask = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.68, 16),
        new THREE.MeshStandardMaterial({
          color: fc,
          emissive: fc,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.85
        })
      );
      flask.position.set(fx, 2.4, fz);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 12), toonMat(0xffffff, 0.2));
      neck.position.set(fx, 2.8, fz);
      g.add(flask, neck);

      // Rising Bubbles
      for (let b = 0; b < 3; b++) {
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshStandardMaterial({ color: fc, emissive: fc, emissiveIntensity: 0.5 })
        );
        bubble.position.set(fx + (b - 1) * 0.06, 2.95 + b * 0.25, fz);
        g.add(bubble);
        animables.bubbles.push({
          mesh: bubble,
          baseY: 2.95,
          phase: fIdx + b * 1.3 + idx
        });
      }
    });

    // Microscope
    const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.65), toonMat(0xffffff, 0.3));
    scopeBase.position.set(bx + 1.85, 2.15, -1.2 + idx * 3.8);
    const scopeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 10), toonMat(PALETTE.purple, 0.35));
    scopeArm.position.set(bx + 1.85, 2.6, -1.42 + idx * 3.8);
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.65, 10), toonMat(PALETTE.orange, 0.35));
    scopeTube.position.set(bx + 1.85, 2.8, -1.15 + idx * 3.8);
    scopeTube.rotation.x = 0.45;
    g.add(scopeBase, scopeArm, scopeTube);
  });

  // Cartoon Scientists & Teacher
  const sciPositions = [
    { x: -5.2, z: -2.9, rot: 0.2, role: 'scientist', acc: 'flask' },
    { x: -2.2, z: -2.9, rot: -0.2, role: 'scientist', acc: null },
    { x: 1.5, z: 0.9, rot: 0.1, role: 'scientist', acc: 'flask' },
    { x: 4.5, z: 1.1, rot: -0.3, role: 'lecturer', acc: 'pointer' }
  ];
  sciPositions.forEach((sp, i) => {
    const sci = createCartoonCharacter({
      skin: SKIN_TONES[(i + 1) % SKIN_TONES.length],
      hairColor: HAIR_COLORS[(i + 2) % HAIR_COLORS.length],
      shirtColor: OUTFIT_COLORS[(i + 2) % OUTFIT_COLORS.length],
      hairStyle: (i + 1) % 5,
      role: sp.role,
      glasses: true,
      accessory: sp.acc,
      scale: 1.04
    });
    sci.group.position.set(sp.x, 0.5, sp.z);
    sci.group.rotation.y = sp.rot;
    g.add(sci.group);
    animables.characters.push({ char: sci, mode: 'wave', phase: i * 1.1 });
    clickables.push({ mesh: sci.group, char: sci });
  });

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// SCENE 4: 3D Computer Laboratory (x = 228)
// ============================================================================
function buildScene4ComputerLab(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(SCENE_SPACING * 3, 0, 0);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 16), toonMat(0x28244f, 0.4));
  floor.position.y = 0.25;
  floor.receiveShadow = true;
  g.add(floor);

  // Neon Grid Accent on Floor
  const grid = new THREE.GridHelper(18, 18, PALETTE.turquoise, PALETTE.purple);
  grid.position.y = 0.52;
  g.add(grid);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 8.6, 0.6), toonMat(0x3a2f6e, 0.5));
  backWall.position.set(0, 4.5, -7.8);
  g.add(backWall);

  // Monitor Screen Texture
  const codeTex = makeCanvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    const lines = ['#1ecbe1', '#ff5d9e', '#ffd166', '#38d399', '#ff8c42'];
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = lines[i % lines.length];
      const indent = (i % 3) * 28;
      ctx.fillRect(28 + indent, 28 + i * 24, 130 + ((i * 67) % 240), 12);
    }
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: codeTex,
    emissiveMap: codeTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.6
  });

  // Server Rack with Blinking LEDs
  const rack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.4, 1.6), toonMat(0x1f1c38, 0.35));
  rack.position.set(-7.6, 3.2, -5.8);
  g.add(rack);
  for (let l = 0; l < 6; l++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.16, 0.08),
      new THREE.MeshStandardMaterial({
        color: l % 2 === 0 ? PALETTE.turquoise : PALETTE.pink,
        emissive: l % 2 === 0 ? PALETTE.turquoise : PALETTE.pink,
        emissiveIntensity: 0.9
      })
    );
    led.position.set(-7.6, 1.5 + l * 0.7, -4.98);
    g.add(led);
  }

  // Holographic 3D Floating Cube Centerpiece
  const holoMat = new THREE.MeshStandardMaterial({
    color: PALETTE.turquoise,
    emissive: PALETTE.turquoise,
    emissiveIntensity: 0.6,
    wireframe: true
  });
  const holoCube = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), holoMat);
  holoCube.position.set(0, 5.2, -5.2);
  g.add(holoCube);
  animables.rotators.push({ mesh: holoCube, speedY: 1.1, bob: true, baseY: 5.2 });

  // Two Rows of Coding Workstations (6 Stations)
  const stationPositions = [
    [-4.5, -2.5], [0, -2.5], [4.5, -2.5],
    [-4.5, 2.4], [0, 2.4], [4.5, 2.4]
  ];

  stationPositions.forEach(([sx, sz], idx) => {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.6), toonMat(PALETTE.orange, 0.4));
    desk.position.set(sx, 1.68, sz);
    const deskLegs = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 1.2), toonMat(0x4b4280, 0.45));
    deskLegs.position.set(sx, 1.05, sz);
    g.add(desk, deskLegs);

    // Widescreen Monitor
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 0.24), toonMat(0xffffff, 0.3));
    stand.position.set(sx, 1.95, sz - 0.35);
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.1), toonMat(0x1e1b3a, 0.3));
    monitor.position.set(sx, 2.55, sz - 0.35);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.05), screenMat);
    display.position.set(sx, 2.55, sz - 0.29);
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.38), toonMat(PALETTE.pink, 0.35));
    keyboard.position.set(sx, 1.79, sz + 0.25);
    g.add(stand, monitor, display, keyboard);

    // Student Coder sitting at Workstation
    const coder = createCartoonCharacter({
      skin: SKIN_TONES[(idx + 2) % SKIN_TONES.length],
      hairColor: HAIR_COLORS[(idx + 1) % HAIR_COLORS.length],
      shirtColor: OUTFIT_COLORS[(idx + 3) % OUTFIT_COLORS.length],
      hairStyle: (idx + 2) % 5,
      sitting: true,
      glasses: idx % 2 === 0,
      scale: 0.96
    });
    coder.group.position.set(sx, 0.55, sz + 1.15);
    coder.group.rotation.y = Math.PI;
    g.add(coder.group);
    animables.characters.push({ char: coder, mode: 'type', phase: idx * 0.9 });
    clickables.push({ mesh: coder.group, char: coder });
  });

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// SCENE 5: 3D Library (x = 304)
// ============================================================================
function buildScene5Library(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(SCENE_SPACING * 4, 0, 0);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(21, 0.5, 16), toonMat(0xffe7c9, 0.6));
  floor.position.y = 0.25;
  floor.receiveShadow = true;
  g.add(floor);

  const rug = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.08, 32), toonMat(PALETTE.pink, 0.7));
  rug.position.set(0, 0.52, 1.2);
  rug.receiveShadow = true;
  g.add(rug);

  // Towering Rainbow Bookshelves along Back Wall
  [-6.8, -2.3, 2.3, 6.8].forEach((bx, idx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.8, 1.3), toonMat(PALETTE.darkWood, 0.55));
    shelf.position.set(bx, 3.8, -6.5);
    g.add(shelf);

    for (let r = 0; r < 5; r++) {
      for (let b = 0; b < 8; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.85, 0.9),
          toonMat(OUTFIT_COLORS[(idx + r + b) % OUTFIT_COLORS.length], 0.45)
        );
        bk.position.set(bx - 1.4 + b * 0.4, 1.15 + r * 1.18, -6.3);
        g.add(bk);
      }
    }
  });

  // Cozy Round Reading Tables & Glowing Lamps
  [-4.4, 4.4].forEach((tx, idx) => {
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.18, 24), toonMat(PALETTE.wood, 0.5));
    tblTop.position.set(tx, 1.75, 1.2);
    const tblPost = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.25, 12), toonMat(PALETTE.darkWood, 0.5));
    tblPost.position.set(tx, 1.1, 1.2);
    g.add(tblTop, tblPost);

    // Warm Lamp
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.75, 10), toonMat(PALETTE.warmYellow, 0.3));
    lampStem.position.set(tx, 2.2, 1.2);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.45, 16),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? PALETTE.turquoise : PALETTE.orange,
        emissive: PALETTE.warmYellow,
        emissiveIntensity: 0.45
      })
    );
    shade.position.set(tx, 2.65, 1.2);
    g.add(lampStem, shade);

    // Open Book on Table
    const openBook = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.55), toonMat(0xffffff, 0.4));
    openBook.position.set(tx - 0.65, 1.88, 1.85);
    g.add(openBook);

    // Readers
    const reader = createCartoonCharacter({
      skin: SKIN_TONES[(idx * 2 + 1) % SKIN_TONES.length],
      hairColor: HAIR_COLORS[(idx + 3) % HAIR_COLORS.length],
      shirtColor: idx === 0 ? PALETTE.purple : PALETTE.turquoise,
      hairStyle: idx + 1,
      sitting: true,
      glasses: true,
      scale: 0.98
    });
    reader.group.position.set(tx, 0.55, 3.15);
    reader.group.rotation.y = Math.PI;
    g.add(reader.group);
    animables.characters.push({ char: reader, mode: 'listen', phase: idx * 1.5 });
    clickables.push({ mesh: reader.group, char: reader });
  });

  // Floating Golden Wisdom Orbs
  [-3, 0, 3].forEach((ox, idx) => {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      new THREE.MeshStandardMaterial({
        color: PALETTE.warmYellow,
        emissive: PALETTE.orange,
        emissiveIntensity: 0.55
      })
    );
    orb.position.set(ox, 5.6 + idx * 0.4, -1.8);
    g.add(orb);
    animables.planets.push({ mesh: orb, baseY: orb.position.y, phase: idx * 1.4 });
  });

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// SCENE 6: 3D Sports Playground (x = 380)
// ============================================================================
function buildScene6Playground(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(SCENE_SPACING * 5, 0, 0);

  // Turf Field
  const turf = new THREE.Mesh(new THREE.BoxGeometry(24, 0.3, 18), toonMat(0x3ad16f, 0.75));
  turf.position.y = 0.15;
  turf.receiveShadow = true;
  g.add(turf);

  // White Field Lines & Center Circle
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.42, 32), toonMat(0xffffff, 0.5));
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(-2.5, 0.32, 0.5);
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 15), toonMat(0xffffff, 0.5));
  midLine.rotation.x = -Math.PI / 2;
  midLine.position.set(-2.5, 0.32, 0.5);
  g.add(centerRing, midLine);

  // Running Track Strip along Front
  const track = new THREE.Mesh(new THREE.BoxGeometry(24, 0.14, 3.2), toonMat(PALETTE.orange, 0.65));
  track.position.set(0, 0.25, 7.6);
  g.add(track);

  // Soccer Goalpost
  const goalMat = toonMat(0xffffff, 0.3);
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 10), goalMat);
  postL.position.set(-9.5, 1.6, -1.5);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 10), goalMat);
  postR.position.set(-9.5, 1.6, 2.5);
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.2, 10), goalMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(-9.5, 2.95, 0.5);
  g.add(postL, postR, crossbar);

  // Bouncing Soccer Ball
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), toonMat(0xffffff, 0.3));
  const ballSpot = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), toonMat(0x222233, 0.4));
  ballSpot.scale.setScalar(0.99);
  const ballGroup = new THREE.Group();
  ballGroup.add(ball, ballSpot);
  ballGroup.position.set(-4.2, 0.75, 0.8);
  g.add(ballGroup);
  animables.ball = { mesh: ballGroup, baseY: 0.75 };
  clickables.push({ mesh: ballGroup, onClick: () => playChime(320, 0.18, 'triangle') });

  // Basketball Half-Court & Hoop
  const court = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.18, 9.5), toonMat(PALETTE.turquoise, 0.55));
  court.position.set(6.4, 0.25, -1.2);
  g.add(court);

  const hoopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.8, 12), toonMat(PALETTE.purple, 0.4));
  hoopPole.position.set(9.8, 2.6, -1.2);
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 2.3), toonMat(0xffffff, 0.25));
  backboard.position.set(9.45, 4.7, -1.2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 10, 20), toonMat(PALETTE.orange, 0.3));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(8.9, 4.25, -1.2);
  g.add(hoopPole, backboard, rim);

  // Colourful Playground Slide
  const slideBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 2.2), toonMat(PALETTE.pink, 0.45));
  slideBase.position.set(-5.8, 1.7, -6.2);
  const slideChute = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 4.4), toonMat(PALETTE.warmYellow, 0.3));
  slideChute.position.set(-5.8, 1.75, -3.5);
  slideChute.rotation.x = 0.62;
  g.add(slideBase, slideChute);

  // Student Athletes Playing!
  const athletes = [
    { x: -2.8, z: 0.9, rot: -1.4, shirt: PALETTE.pink, mode: 'cheer' },
    { x: -6.8, z: 0.4, rot: 1.5, shirt: PALETTE.warmYellow, mode: 'wave' },
    { x: 5.5, z: -1.1, rot: 1.5, shirt: PALETTE.orange, mode: 'cheer' },
    { x: 1.5, z: 7.4, rot: -1.57, shirt: PALETTE.purple, mode: 'wave' }
  ];
  athletes.forEach((a, idx) => {
    const ch = createCartoonCharacter({
      skin: SKIN_TONES[idx % SKIN_TONES.length],
      hairColor: HAIR_COLORS[(idx + 1) % HAIR_COLORS.length],
      shirtColor: a.shirt,
      hairStyle: (idx + 2) % 5,
      accessory: idx === 3 ? 'cap' : null,
      scale: 1.02
    });
    ch.group.position.set(a.x, 0.3, a.z);
    ch.group.rotation.y = a.rot;
    g.add(ch.group);
    animables.characters.push({ char: ch, mode: a.mode, phase: idx * 1.2 });
    clickables.push({ mesh: ch.group, char: ch });
  });

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// SCENE 7: Admissions Plaza & Celebratory Confetti (x = 456)
// ============================================================================
let triggerConfettiBurst = () => {};

function buildScene7Admissions(animables, clickables) {
  const g = new THREE.Group();
  g.position.set(SCENE_SPACING * 6, 0, 0);

  // Grand Golden Plaza
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 13.5, 0.6, 36), toonMat(0xfff1dc, 0.55));
  stage.position.set(0, 0.3, -1);
  stage.receiveShadow = true;
  g.add(stage);

  // Rainbow Welcome Archway
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.55, 14, 36, Math.PI),
    toonMat(PALETTE.pink, 0.35)
  );
  arch.position.set(0, 0.6, -4.5);
  const innerArch = new THREE.Mesh(
    new THREE.TorusGeometry(5.9, 0.42, 14, 36, Math.PI),
    toonMat(PALETTE.turquoise, 0.35)
  );
  innerArch.position.set(0, 0.6, -4.5);
  g.add(arch, innerArch);

  // Welcome Banner
  const bannerTex = makeCanvasTex(1024, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#845ec2');
    grad.addColorStop(0.5, '#ff5d9e');
    grad.addColorStop(1, '#ff8c42');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 74px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ADMISSIONS OPEN!', w / 2, h / 2 - 20);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 36px Nunito, sans-serif';
    ctx.fillText('AJITH ACADEMY • CLASS OF BRIGHT FUTURES', w / 2, h / 2 + 52);
  });
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 2.1, 0.3),
    [
      toonMat(PALETTE.warmYellow), toonMat(PALETTE.warmYellow),
      toonMat(PALETTE.warmYellow), toonMat(PALETTE.warmYellow),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35 }),
      toonMat(PALETTE.purple)
    ]
  );
  banner.position.set(0, 8.6, -4.2);
  g.add(banner);

  // Giant Floating Star Trophy
  const starTrophy = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.25, 0),
    new THREE.MeshStandardMaterial({
      color: PALETTE.warmYellow,
      emissive: PALETTE.orange,
      emissiveIntensity: 0.4,
      metalness: 0.25,
      roughness: 0.2
    })
  );
  starTrophy.position.set(0, 4.6, -2.5);
  g.add(starTrophy);
  animables.rotators.push({ mesh: starTrophy, speedY: 0.9, bob: true, baseY: 4.6 });

  // Admissions Counselor & Cheering Students
  const greeter = createCartoonCharacter({
    skin: SKIN_TONES[1],
    hairColor: HAIR_COLORS[0],
    shirtColor: PALETTE.purple,
    role: 'lecturer',
    glasses: true,
    scale: 1.12
  });
  greeter.group.position.set(-2.8, 0.6, -0.5);
  greeter.group.rotation.y = 0.25;
  g.add(greeter.group);
  animables.characters.push({ char: greeter, mode: 'wave', phase: 0.4 });
  clickables.push({ mesh: greeter.group, char: greeter });

  const studentA = createCartoonCharacter({
    skin: SKIN_TONES[3],
    hairColor: HAIR_COLORS[4],
    shirtColor: PALETTE.turquoise,
    hairStyle: 3,
    scale: 1.0
  });
  studentA.group.position.set(2.8, 0.6, -0.4);
  studentA.group.rotation.y = -0.3;
  g.add(studentA.group);
  animables.characters.push({ char: studentA, mode: 'cheer', phase: 1.2 });
  clickables.push({ mesh: studentA.group, char: studentA });

  // Confetti Particle System
  const confettiCount = 140;
  const confettiGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(confettiCount * 3);
  const colors = new Float32Array(confettiCount * 3);
  const velocities = [];
  const paletteChoices = [
    new THREE.Color(PALETTE.pink),
    new THREE.Color(PALETTE.orange),
    new THREE.Color(PALETTE.turquoise),
    new THREE.Color(PALETTE.purple),
    new THREE.Color(PALETTE.warmYellow)
  ];

  function resetParticle(i, burst = false) {
    positions[i * 3] = (Math.random() - 0.5) * (burst ? 4 : 16);
    positions[i * 3 + 1] = burst ? 2.5 + Math.random() * 2 : 5 + Math.random() * 7;
    positions[i * 3 + 2] = (Math.random() - 0.5) * (burst ? 4 : 10) - 2;
    velocities[i] = {
      vx: (Math.random() - 0.5) * (burst ? 8 : 0.8),
      vy: burst ? 5 + Math.random() * 6 : -1.2 - Math.random() * 1.4,
      vz: (Math.random() - 0.5) * (burst ? 8 : 0.8)
    };
  }

  for (let i = 0; i < confettiCount; i++) {
    resetParticle(i, false);
    const col = paletteChoices[i % paletteChoices.length];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  confettiGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const confettiPoints = new THREE.Points(
    confettiGeo,
    new THREE.PointsMaterial({ size: 0.34, vertexColors: true })
  );
  g.add(confettiPoints);

  animables.confetti = {
    points: confettiPoints,
    velocities,
    count: confettiCount,
    resetParticle
  };

  triggerConfettiBurst = () => {
    for (let i = 0; i < confettiCount; i++) {
      resetParticle(i, true);
    }
    confettiPoints.geometry.attributes.position.needsUpdate = true;
    playChime(783.99, 0.25, 'triangle');
  };

  enableShadows(g);
  scene.add(g);
}

// ============================================================================
// Build World & Camera Choreography
// ============================================================================
const animables = {
  clouds: [],
  flags: [],
  characters: [],
  planets: [],
  rotators: [],
  bubbles: [],
  clockHands: null,
  ball: null,
  confetti: null
};
const clickables = [];

loaderProgress.style.width = '35%';
buildSkyAndClouds(animables);
buildScene1SchoolBuilding(animables, clickables);
loaderProgress.style.width = '55%';
buildScene2Classroom(animables, clickables);
buildScene3ScienceLab(animables, clickables);
loaderProgress.style.width = '78%';
buildScene4ComputerLab(animables, clickables);
buildScene5Library(animables, clickables);
buildScene6Playground(animables, clickables);
buildScene7Admissions(animables, clickables);
loaderProgress.style.width = '100%';

setTimeout(() => {
  loaderScreen.classList.add('hidden');
}, 450);

// Cinematic Camera Keyframes for all 7 Scenes
const CAMERA_STOPS = [
  {
    pos: new THREE.Vector3(6, 7.5, 22),
    target: new THREE.Vector3(0, 4.6, -1.5)
  },
  {
    pos: new THREE.Vector3(SCENE_SPACING + 5.2, 8.2, 16.5),
    target: new THREE.Vector3(SCENE_SPACING - 0.5, 3.3, -1.8)
  },
  {
    pos: new THREE.Vector3(SCENE_SPACING * 2 - 4.5, 6.6, 13.8),
    target: new THREE.Vector3(SCENE_SPACING * 2 + 0.5, 3.0, -2.5)
  },
  {
    pos: new THREE.Vector3(SCENE_SPACING * 3 + 4.8, 6.8, 13.8),
    target: new THREE.Vector3(SCENE_SPACING * 3, 2.8, -1.5)
  },
  {
    pos: new THREE.Vector3(SCENE_SPACING * 4 - 4.5, 6.4, 13.8),
    target: new THREE.Vector3(SCENE_SPACING * 4, 2.9, -1.8)
  },
  {
    pos: new THREE.Vector3(SCENE_SPACING * 5 + 5.5, 7.8, 16.5),
    target: new THREE.Vector3(SCENE_SPACING * 5, 2.1, -0.8)
  },
  {
    pos: new THREE.Vector3(SCENE_SPACING * 6, 7.4, 16.5),
    target: new THREE.Vector3(SCENE_SPACING * 6, 3.6, -2.2)
  }
];

const currentCamPos = CAMERA_STOPS[0].pos.clone();
const currentLookAt = CAMERA_STOPS[0].target.clone();
camera.position.copy(currentCamPos);
camera.lookAt(currentLookAt);

// Pointer Parallax & Click-to-Interact Raycasting
let pointerX = 0;
let pointerY = 0;
const raycaster = new THREE.Raycaster();
const pointerVec = new THREE.Vector2();

window.addEventListener('pointermove', (e) => {
  pointerX = (e.clientX / window.innerWidth) * 2 - 1;
  pointerY = (e.clientY / window.innerHeight) * 2 - 1;
});

window.addEventListener('click', (e) => {
  if (e.target !== canvas) return;
  pointerVec.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerVec.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerVec, camera);
  const roots = clickables.map((c) => c.mesh);
  const hits = raycaster.intersectObjects(roots, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj && !roots.includes(obj)) obj = obj.parent;
    const match = clickables.find((c) => c.mesh === obj);
    if (match) {
      if (match.char) {
        match.char.jumpTimer = 0.65;
        playChime(587.33 + Math.random() * 200, 0.16, 'sine');
      } else if (match.onClick) {
        match.onClick();
      }
    }
  }
});

// Scroll & Navigation Sync
let activeSceneIdx = 0;

function updateActiveUI(index) {
  if (index === activeSceneIdx) return;
  activeSceneIdx = index;
  navLinks.forEach((a, i) => a.classList.toggle('active', i === index));
  railDots.forEach((dot, i) => dot.classList.toggle('active', i === index));
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  },
  { threshold: 0.22 }
);
sections.forEach((sec) => observer.observe(sec));

function scrollToScene(index) {
  const target = sections[index];
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth' });
  navMenu.classList.remove('open');
  playChime(440 + index * 55, 0.14, 'sine');
}

navLinks.forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    scrollToScene(Number(link.dataset.scene));
  });
});

railDots.forEach((dot) => {
  dot.addEventListener('click', () => {
    scrollToScene(Number(dot.dataset.scene));
  });
});

document.querySelectorAll('.next-scene-btn').forEach((btn) => {
  btn.addEventListener('click', () => scrollToScene(Number(btn.dataset.target)));
});

replayTourBtn.addEventListener('click', () => scrollToScene(0));

// Admissions Form Submission
admissionsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('student-name').value.trim();
  const grade = document.getElementById('student-grade').value;
  welcomeNameEl.textContent = name || 'Future Scholar';
  welcomeGradeEl.textContent = grade || 'AJITH ACADEMY';
  admissionsForm.classList.add('hidden');
  formSuccess.classList.remove('hidden');
  triggerConfettiBurst();
});

celebrateAgainBtn.addEventListener('click', () => triggerConfettiBurst());

// Resize Handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================================
// Main Animation Loop
// ============================================================================
const clock = new THREE.Clock();
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // Compute normalized scroll progress across the 7 scenes (0 .. 6)
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const scrollNorm = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
  const exactScenePos = scrollNorm * (CAMERA_STOPS.length - 1);
  const idxA = Math.floor(exactScenePos);
  const idxB = Math.min(CAMERA_STOPS.length - 1, idxA + 1);
  const frac = exactScenePos - idxA;
  const smoothFrac = frac * frac * (3 - 2 * frac);

  updateActiveUI(Math.round(exactScenePos));

  desiredPos.lerpVectors(CAMERA_STOPS[idxA].pos, CAMERA_STOPS[idxB].pos, smoothFrac);
  desiredLook.lerpVectors(CAMERA_STOPS[idxA].target, CAMERA_STOPS[idxB].target, smoothFrac);

  // Mobile slight pullback for full-scene framing above bottom card
  if (window.innerWidth <= 768) {
    desiredPos.z += 4.2;
    desiredPos.y += 0.9;
  }

  // Gentle Parallax & Cinematic Drift
  const driftX = gentleMotionEnabled ? Math.sin(elapsed * 0.45) * 0.7 : 0;
  const driftY = gentleMotionEnabled ? Math.cos(elapsed * 0.35) * 0.25 : 0;
  desiredPos.x += pointerX * 1.4 + driftX;
  desiredPos.y += -pointerY * 0.65 + driftY;

  const damp = 1 - Math.exp(-4.5 * dt);
  currentCamPos.lerp(desiredPos, damp);
  currentLookAt.lerp(desiredLook, damp);

  camera.position.copy(currentCamPos);
  camera.lookAt(currentLookAt);

  // Move directional sun shadow box with active lookAt target
  sunLight.position.set(currentLookAt.x + 18, 28, currentLookAt.z + 18);
  sunLight.target.position.copy(currentLookAt);
  sunLight.target.updateMatrixWorld();

  // Animate Clouds
  for (let i = 0; i < animables.clouds.length; i++) {
    const c = animables.clouds[i];
    c.mesh.position.y = c.baseY + Math.sin(elapsed * 0.6 + c.phase) * 0.35;
    c.mesh.position.x += c.speed * dt;
    if (c.mesh.position.x > SCENE_SPACING * 6 + 60) c.mesh.position.x = -50;
  }

  // Animate Clock Hands
  if (animables.clockHands) {
    animables.clockHands.minuteHand.rotation.z = -elapsed * 0.6;
    animables.clockHands.hourHand.rotation.z = -elapsed * 0.1;
  }

  // Animate Flags
  for (let i = 0; i < animables.flags.length; i++) {
    const f = animables.flags[i];
    f.mesh.rotation.y = Math.sin(elapsed * 3.5 + f.phase) * 0.22;
  }

  // Animate Planets & Orbs
  for (let i = 0; i < animables.planets.length; i++) {
    const p = animables.planets[i];
    p.mesh.rotation.y = elapsed * 0.5 + p.phase;
    p.mesh.position.y = p.baseY + Math.sin(elapsed * 1.4 + p.phase) * 0.24;
  }

  // Animate Generic Rotators (DNA, HoloCube, Trophy)
  for (let i = 0; i < animables.rotators.length; i++) {
    const r = animables.rotators[i];
    r.mesh.rotation.y += r.speedY * dt;
    if (r.bob) {
      r.mesh.position.y = r.baseY + Math.sin(elapsed * 1.8) * 0.32;
    }
  }

  // Animate Lab Bubbles
  for (let i = 0; i < animables.bubbles.length; i++) {
    const b = animables.bubbles[i];
    const cycle = (elapsed * 0.7 + b.phase) % 1.4;
    b.mesh.position.y = b.baseY + cycle;
    const s = Math.sin((cycle / 1.4) * Math.PI);
    b.mesh.scale.setScalar(0.5 + s * 0.8);
  }

  // Animate Bouncing Soccer Ball
  if (animables.ball) {
    animables.ball.mesh.position.y = animables.ball.baseY + Math.abs(Math.sin(elapsed * 3.2)) * 1.35;
    animables.ball.mesh.rotation.x += dt * 2.2;
    animables.ball.mesh.rotation.z += dt * 1.6;
  }

  // Animate Confetti
  if (animables.confetti) {
    const { points, velocities, count, resetParticle } = animables.confetti;
    const pos = points.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const v = velocities[i];
      v.vy -= 4.2 * dt;
      let x = pos.getX(i) + v.vx * dt;
      let y = pos.getY(i) + v.vy * dt;
      let z = pos.getZ(i) + v.vz * dt;
      if (y < 0.6) {
        resetParticle(i, false);
      } else {
        pos.setXYZ(i, x, y, z);
      }
    }
    pos.needsUpdate = true;
  }

  // Animate Cartoon Characters
  for (let i = 0; i < animables.characters.length; i++) {
    const item = animables.characters[i];
    const { char, mode, phase } = item;
    const t = elapsed + phase;

    // Click jump animation
    if (char.jumpTimer > 0) {
      char.jumpTimer = Math.max(0, char.jumpTimer - dt);
      char.charPivot.position.y = Math.sin((char.jumpTimer / 0.65) * Math.PI) * 0.75;
    } else {
      char.charPivot.position.y = 0;
    }

    if (mode === 'teach') {
      char.pivots.head.rotation.y = Math.sin(t * 1.4) * 0.25;
      char.pivots.rightArm.rotation.x = -0.9 + Math.sin(t * 2.4) * 0.35;
      char.pivots.rightArm.rotation.z = -0.25 + Math.cos(t * 1.8) * 0.2;
      char.pivots.leftArm.rotation.x = -0.35 + Math.sin(t * 1.9) * 0.25;
      char.pivots.torso.position.y = 0.92 + Math.abs(Math.sin(t * 2.4)) * 0.035;
    } else if (mode === 'raiseHand') {
      char.pivots.rightArm.rotation.x = -2.45 + Math.sin(t * 3.2) * 0.16;
      char.pivots.leftArm.rotation.x = -0.5;
      char.pivots.head.rotation.y = Math.sin(t * 1.3) * 0.12;
      char.pivots.head.rotation.x = Math.sin(t * 2.2) * 0.08;
    } else if (mode === 'listen') {
      char.pivots.head.rotation.x = Math.sin(t * 1.8) * 0.09;
      char.pivots.head.rotation.y = Math.sin(t * 0.8) * 0.14;
      char.pivots.leftArm.rotation.x = -0.65;
      char.pivots.rightArm.rotation.x = -0.65 + Math.sin(t * 2.5) * 0.08;
    } else if (mode === 'type') {
      char.pivots.leftArm.rotation.x = -0.85 + Math.sin(t * 9) * 0.12;
      char.pivots.rightArm.rotation.x = -0.85 + Math.cos(t * 9) * 0.12;
      char.pivots.head.rotation.x = 0.12 + Math.sin(t * 2.1) * 0.05;
    } else if (mode === 'wave') {
      char.pivots.rightArm.rotation.z = -2.4 + Math.sin(t * 5.2) * 0.35;
      char.pivots.leftArm.rotation.z = 0.18;
      char.pivots.head.rotation.y = Math.sin(t * 1.6) * 0.18;
    } else if (mode === 'cheer') {
      char.pivots.leftArm.rotation.z = 2.45 + Math.sin(t * 4.6) * 0.25;
      char.pivots.rightArm.rotation.z = -2.45 - Math.sin(t * 4.6) * 0.25;
      char.pivots.torso.position.y = 0.92 + Math.abs(Math.sin(t * 3.5)) * 0.18;
    }
  }

  renderer.render(scene, camera);
}

animate();