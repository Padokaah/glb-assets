import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PORTFOLIO_CONFIG } from './config.js';

const isMobileViewport = () => window.innerWidth <= 760;

// Elementos do DOM
const canvas = document.querySelector('#webgl-canvas');
const fileInput = document.querySelector('#file-input');
const modelNameEl = document.querySelector('#model-name');
const zoomIndicator = document.querySelector('#zoom-indicator');
const btnReset = document.querySelector('#btn-reset');

const btnThemeLight = document.querySelector('#btn-theme-light');
const btnThemeDark = document.querySelector('#btn-theme-dark');

const drawerBackdrop = document.querySelector('#drawer-backdrop');
const sectionDrawer = document.querySelector('#section-drawer');
const drawerKicker = document.querySelector('#drawer-kicker');
const drawerTitle = document.querySelector('#drawer-title');
const drawerBody = document.querySelector('#drawer-body');
const drawerClose = document.querySelector('#drawer-close');

const mindFlash = document.querySelector('#mind-flash');
const mindProjectsPage = document.querySelector('#mind-projects-page');
const mindProjectsGrid = document.querySelector('#mind-projects-grid');
const btnExitMind = document.querySelector('#btn-exit-mind');

// Popula cabeçalho e grade de projetos a partir de config.js
document.querySelector('#brand-title').textContent = PORTFOLIO_CONFIG.title;
document.querySelector('#brand-subtitle').textContent = PORTFOLIO_CONFIG.subtitle;

if (mindProjectsGrid && PORTFOLIO_CONFIG.projects) {
  mindProjectsGrid.innerHTML = PORTFOLIO_CONFIG.projects
    .map(
      (proj) => `
      <article class="project-card">
        <div class="project-thumb">${proj.kicker}</div>
        <div class="project-content">
          <h3>${proj.title}</h3>
          <p>${proj.description}</p>
          <a class="project-link" href="${proj.url}" target="_blank" rel="noopener">${proj.linkLabel}</a>
        </div>
      </article>
    `
    )
    .join('');
}

let mindTransitionMode = 'idle'; // 'idle' | 'entering' | 'inside' | 'exiting'
const headAnchor = new THREE.Vector3(0, 2.2, 0);

// Cena, Câmera e Renderizador (com otimização mobile)
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.05,
  250
);

const mobileInit = isMobileViewport();
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !mobileInit,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobileInit ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = !mobileInit;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Iluminação de estúdio com rimLight reativa
scene.add(new THREE.AmbientLight(0xffffff, 0.85));

const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(4, 7, 5);
if (!mobileInit) {
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
}
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x4f8cff, 1.9);
rimLight.position.set(-5, 4, -4);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xffb085, 0.65);
fillLight.position.set(-3, 2, 4);
scene.add(fillLight);

const targetRimColor = new THREE.Color(0x4f8cff);

function applyTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
  btnThemeLight.classList.toggle('active', isLight);
  btnThemeDark.classList.toggle('active', !isLight);

  const hexColor = isLight ? 0xe9ecf1 : 0x0c0f15;
  scene.background = new THREE.Color(hexColor);
  scene.fog = new THREE.FogExp2(hexColor, 0.035);
}

btnThemeLight.addEventListener('click', () => applyTheme('light'));
btnThemeDark.addEventListener('click', () => applyTheme('dark'));
applyTheme('dark');

// Estado cinematográfico da câmera
const cameraState = {
  currentDistance: 6.0,
  targetDistance: 6.0,
  currentHeight: 1.5,
  targetHeight: 1.5,
  minHeight: 0.15,
  maxHeight: 4.5,
  currentOrbitYaw: 0,
  targetOrbitYaw: 0,
  currentLookAt: new THREE.Vector3(0, 1.35, 0),
  targetLookAt: new THREE.Vector3(0, 1.35, 0),
  minZoom: 0.8,
  maxZoom: 12.0
};

// Estado vivo do boneco
const characterState = {
  isDragging: false,
  lastX: 0,
  lastY: 0,
  targetYaw: 0,
  currentYaw: 0,
  yawVelocity: 0,
  glanceYaw: 0,
  currentGlanceYaw: 0,
  bouncePhase: 0,
  bounceIntensity: 0
};

function triggerCharacterBounce(strength = 1.0) {
  characterState.bouncePhase = 0;
  characterState.bounceIntensity = strength;
}

// Vistas cinematográficas assimétricas
let computedViews = {
  overview: {
    id: 'overview',
    target: new THREE.Vector3(0, 1.35, 0),
    distance: 6.0,
    heightOffset: 1.5,
    orbitYaw: 0,
    modelYaw: 0,
    rimHex: 0x4f8cff
  },
  sobre: {
    id: 'sobre',
    target: new THREE.Vector3(0.42, 2.05, 0),
    distance: 2.15,
    heightOffset: 1.95,
    orbitYaw: -0.14,
    modelYaw: 0.08,
    rimHex: 0xff6b3d
  },
  processo: {
    id: 'processo',
    target: new THREE.Vector3(0.45, 1.55, 0),
    distance: 2.35,
    heightOffset: 1.58,
    orbitYaw: 0.14,
    modelYaw: -0.08,
    rimHex: 0x38bdf8
  },
  projetos: {
    id: 'projetos',
    target: new THREE.Vector3(0.50, 1.25, 0),
    distance: 3.1,
    heightOffset: 1.25,
    orbitYaw: -0.16,
    modelYaw: 0.10,
    rimHex: 0xa855f7
  },
  contato: {
    id: 'contato',
    target: new THREE.Vector3(0.42, 1.65, 0),
    distance: 2.5,
    heightOffset: 1.68,
    orbitYaw: 0,
    modelYaw: 0,
    rimHex: 0x10b981
  }
};

function recalibrateViewsFromModel(box) {
  const minY = box.min.y;
  const maxY = box.max.y;
  const height = Math.max(maxY - minY, 0.5);
  const centerX = (box.min.x + box.max.x) * 0.5;
  const centerZ = (box.min.z + box.max.z) * 0.5;
  const isDesktop = !isMobileViewport();
  const frameOffsetX = isDesktop ? height * 0.22 : 0;
  const mobileDistBoost = isDesktop ? 1.0 : 1.18;

  headAnchor.set(centerX, minY + height * 0.84, centerZ);

  cameraState.minZoom = Math.max(height * 0.35, 0.5);
  cameraState.maxZoom = Math.max(height * 3.8, 8.0);
  cameraState.minHeight = minY + height * 0.08;
  cameraState.maxHeight = maxY + height * 0.65;

  computedViews = {
    overview: {
      id: 'overview',
      target: new THREE.Vector3(centerX, minY + height * 0.5, centerZ),
      distance: height * 2.15 * mobileDistBoost,
      heightOffset: minY + height * 0.55,
      orbitYaw: 0,
      modelYaw: 0,
      rimHex: 0x4f8cff
    },
    sobre: {
      id: 'sobre',
      target: new THREE.Vector3(centerX + frameOffsetX, minY + height * 0.80, centerZ),
      distance: height * 0.82 * mobileDistBoost,
      heightOffset: minY + height * 0.78,
      orbitYaw: -0.14,
      modelYaw: 0.08,
      rimHex: 0xff6b3d
    },
    processo: {
      id: 'processo',
      target: new THREE.Vector3(centerX + frameOffsetX, minY + height * 0.58, centerZ),
      distance: height * 0.92 * mobileDistBoost,
      heightOffset: minY + height * 0.60,
      orbitYaw: 0.14,
      modelYaw: -0.08,
      rimHex: 0x38bdf8
    },
    projetos: {
      id: 'projetos',
      target: new THREE.Vector3(centerX + frameOffsetX, minY + height * 0.48, centerZ),
      distance: height * 1.25 * mobileDistBoost,
      heightOffset: minY + height * 0.46,
      orbitYaw: -0.16,
      modelYaw: 0.10,
      rimHex: 0xa855f7
    },
    contato: {
      id: 'contato',
      target: new THREE.Vector3(centerX + frameOffsetX, minY + height * 0.65, centerZ),
      distance: height * 0.98 * mobileDistBoost,
      heightOffset: minY + height * 0.66,
      orbitYaw: 0,
      modelYaw: 0,
      rimHex: 0x10b981
    }
  };
}

let activeViewId = 'overview';

function setCameraView(viewId, resetRotation = false) {
  const view = computedViews[viewId] || computedViews.overview;
  activeViewId = view.id;

  cameraState.targetDistance = view.distance;
  cameraState.targetHeight = view.heightOffset;
  cameraState.targetOrbitYaw = view.orbitYaw;
  cameraState.targetLookAt.copy(view.target);
  targetRimColor.setHex(view.rimHex);

  if (resetRotation) {
    characterState.targetYaw = 0;
    characterState.yawVelocity = 0;
  } else if (view.modelYaw !== null) {
    characterState.targetYaw = view.modelYaw;
    characterState.yawVelocity = 0;
  }

  document.querySelectorAll('.hud-card, .mobile-nav-btn').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === activeViewId);
  });
}

function openSectionDrawer(viewKey) {
  const data = PORTFOLIO_CONFIG.sections[viewKey];
  if (!data) return;

  drawerKicker.textContent = data.kicker;
  drawerTitle.textContent = data.title;
  drawerBody.innerHTML = data.html;

  document.body.classList.add('drawer-open');
  drawerBackdrop.classList.add('open');
  sectionDrawer.classList.add('open');
  sectionDrawer.setAttribute('aria-hidden', 'false');
}

function closeSectionDrawer(resetView = true) {
  document.body.classList.remove('drawer-open');
  drawerBackdrop.classList.remove('open');
  sectionDrawer.classList.remove('open');
  sectionDrawer.setAttribute('aria-hidden', 'true');
  if (resetView && mindTransitionMode === 'idle') {
    triggerCharacterBounce(0.6);
    setCameraView('overview');
  }
}

function enterMindProjects() {
  if (mindTransitionMode !== 'idle') return;
  closeSectionDrawer(false);
  mindTransitionMode = 'entering';

  characterState.targetYaw = 0;
  characterState.yawVelocity = 0;
  characterState.glanceYaw = 0;

  cameraState.targetLookAt.copy(headAnchor);
  cameraState.targetHeight = headAnchor.y;
  cameraState.targetOrbitYaw = 0;
  cameraState.targetDistance = 0.02;
}

function exitMindProjects() {
  if (mindTransitionMode !== 'inside') return;
  mindTransitionMode = 'exiting';
  mindProjectsPage.classList.remove('open');
  mindProjectsPage.setAttribute('aria-hidden', 'true');
  mindFlash.classList.add('active');

  setTimeout(() => {
    mindFlash.classList.remove('active');
    setCameraView('overview', true);
    triggerCharacterBounce(0.9);
    mindTransitionMode = 'idle';
  }, 260);
}

btnExitMind.addEventListener('click', exitMindProjects);

function handleSectionTrigger(viewKey) {
  characterState.glanceYaw = 0;

  if (viewKey === 'projetos') {
    enterMindProjects();
    return;
  }

  const isSameOpen = activeViewId === viewKey && sectionDrawer.classList.contains('open');
  if (isSameOpen) {
    closeSectionDrawer(true);
  } else {
    triggerCharacterBounce(1.0);
    setCameraView(viewKey);
    openSectionDrawer(viewKey);
  }
}

document.querySelectorAll('.hud-card').forEach((card) => {
  const glanceAngle = parseFloat(card.dataset.glance || '0');

  card.addEventListener('mouseenter', () => {
    if (!sectionDrawer.classList.contains('open') && mindTransitionMode === 'idle') {
      characterState.glanceYaw = glanceAngle * 0.35;
    }
  });

  card.addEventListener('mouseleave', () => {
    characterState.glanceYaw = 0;
  });

  card.addEventListener('click', () => handleSectionTrigger(card.dataset.view));
});

document.querySelectorAll('.mobile-nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => handleSectionTrigger(btn.dataset.view));
});

drawerClose.addEventListener('click', () => closeSectionDrawer(true));
drawerBackdrop.addEventListener('click', () => closeSectionDrawer(true));

// Carregador GLB com suporte a Meshopt
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const modelRoot = new THREE.Group();
const modelTilt = new THREE.Group();
const modelSpin = new THREE.Group();
modelRoot.add(modelTilt);
modelTilt.add(modelSpin);
scene.add(modelRoot);

let currentModel = null;

function disposeObject3D(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        if (!mat) return;
        Object.values(mat).forEach((val) => {
          if (val && val.isTexture) val.dispose();
        });
        mat.dispose();
      });
    }
  });
}

function setBadgeLabel(text) {
  modelNameEl.innerHTML = `<span class="pill-dot"></span><span>${text}</span>`;
}

function applyLoadedGLTF(gltf) {
  if (currentModel) {
    modelSpin.remove(currentModel);
    disposeObject3D(currentModel);
  }

  const model = gltf.scene;
  currentModel = model;

  const rawBox = new THREE.Box3().setFromObject(model);
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const rawSize = rawBox.getSize(new THREE.Vector3());

  model.position.x -= rawCenter.x;
  model.position.y -= rawBox.min.y;
  model.position.z -= rawCenter.z;

  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
  if (maxDim > 0) {
    model.scale.setScalar(3.0 / maxDim);
  }

  model.rotation.y = PORTFOLIO_CONFIG.modelBaseYaw;

  const allowShadows = !isMobileViewport();
  model.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = allowShadows;
      child.receiveShadow = allowShadows;
    }
  });

  modelSpin.add(model);
  modelSpin.rotation.y = 0;
  characterState.targetYaw = 0;
  characterState.currentYaw = 0;
  characterState.yawVelocity = 0;
  modelRoot.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(modelRoot);
  recalibrateViewsFromModel(finalBox);

  const ov = computedViews.overview;
  cameraState.currentDistance = ov.distance;
  cameraState.targetDistance = ov.distance;
  cameraState.currentHeight = ov.heightOffset;
  cameraState.targetHeight = ov.heightOffset;
  cameraState.currentOrbitYaw = 0;
  cameraState.targetOrbitYaw = 0;
  cameraState.currentLookAt.copy(ov.target);
  cameraState.targetLookAt.copy(ov.target);

  mindTransitionMode = 'idle';
  mindProjectsPage.classList.remove('open');
  mindProjectsPage.setAttribute('aria-hidden', 'true');
  closeSectionDrawer(false);
  setCameraView('overview', true);
  triggerCharacterBounce(1.15);
  setBadgeLabel(PORTFOLIO_CONFIG.badgeLabel);
}

function loadGLBFromURL(url) {
  if (!url) return;

  setBadgeLabel('CARREGANDO 3D...');

  gltfLoader.load(
    url,
    (gltf) => {
      applyLoadedGLTF(gltf);
    },
    (xhr) => {
      if (xhr.total > 0) {
        const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
        setBadgeLabel(`CARREGANDO ${pct}%`);
      }
    },
    (err) => {
      console.error('Erro ao carregar GLB via URL:', err);
      setBadgeLabel('ERRO NO .GLB');
    }
  );
}

function loadGLBFile(file) {
  if (!file) return;

  setBadgeLabel(`LENDO ${file.name}...`);

  const reader = new FileReader();
  reader.onload = (e) => {
    gltfLoader.parse(
      e.target.result,
      '',
      (gltf) => {
        applyLoadedGLTF(gltf);
      },
      (err) => {
        console.error('Erro ao ler GLB:', err);
        setBadgeLabel('ERRO NO .GLB');
      }
    );
  };

  reader.onerror = () => {
    console.error('Erro de leitura com FileReader:', reader.error);
    setBadgeLabel('ERRO DE LEITURA');
  };

  reader.readAsArrayBuffer(file);
}

document.querySelector('#btn-upload-top').addEventListener('click', () => fileInput.click());
btnReset.addEventListener('click', () => {
  if (mindTransitionMode === 'inside') {
    exitMindProjects();
  } else {
    closeSectionDrawer(true);
  }
});

fileInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) {
    loadGLBFile(e.target.files[0]);
    e.target.value = '';
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (mindTransitionMode === 'inside') {
      exitMindProjects();
    } else {
      closeSectionDrawer(true);
    }
  }
});

// Interação (Arrastar 360°, Duplo clique/toque, Pinça Zoom, Scroll Zoom, Parallax)
const pointer = {
  x: 0,
  y: 0,
  targetX: 0,
  targetY: 0
};

let isPinching = false;
let initialPinchDist = 0;
let initialPinchZoom = 0;

function getTouchDistance(t1, t2) {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

canvas.addEventListener(
  'touchstart',
  (e) => {
    if (mindTransitionMode !== 'idle') return;
    if (e.touches.length === 2) {
      isPinching = true;
      characterState.isDragging = false;
      initialPinchDist = getTouchDistance(e.touches[0], e.touches[1]);
      initialPinchZoom = cameraState.targetDistance;
    }
  },
  { passive: true }
);

canvas.addEventListener(
  'touchmove',
  (e) => {
    if (mindTransitionMode !== 'idle') return;
    if (isPinching && e.touches.length === 2 && initialPinchDist > 0) {
      const currentDist = getTouchDistance(e.touches[0], e.touches[1]);
      const ratio = initialPinchDist / currentDist;
      cameraState.targetDistance = THREE.MathUtils.clamp(
        initialPinchZoom * ratio,
        cameraState.minZoom,
        cameraState.maxZoom
      );
    }
  },
  { passive: true }
);

canvas.addEventListener(
  'touchend',
  (e) => {
    if (e.touches.length < 2) {
      isPinching = false;
    }
  },
  { passive: true }
);

function handlePointerMove(clientX, clientY) {
  if (isPinching) return;
  pointer.targetX = (clientX / window.innerWidth) * 2 - 1;
  pointer.targetY = -(clientY / window.innerHeight) * 2 + 1;

  if (!characterState.isDragging || mindTransitionMode !== 'idle') return;

  const deltaX = clientX - characterState.lastX;
  const deltaY = clientY - characterState.lastY;
  characterState.lastX = clientX;
  characterState.lastY = clientY;

  const yawDelta = deltaX * 0.009;
  characterState.targetYaw += yawDelta;
  characterState.yawVelocity = yawDelta;

  cameraState.targetHeight = THREE.MathUtils.clamp(
    cameraState.targetHeight + deltaY * 0.005,
    cameraState.minHeight,
    cameraState.maxHeight
  );
}

canvas.addEventListener('pointerdown', (e) => {
  if (mindTransitionMode !== 'idle' || isPinching) return;
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  characterState.isDragging = true;
  characterState.lastX = e.clientX;
  characterState.lastY = e.clientY;
  characterState.yawVelocity = 0;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('grabbing');
});

canvas.addEventListener('dblclick', () => {
  if (mindTransitionMode === 'idle') triggerCharacterBounce(1.25);
});

canvas.addEventListener('pointermove', (e) => {
  handlePointerMove(e.clientX, e.clientY);
});

function stopDragging(pointerId) {
  if (!characterState.isDragging) return;
  characterState.isDragging = false;
  canvas.classList.remove('grabbing');
  if (pointerId !== undefined && canvas.hasPointerCapture(pointerId)) {
    canvas.releasePointerCapture(pointerId);
  }
}

canvas.addEventListener('pointerup', (e) => stopDragging(e.pointerId));
canvas.addEventListener('pointercancel', (e) => stopDragging(e.pointerId));

window.addEventListener(
  'pointermove',
  (e) => {
    if (!characterState.isDragging) handlePointerMove(e.clientX, e.clientY);
  },
  { passive: true }
);

const mindGridEl = document.querySelector('#mind-projects-grid');
if (mindGridEl) {
  mindGridEl.addEventListener(
    'wheel',
    (event) => {
      if (mindTransitionMode !== 'inside') return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        mindGridEl.scrollLeft += event.deltaY;
        event.preventDefault();
      }
    },
    { passive: false }
  );
}

window.addEventListener(
  'wheel',
  (event) => {
    if (mindTransitionMode !== 'idle') return;
    cameraState.targetDistance += event.deltaY * 0.003;
    cameraState.targetDistance = THREE.MathUtils.clamp(
      cameraState.targetDistance,
      cameraState.minZoom,
      cameraState.maxZoom
    );
  },
  { passive: true }
);

window.addEventListener('resize', () => {
  const mobile = isMobileViewport();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));

  if (currentModel) {
    const box = new THREE.Box3().setFromObject(modelRoot);
    recalibrateViewsFromModel(box);
  }
});

// Loop de animação
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (!characterState.isDragging && Math.abs(characterState.yawVelocity) > 0.00005) {
    characterState.targetYaw += characterState.yawVelocity;
    characterState.yawVelocity *= 0.92;
  }

  const lerpSpeed = mindTransitionMode === 'entering' ? 0.095 : 0.075;
  cameraState.currentDistance = THREE.MathUtils.lerp(cameraState.currentDistance, cameraState.targetDistance, lerpSpeed);
  cameraState.currentHeight = THREE.MathUtils.lerp(cameraState.currentHeight, cameraState.targetHeight, lerpSpeed);
  cameraState.currentOrbitYaw = THREE.MathUtils.lerp(cameraState.currentOrbitYaw, cameraState.targetOrbitYaw, lerpSpeed);
  cameraState.currentLookAt.lerp(cameraState.targetLookAt, 0.085);

  rimLight.color.lerp(targetRimColor, 0.07);

  pointer.x = THREE.MathUtils.lerp(pointer.x, pointer.targetX, 0.08);
  pointer.y = THREE.MathUtils.lerp(pointer.y, pointer.targetY, 0.08);

  const isMobile = isMobileViewport();
  const parallaxScale = mindTransitionMode === 'idle' && !isMobile ? 1 : 0;
  const totalOrbitAngle = cameraState.currentOrbitYaw + pointer.x * 0.22 * parallaxScale;
  camera.position.x = cameraState.currentLookAt.x + Math.sin(totalOrbitAngle) * cameraState.currentDistance;
  camera.position.z = cameraState.currentLookAt.z + Math.cos(totalOrbitAngle) * cameraState.currentDistance;
  camera.position.y = cameraState.currentHeight + pointer.y * 0.16 * parallaxScale;
  camera.lookAt(cameraState.currentLookAt);

  // Efeito Dolly-Zoom
  const targetFov = mindTransitionMode === 'entering' ? 84 : 38;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.09);
    camera.updateProjectionMatrix();
  }

  // Gatilho ao atravessar a cabeça do boneco
  if (mindTransitionMode === 'entering' && cameraState.currentDistance < 0.22) {
    mindFlash.classList.add('active');
    if (cameraState.currentDistance < 0.11) {
      mindTransitionMode = 'inside';
      mindProjectsPage.classList.add('open');
      mindProjectsPage.setAttribute('aria-hidden', 'false');
      setTimeout(() => mindFlash.classList.remove('active'), 280);
    }
  }

  // Respiração sutil sem inclinar o corpo
  const idleBreathY = Math.sin(elapsed * 2.0) * 0.008;
  const idleSwayY = Math.sin(elapsed * 1.1) * 0.015 * (mindTransitionMode === 'idle' ? 1 : 0);

  let bounceOffsetY = 0;
  let squashScaleY = 1;
  let squashScaleXZ = 1;

  if (characterState.bounceIntensity > 0.001) {
    characterState.bouncePhase += dt * 11.5;
    const decay = Math.exp(-characterState.bouncePhase * 0.55) * characterState.bounceIntensity;
    const wave = Math.sin(characterState.bouncePhase);

    bounceOffsetY = Math.max(0, wave) * 0.06 * decay;
    const squash = -wave * 0.03 * decay;
    squashScaleY = 1 + squash;
    squashScaleXZ = 1 - squash * 0.5;

    if (decay < 0.005) characterState.bounceIntensity = 0;
  }

  characterState.currentYaw = THREE.MathUtils.lerp(characterState.currentYaw, characterState.targetYaw, 0.12);
  characterState.currentGlanceYaw = THREE.MathUtils.lerp(characterState.currentGlanceYaw, characterState.glanceYaw, 0.12);

  modelRoot.position.y = idleBreathY + bounceOffsetY;
  modelRoot.scale.set(squashScaleXZ, squashScaleY, squashScaleXZ);

  modelTilt.rotation.z = 0;
  modelTilt.rotation.x = 0;

  modelSpin.rotation.y =
    characterState.currentYaw +
    characterState.currentGlanceYaw +
    idleSwayY +
    pointer.x * 0.06 * parallaxScale;

  const zoomPercent = Math.round(
    THREE.MathUtils.mapLinear(cameraState.currentDistance, cameraState.maxZoom, cameraState.minZoom, 75, 220)
  );
  zoomIndicator.textContent = isMobile
    ? `ZOOM ${zoomPercent}% — ARRASTE • PINÇA • TOQUE DUPLO`
    : `ZOOM ${zoomPercent}% — ARRASTE PARA GIRAR • DUPLO CLIQUE PARA REAGIR`;

  renderer.render(scene, camera);
}

animate();
loadGLBFromURL(PORTFOLIO_CONFIG.glbUrl);
