import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { disposeScene, easeOutBounce, makeEnvironment, makeRenderer, prefersReducedMotion, runWhileVisible } from './common';

// Each voxel is 250 tokens of context the model reads before it can act. Piles drop in when scrolled into view.

export interface Pile {
  key: string;
  label: string;
  tokens: number;
  color: string;
  note: string;
}

const UNIT = 250;
const SIZE = 0.46;
const STEP = 0.5;

export default function TokenScene({ piles }: { piles: Pile[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const reduced = prefersReducedMotion();
    const renderer = makeRenderer(canvas, { alpha: true, maxDpr: 2 });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const labels = new CSS2DRenderer();
    labels.domElement.className = 'scene-labels';
    wrap.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    scene.environment = makeEnvironment(renderer);
    scene.environmentIntensity = 0.7;
    scene.add(new THREE.HemisphereLight('#ffffff', '#cfd8e3', 1.0));
    const sun = new THREE.DirectionalLight('#ffffff', 2.0);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -4 });
    scene.add(sun);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -SIZE / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(40, 80, '#cfd6de', '#dde3e9');
    grid.position.y = -SIZE / 2 + 0.001;
    scene.add(grid);

    type Block = { home: THREE.Vector3; delay: number; pile: number };
    const blocks: Block[] = [];
    const spacing = 4.2;
    piles.forEach((pile, p) => {
      const count = Math.ceil(pile.tokens / UNIT);
      const cx = (p - (piles.length - 1) / 2) * spacing;
      for (let i = 0; i < count; i++) {
        const layer = Math.floor(i / 9);
        const slot = i % 9;
        const home = new THREE.Vector3(cx + ((slot % 3) - 1) * STEP, layer * STEP, (Math.floor(slot / 3) - 1) * STEP);
        blocks.push({ home, delay: p * 0.15 + i * 0.028, pile: p });
      }
      const height = Math.ceil(count / 9) * STEP;
      const el = document.createElement('div');
      el.className = 'scene-label scene-label--pile';
      el.style.setProperty('--c', pile.color);
      el.innerHTML = `<b>${pile.tokens.toLocaleString('en-US')}</b><span>${pile.label}</span>`;
      const label = new CSS2DObject(el);
      label.position.set(cx, height + 1.0, 0);
      scene.add(label);
    });

    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SIZE, SIZE, SIZE), new THREE.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2 }), blocks.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const shade = new THREE.Color();
    blocks.forEach((block, i) => {
      shade.set(piles[block.pile].color).offsetHSL(0, 0, ((i * 7919) % 11) / 110 - 0.04);
      mesh.setColorAt(i, shade);
    });
    scene.add(mesh);

    const camera = new THREE.OrthographicCamera(-10, 10, 5, -5, 0.1, 100);
    camera.position.set(-9, 11, 16);
    camera.lookAt(0, 2.2, 0);
    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      labels.setSize(width, height);
      const aspect = width / height;
      const view = Math.max(9.5, 15.5 / aspect);
      camera.left = (-view * aspect) / 2;
      camera.right = (view * aspect) / 2;
      camera.top = view / 2;
      camera.bottom = -view / 2;
      camera.updateProjectionMatrix();
    };
    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(wrap);

    let started = reduced ? -100 : -1;
    const startObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && started === -1) started = performance.now() / 1000;
    }, { threshold: 0.35 });
    startObserver.observe(wrap);

    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    const frame = (now: number) => {
      const time = now / 1000;
      const elapsed = started < 0 ? -1 : time - started;
      blocks.forEach((block, i) => {
        const local = elapsed < 0 ? 0 : Math.max(0, Math.min(1, (elapsed - block.delay) / 0.6));
        position.copy(block.home);
        position.y += (1 - easeOutBounce(local)) * 9;
        scale.setScalar(elapsed > block.delay ? 1 : 0.0001);
        matrix.compose(position, quaternion, scale);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      labels.render(scene, camera);
    };
    const stop = runWhileVisible(wrap, frame);
    return () => {
      stop();
      startObserver.disconnect();
      sizeObserver.disconnect();
      labels.domElement.remove();
      disposeScene(scene);
      scene.environment?.dispose();
      renderer.dispose();
    };
  }, [piles]);

  return (
    <div ref={wrapRef} className="token-scene">
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}

