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

export function createMindSpace({ container, projects, onCardClick }) {
  const isMobile = () => window.innerWidth <= 760;

  const mindCanvas = document.createElement('canvas');
  mindCanvas.id = 'mind-webgl-canvas';
  Object.assign(mindCanvas.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    display: 'block',
    zIndex: '1',
    touchAction: 'none',
    cursor: 'grab'
  });
  container.prepend(mindCanvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.35, 7.6);

  const renderer = new THREE.WebGLRenderer({
    canvas: mindCanvas,
    antialias: !isMobile(),
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));

  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
  keyLight.position.set(3, 5, 6);
  scene.add(keyLight);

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
      roughness: 0.38,
      metalness: 0.08
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(index * spacing - totalWidth / 2, 0.55, 0);
    mesh.userData = {
      projectId: item.id,
      baseX: mesh.position.x,
      baseY: 0.55,
      phase: index * 1.35
    };

    // Ondas de suspensão abaixo de cada card
    for (let w = 0; w < 3; w++) {
      const waveGeo = new THREE.PlaneGeometry(1.55 - w * 0.28, 0.035);
      const waveMat = new THREE.MeshBasicMaterial({
        color: item.accent,
        transparent: true,
        opacity: 0.42 - w * 0.1
      });
      const wave = new THREE.Mesh(waveGeo, waveMat);
      wave.position.set(0, -1.25 - w * 0.22, 0);
      mesh.add(wave);
    }

    cardsGroup.add(mesh);
    cardMeshes.push(mesh);
  });

  // Anéis / vórtice na base
  const vortexGroup = new THREE.Group();
  vortexGroup.position.set(0, -1.85, -0.3);
  vortexGroup.rotation.x = -Math.PI / 2.35;
  scene.add(vortexGroup);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 2.62, 64),
    new THREE.MeshBasicMaterial({
      color: 0xff4d2d,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    })
  );
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.56, 64),
    new THREE.MeshBasicMaterial({
      color: 0x4f8cff,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    })
  );
  vortexGroup.add(outerRing, innerRing);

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

      mesh.position.y =
        mesh.userData.baseY +
        Math.sin(t * 2.1 + mesh.userData.phase) * 0.11 +
        (isHovered ? 0.12 : 0);
      mesh.position.z = -Math.abs(worldX) * 0.14 + (isHovered ? 0.35 : 0);
      mesh.rotation.y = -worldX * 0.08;

      const targetScale = isHovered ? 1.05 : 1.0;
      mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, 1), 0.12);
    });

    outerRing.rotation.z = t * 0.25;
    innerRing.rotation.z = -t * 0.4;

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
