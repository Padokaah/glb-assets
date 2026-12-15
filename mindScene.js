import * as THREE from 'three';

function createCardTexture(item) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = item.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = item.accent + '66';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = item.accent;
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.kicker, canvas.width / 2, 180);

  ctx.fillStyle = item.text;
  ctx.font = '900 72px sans-serif';
  ctx.fillText(item.title, canvas.width / 2, 288);

  ctx.fillStyle = item.accent;
  ctx.font = '700 26px sans-serif';
  ctx.fillText(item.subtitle, canvas.width / 2, 355);

  ctx.fillStyle = item.text + '99';
  ctx.font = '600 20px monospace';
  ctx.fillText('[ CLIQUE PARA EXPLORAR CASE ]', canvas.width / 2, 488);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMindSpace({ container, projects, onCardClick }) {
  const isMobile = () => window.innerWidth <= 760;

  // Grade de pontinhos igual à cena principal (respeita tema claro/escuro)
  const dotGrid = document.createElement('div');
  dotGrid.className = 'hud-grid-overlay';
  Object.assign(dotGrid.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '1',
    pointerEvents: 'none'
  });
  container.appendChild(dotGrid);

  const mindCanvas = document.createElement('canvas');
  mindCanvas.id = 'mind-webgl-canvas';
  Object.assign(mindCanvas.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    display: 'block',
    zIndex: '2',
    touchAction: 'none',
    cursor: 'grab'
  });
  container.appendChild(mindCanvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.55, 8.2);

  const renderer = new THREE.WebGLRenderer({
    canvas: mindCanvas,
    antialias: !isMobile(),
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = !isMobile();
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Iluminação única e limpa, projetando sombra suave no chão
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1b202c, 1.35);
  hemiLight.position.set(0, 10, 0);
  scene.add(hemiLight);

  const mainLight = new THREE.DirectionalLight(0xffffff, 1.55);
  mainLight.position.set(2.5, 7.5, 5.5);
  if (!isMobile()) {
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(1024, 1024);
    mainLight.shadow.camera.near = 1;
    mainLight.shadow.camera.far = 22;
    mainLight.shadow.camera.left = -9;
    mainLight.shadow.camera.right = 9;
    mainLight.shadow.camera.top = 5;
    mainLight.shadow.camera.bottom = -5;
    mainLight.shadow.bias = -0.0005;
  }
  scene.add(mainLight);

  // Chão receptor de sombra
  const floorY = -1.95;
  const floorGeo = new THREE.PlaneGeometry(42, 24);
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.34 });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, floorY, 0);
  floorMesh.receiveShadow = !isMobile();
  scene.add(floorMesh);

  // Sombra suave no chão embaixo de cada card (funciona bem até quando o shadowMap é desligado no mobile)
  const shadowTexture = createShadowTexture();

  // Grupo dos cards flutuantes
  const cardsGroup = new THREE.Group();
  scene.add(cardsGroup);

  const list = Array.isArray(projects) ? projects : [];
  const spacing = 3.55;
  const totalWidth = Math.max(0, (list.length - 1) * spacing);
  const cardMeshes = [];

  list.forEach((item, index) => {
    const geometry = new THREE.PlaneGeometry(3.05, 1.9);
    const material = new THREE.MeshStandardMaterial({
      map: createCardTexture(item),
      roughness: 0.42,
      metalness: 0.05
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(index * spacing - totalWidth / 2, 0.55, 0);
    if (!isMobile()) {
      mesh.castShadow = true;
    }
    mesh.userData = {
      projectId: item.id,
      baseX: mesh.position.x,
      baseY: 0.55,
      phase: index * 1.35
    };

    // Ondas de suspensão discretas abaixo de cada card
    for (let w = 0; w < 3; w++) {
      const waveGeo = new THREE.PlaneGeometry(1.55 - w * 0.28, 0.032);
      const waveMat = new THREE.MeshBasicMaterial({
        color: item.accent,
        transparent: true,
        opacity: 0.36 - w * 0.08
      });
      const wave = new THREE.Mesh(waveGeo, waveMat);
      wave.position.set(0, -1.25 - w * 0.22, 0);
      mesh.add(wave);
    }

    // Mancha de sombra suave no chão sob cada card
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.85, 1.15),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(mesh.position.x, floorY + 0.01, 0.15);
    cardsGroup.add(contactShadow);
    mesh.userData.contactShadow = contactShadow;

    cardsGroup.add(mesh);
    cardMeshes.push(mesh);
  });

  // Anel sutil na base
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(2.35, 2.44, 64),
    new THREE.MeshBasicMaterial({
      color: 0xff4d2d,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.set(0, floorY + 0.015, 0.2);
  scene.add(baseRing);

  let active = false;
  let rafId = null;
  let scrollX = 0;
  let targetScrollX = 0;
  const maxScroll = Math.max(2.5, totalWidth * 0.55);

  let isDragging = false;
  let dragMoved = false;
  let lastPointerX = 0;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let hoveredMesh = null;

  function updatePointerNDC(clientX, clientY) {
    pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  }

  mindCanvas.addEventListener('pointerdown', (e) => {
    if (!active) return;
    isDragging = true;
    dragMoved = false;
    lastPointerX = e.clientX;
    mindCanvas.style.cursor = 'grabbing';
  });

  window.addEventListener('pointermove', (e) => {
    if (!active) return;
    updatePointerNDC(e.clientX, e.clientY);

    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      if (Math.abs(dx) > 4) dragMoved = true;
      lastPointerX = e.clientX;
      targetScrollX = THREE.MathUtils.clamp(targetScrollX - dx * 0.012, -maxScroll, maxScroll);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!active) return;
    if (isDragging && !dragMoved) {
      updatePointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(cardMeshes, false);
      if (hits.length > 0 && typeof onCardClick === 'function') {
        onCardClick(hits[0].object.userData.projectId);
      }
    }
    isDragging = false;
    mindCanvas.style.cursor = hoveredMesh ? 'pointer' : 'grab';
  });

  mindCanvas.addEventListener(
    'wheel',
    (e) => {
      if (!active) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      targetScrollX = THREE.MathUtils.clamp(targetScrollX + delta * 0.006, -maxScroll, maxScroll);
    },
    { passive: false }
  );

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));
  }
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();

  function renderLoop() {
    if (!active) return;
    rafId = requestAnimationFrame(renderLoop);

    const t = clock.getElapsedTime();
    scrollX = THREE.MathUtils.lerp(scrollX, targetScrollX, 0.1);
    cardsGroup.position.x = -scrollX;

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(cardMeshes, false);
    hoveredMesh = hits.length > 0 ? hits[0].object : null;
    if (!isDragging) {
      mindCanvas.style.cursor = hoveredMesh ? 'pointer' : 'grab';
    }

    cardMeshes.forEach((mesh) => {
      const worldX = mesh.userData.baseX - scrollX;
      const isHovered = hoveredMesh === mesh;
      const floatOffset = Math.sin(t * 2.1 + mesh.userData.phase) * 0.11;

      mesh.position.y = mesh.userData.baseY + floatOffset + (isHovered ? 0.12 : 0);
      mesh.position.z = -Math.abs(worldX) * 0.14 + (isHovered ? 0.35 : 0);
      mesh.rotation.y = -worldX * 0.08;

      const targetScale = isHovered ? 1.05 : 1.0;
      mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, 1), 0.12);

      const shadow = mesh.userData.contactShadow;
      if (shadow) {
        const liftFactor = 1 - floatOffset * 0.75;
        shadow.scale.set(liftFactor, liftFactor, 1);
        shadow.material.opacity = THREE.MathUtils.clamp(0.55 - floatOffset * 0.85, 0.25, 0.65);
      }
    });

    baseRing.rotation.z = t * 0.18;

    renderer.render(scene, camera);
  }

  return {
    open() {
      if (active) return;
      active = true;
      targetScrollX = isMobile() ? -maxScroll * 0.75 : 0;
      scrollX = targetScrollX;
      onResize();
      renderLoop();
    },
    close() {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
    }
  };
}
