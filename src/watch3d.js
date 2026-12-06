/**
 * AUREVO STORE — Rodin GLB viewer for the hero watch.
 * The exported model is centered and scaled to fit the square hero stage.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = '/watch.glb';
const MODEL_MAX_SIZE = 1.45;

function applyMatteFinish(root) {
  root.traverse((object) => {
    if (!object.isMesh || !object.material) return;

    const sourceMaterials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    const materials = sourceMaterials.map((source) => {
      const material = source.clone();
      const isDial = /dial/i.test(`${object.name} ${material.name}`);

      if (!isDial) {
        if ('color' in material) material.color.set(new THREE.Color('#09090b'));
        if ('metalness' in material) material.metalness = 0.25;
        if ('roughness' in material) material.roughness = 0.68;
      }
      return material;
    });

    object.material = Array.isArray(object.material) ? materials : materials[0];
    object.castShadow = true;
    object.receiveShadow = true;
  });
}

function disposeScene(scene, environment = null, pmrem = null) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  scene.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (!object.material) return;
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) textures.add(value);
      }
    }
  });

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
  environment?.dispose();
  pmrem?.dispose();
}

export async function initWatch3D(container) {
  if (!container) throw new Error('3D container missing');
  container.setAttribute('aria-busy', 'true');

  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  const watchGroup = gltf.scene;

  // Center the full exported model at the scene origin, then scale it to fit.
  watchGroup.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(watchGroup);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  watchGroup.position.sub(center);
  const largestDimension = Math.max(size.x, size.y, size.z, 0.0001);
  watchGroup.scale.multiplyScalar(MODEL_MAX_SIZE / largestDimension);
  applyMatteFinish(watchGroup);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'pan-y';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0.25, 0.1, 3.05);
  scene.add(camera);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = environment;
  scene.environmentIntensity = 0.2;

  const ambient = new THREE.AmbientLight(0xffffff, 0.9);
  const leftRim = new THREE.DirectionalLight(0xdbeafe, 1.2);
  leftRim.position.set(-3.5, 1.5, -2.0);
  const rightRim = new THREE.DirectionalLight(0xffffff, 1.2);
  rightRim.position.set(3.2, -1.2, -2.2);
  const frontFill = new THREE.PointLight(0xffffff, 0.8, 10);
  frontFill.position.set(0, 0.4, 2.8);
  scene.add(ambient, leftRim, rightRim, frontFill, watchGroup);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = !prefersReduced;
  controls.autoRotateSpeed = 0.8;
  controls.update();
  // OrbitControls defaults touch gestures to `none`; allow vertical page scroll.
  renderer.domElement.style.touchAction = 'pan-y';

  let idleTimer = 0;
  const pauseAutoRotate = () => {
    controls.autoRotate = false;
    window.clearTimeout(idleTimer);
  };
  controls.addEventListener('start', pauseAutoRotate);
  controls.addEventListener('end', () => {
    window.clearTimeout(idleTimer);
    if (prefersReduced) return;
    idleTimer = window.setTimeout(() => {
      controls.autoRotate = true;
    }, 2400);
  });

  function resize() {
    const width = Math.max(1, container.clientWidth || 520);
    const height = Math.max(1, container.clientHeight || width);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(container);
  resize();
  window.requestAnimationFrame(resize);

  let inView = true;
  let disposed = false;
  const viewObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) inView = entry.isIntersecting;
    }, { threshold: 0.02 })
    : null;
  viewObserver?.observe(container);

  renderer.setAnimationLoop(() => {
    if (disposed || !inView || document.hidden) return;
    controls.update();
    renderer.render(scene, camera);
  });

  function dispose() {
    disposed = true;
    window.clearTimeout(idleTimer);
    resizeObserver?.disconnect();
    viewObserver?.disconnect();
    controls.dispose();
    renderer.setAnimationLoop(null);
    disposeScene(scene, environment, pmrem);
    renderer.dispose();
    renderer.domElement.remove();
  }

  container.setAttribute('aria-busy', 'false');
  return { dispose, renderer, scene, camera, controls, watch: watchGroup };
}
