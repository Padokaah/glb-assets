import * as THREE from 'three';

const MIND_PROJECTS = [
  {
    id: 'mega-vino',
    kicker: 'PERFORMANCE & CONTEÚDO VISUAL',
    title: 'MEGA VINO',
    subtitle: 'WINE STORE',
    bg: '#130d0f',
    accent: '#c8a97e',
    text: '#f5efe6'
  },
  {
    id: 'aeon',
    kicker: 'ESTRATÉGIA B2B & CONVERSÃO',
    title: 'aeon',
    subtitle: 'PRIVATE LABEL',
    bg: '#1c1917',
    accent: '#ff6a00',
    text: '#ff6a00'
  },
  {
    id: 'sanffer',
    kicker: 'SOCIAL MEDIA & META ADS',
    title: 'SANFFER',
    subtitle: 'MODA & POSICIONAMENTO',
    bg: '#f4efe8',
    accent: '#e11d2e',
    text: '#141414'
  },
  {
    id: 'cards-of-paradise',
    kicker: 'SOCIAL MEDIA & PERFORMANCE',
    title: 'CARDS OF PARADISE',
    subtitle: 'MULTIVERSO DOS TCGS',
    bg: '#1c1836',
    accent: '#9d7bff',
    text: '#f3f0ff'
  }
];

function createCardTexture(item) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');

  // Fundo
  ctx.fillStyle = item.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Borda sutil
  ctx.strokeStyle = item.accent + '55';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Kicker superior
  ctx.fillStyle = item.accent;
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.kicker, canvas.width / 2, 185);

  // Título principal
  ctx.fillStyle = item.text;
  ctx.font = '900 74px sans-serif';
  ctx.fillText(item.title, canvas.width / 2, 290);

  // Subtítulo
  ctx.fillStyle = item.accent;
  ctx.font = '700 26px sans-serif';
  ctx.fillText(item.subtitle, canvas.width / 2, 355);

  // Rodapé de ação
  ctx.fillStyle = item.text + '99';
  ctx.font = '600 20px monospace';
  ctx.fillText('[ CLIQUE PARA EXPLORAR CASE ]', canvas.width / 2, 485);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createMindSpace({ container, onCardClick }) {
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

  // Iluminação
  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
  keyLight.position.set(3, 5, 6);
  scene.add(keyLight);

  // Grupo dos 4 cards flutuantes
  const cardsGroup = new THREE.Group();
  scene.add(cardsGroup);

  const spacing = 3.55;
  const totalWidth = (MIND_PROJECTS.length - 1) * spacing;
  const cardMeshes = [];

  MIND_PROJECTS.forEach((item, index) => {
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

    // Ondas de suspensão abaixo de cada card (como no rascunho)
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

  // Anel / Vórtice na base
  const vortexGroup = new THREE.Group();
  vortexGroup.position.set(0, -1.85, -0.3);
  vortexGroup.rotation.x = -Math.PI / 2.35;
  scene.add(vortexGroup);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 2.62, 64),
    new THREE.MeshBasicMaterial({ color: 0xff4d2d, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.56, 64),
    new THREE.MeshBasicMaterial({ color: 0x4f8cff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  vortexGroup.add(outerRing, innerRing);

  // Estado de scroll horizontal + raycaster para clique
  let active = false;
  let rafId = null;
  let scrollX = 0;
  let targetScrollX = 0;
  const maxScroll = totalWidth * 0.55;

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
  }
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();

  function renderLoop() {
    if (!active) return;
    rafId = requestAnimationFrame(renderLoop);

    const t = clock.getElapsedTime();
    scrollX = THREE.MathUtils.lerp(scrollX, targetScrollX, 0.1);
    cardsGroup.position.x = -scrollX;

    // Hover detection
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(cardMeshes, false);
    hoveredMesh = hits.length > 0 ? hits[0].object : null;
    if (!isDragging) {
      mindCanvas.style.cursor = hoveredMesh ? 'pointer' : 'grab';
    }

    // Flutuação individual e leve curvatura em arco ao rolar
    cardMeshes.forEach((mesh) => {
      const worldX = mesh.userData.baseX - scrollX;
      const isHovered = hoveredMesh === mesh;

      mesh.position.y = mesh.userData.baseY + Math.sin(t * 2.1 + mesh.userData.phase) * 0.11 + (isHovered ? 0.12 : 0);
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