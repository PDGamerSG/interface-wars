import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { RenderPixelatedPass } from 'three/addons/postprocessing/RenderPixelatedPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { ArmKey, Job, TrialRow } from '../data/types';
import { ARM_HEX, BG_HEX, FAIL_HEX, disposeScene, easeOutBounce, makeEnvironment, makeRenderer, prefersReducedMotion, runWhileVisible } from './common';

// Every counted trial is one voxel. Lanes are arms, ranks are the 16 job templates, failed trials topple over.

const ARMS: ArmKey[] = ['mcp', 'cli', 'cli_skill'];
const STEP = 0.64;
const SIZE = 0.5;
const LANE_COLS = 11;
const LANE_GAP = 1.5;
const FAMILY_GAP = 0.55;

export interface HoverInfo {
  trial: TrialRow;
  x: number;
  y: number;
}

interface Props {
  trials: TrialRow[];
  jobs: Job[];
  pixelated: boolean;
  highlight?: ArmKey | null;
  onHover: (info: HoverInfo | null) => void;
  onOpen: (id: string) => void;
}

export default function BattlefieldScene({ trials, jobs, pixelated, highlight = null, onHover, onOpen }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handlers = useRef({ onHover, onOpen });
  handlers.current = { onHover, onOpen };
  const api = useRef<{ setPixelated: (on: boolean) => void; setHighlight: (arm: ArmKey | null) => void } | null>(null);

  useEffect(() => api.current?.setPixelated(pixelated), [pixelated]);
  useEffect(() => api.current?.setHighlight(highlight), [highlight]);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const reduced = prefersReducedMotion();
    const renderer = makeRenderer(canvas, { maxDpr: 2 });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const labels = new CSS2DRenderer();
    labels.domElement.className = 'scene-labels';
    wrap.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG_HEX);
    scene.environment = makeEnvironment(renderer);
    scene.environmentIntensity = 0.5;

    // ----- layout -----
    const families: string[] = [];
    const rowZ = new Map<string, number>();
    let z = 0;
    jobs.forEach((job, index) => {
      if (!families.includes(job.family)) {
        if (index) z += FAMILY_GAP;
        families.push(job.family);
      }
      rowZ.set(job.id, z);
      z += STEP;
    });
    const depth = z - STEP;
    const laneWidth = LANE_COLS * STEP;
    const totalWidth = ARMS.length * laneWidth + (ARMS.length - 1) * LANE_GAP;
    const laneX = (arm: ArmKey) => -totalWidth / 2 + ARMS.indexOf(arm) * (laneWidth + LANE_GAP);

    const world = new THREE.Group();
    world.position.z = -depth / 2;
    scene.add(world);

    // ground plates per lane
    for (const arm of ARMS) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(laneWidth + 0.3, 0.12, depth + 0.9),
        new THREE.MeshStandardMaterial({ color: '#111018', roughness: 0.85 }),
      );
      plate.position.set(laneX(arm) + laneWidth / 2 - STEP / 2, -0.06 - SIZE / 2, depth / 2);
      plate.receiveShadow = true;
      world.add(plate);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(plate.geometry), new THREE.LineBasicMaterial({ color: ARM_HEX[arm], transparent: true, opacity: 0.55 }));
      edges.position.copy(plate.position);
      world.add(edges);

      const el = document.createElement('div');
      el.className = 'scene-label scene-label--arm';
      el.style.setProperty('--c', ARM_HEX[arm]);
      const laneTrials = trials.filter((t) => t.arm === arm);
      const correct = laneTrials.filter((t) => t.correct).length;
      el.innerHTML = `<b>${arm === 'cli_skill' ? 'CLI + SKILL' : arm.toUpperCase()}</b><span>${correct}/${laneTrials.length}</span>`;
      const label = new CSS2DObject(el);
      label.position.set(laneX(arm) + laneWidth / 2 - STEP / 2, -SIZE / 2, depth + 1.15);
      world.add(label);
    }
    // family labels on the left edge
    families.forEach((family) => {
      const rows = jobs.filter((job) => job.family === family).map((job) => rowZ.get(job.id)!);
      const el = document.createElement('div');
      el.className = 'scene-label scene-label--family';
      el.textContent = family;
      const label = new CSS2DObject(el);
      label.position.set(-totalWidth / 2 - 1.1, 0, (Math.min(...rows) + Math.max(...rows)) / 2);
      world.add(label);
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.35 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -SIZE / 2 - 0.13;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(60, 60 / STEP, '#1d1b26', '#15131c');
    grid.position.y = -SIZE / 2 - 0.125;
    scene.add(grid);

    // ----- voxels -----
    const cells = new Map<string, TrialRow[]>();
    for (const trial of trials) {
      const key = `${trial.arm}:${trial.template}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(trial);
    }
    type Voxel = { trial: TrialRow; home: THREE.Vector3; delay: number; topple: number; color: THREE.Color; lift: number };
    const voxels: Voxel[] = [];
    for (const [key, list] of cells) {
      const [arm, template] = key.split(':') as [ArmKey, string];
      list.sort((a, b) => a.index - b.index);
      list.forEach((trial, col) => {
        const home = new THREE.Vector3(laneX(arm) + col * STEP, 0, rowZ.get(template) ?? 0);
        const delay = ARMS.indexOf(arm) * 0.18 + (home.z / depth) * 0.9 + col * 0.03 + Math.random() * 0.08;
        voxels.push({ trial, home, delay, topple: 0, color: new THREE.Color(trial.correct ? ARM_HEX[arm] : FAIL_HEX), lift: 0 });
      });
    }
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(SIZE, SIZE, SIZE),
      new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.08 }),
      voxels.length,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    voxels.forEach((voxel, i) => mesh.setColorAt(i, voxel.color));
    world.add(mesh);

    // glow under failed voxels
    const failGlow = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(SIZE * 1.6, SIZE * 1.6),
      new THREE.MeshBasicMaterial({ color: FAIL_HEX, transparent: true, opacity: 0.18, depthWrite: false }),
      voxels.filter((v) => !v.trial.correct).length,
    );
    world.add(failGlow);

    // ----- light -----
    scene.add(new THREE.HemisphereLight('#bdb6ff', '#120f18', 0.7));
    const sun = new THREE.DirectionalLight('#ffffff', 2.2);
    sun.position.set(-8, 14, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 50 });
    sun.shadow.radius = 4;
    scene.add(sun);

    // ----- camera -----
    const camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 100);
    const BASE_YAW = -0.26;
    const BASE_PITCH = 0.72;
    const orbit = { yaw: BASE_YAW, pitch: BASE_PITCH, targetYaw: BASE_YAW, targetPitch: BASE_PITCH };
    const placeCamera = () => {
      const r = 30;
      camera.position.set(Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * r, Math.sin(orbit.pitch) * r, Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * r);
      camera.lookAt(0, 0, 0);
    };

    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const pixelPass = new RenderPixelatedPass(2, scene, camera, { normalEdgeStrength: 0.35, depthEdgeStrength: 0.5 });
    const output = new OutputPass();
    let pixelOn = pixelated;
    const buildPasses = () => {
      while (composer.passes.length) composer.removePass(composer.passes[0]);
      composer.addPass(pixelOn ? pixelPass : renderPass);
      composer.addPass(output);
    };
    buildPasses();

    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      composer.setPixelRatio(renderer.getPixelRatio());
      pixelPass.setPixelSize(Math.max(2, Math.round(2 * renderer.getPixelRatio())));
      labels.setSize(width, height);
      // fit the whole field, seen from the resting camera angle, with a margin for labels and the hover lift
      const aspect = width / height;
      const saved = { yaw: orbit.yaw, pitch: orbit.pitch };
      orbit.yaw = BASE_YAW;
      orbit.pitch = BASE_PITCH;
      placeCamera();
      camera.updateMatrixWorld();
      const halfW = totalWidth / 2 + 0.7;
      const halfD = depth / 2 + 0.9;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const corner = new THREE.Vector3();
      for (const x of [-halfW, halfW]) for (const y of [-0.3, 0.6]) for (const z of [-halfD, halfD]) {
        corner.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
        minX = Math.min(minX, corner.x);
        maxX = Math.max(maxX, corner.x);
        minY = Math.min(minY, corner.y);
        maxY = Math.max(maxY, corner.y);
      }
      orbit.yaw = saved.yaw;
      orbit.pitch = saved.pitch;
      const fitW = (maxX - minX) * 1.02;
      const fitH = (maxY - minY) * 1.04;
      const viewH = Math.max(fitH, fitW / aspect);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      camera.left = cx - (viewH * aspect) / 2;
      camera.right = cx + (viewH * aspect) / 2;
      camera.top = cy + viewH / 2;
      camera.bottom = cy - viewH / 2;
      camera.updateProjectionMatrix();
    };
    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(wrap);

    // ----- interaction -----
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(9, 9);
    let hovered = -1;
    let pointerInside = false;
    let lastClient = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -(((event.clientY - rect.top) / rect.height) * 2 - 1));
      lastClient = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      pointerInside = true;
      orbit.targetYaw = BASE_YAW + pointer.x * 0.14;
      orbit.targetPitch = BASE_PITCH + pointer.y * 0.05;
    };
    const onLeave = () => {
      pointerInside = false;
      orbit.targetYaw = BASE_YAW;
      orbit.targetPitch = BASE_PITCH;
    };
    const onClick = () => {
      if (hovered >= 0) handlers.current.onOpen(voxels[hovered].trial.id);
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);

    let highlightArm: ArmKey | null = highlight;
    api.current = {
      setPixelated: (on) => {
        pixelOn = on;
        buildPasses();
      },
      setHighlight: (arm) => (highlightArm = arm),
    };

    // ----- animation -----
    let started = reduced ? -100 : -1;
    const startObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && started === -1) started = performance.now() / 1000;
    }, { threshold: 0.25 });
    startObserver.observe(wrap);

    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    const euler = new THREE.Euler();
    const tmpColor = new THREE.Color();
    const white = new THREE.Color('#ffffff');
    const dim = new THREE.Color('#2a2833');

    const frame = (now: number, dt: number) => {
      const time = now / 1000;
      orbit.yaw += (orbit.targetYaw - orbit.yaw) * Math.min(1, dt * 3);
      orbit.pitch += (orbit.targetPitch - orbit.pitch) * Math.min(1, dt * 3);
      if (!reduced && !pointerInside) orbit.targetYaw = BASE_YAW + Math.sin(time * 0.25) * 0.07;
      placeCamera();

      // picking
      let next = -1;
      if (pointerInside) {
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObject(mesh, false)[0];
        if (hit && hit.instanceId !== undefined) next = hit.instanceId;
      }
      if (next !== hovered) {
        hovered = next;
        canvas.style.cursor = hovered >= 0 ? 'pointer' : '';
        handlers.current.onHover(hovered >= 0 ? { trial: voxels[hovered].trial, x: lastClient.x, y: lastClient.y } : null);
      } else if (hovered >= 0) {
        handlers.current.onHover({ trial: voxels[hovered].trial, x: lastClient.x, y: lastClient.y });
      }

      const elapsed = started < 0 ? -1 : time - started;
      let glowIndex = 0;
      voxels.forEach((voxel, i) => {
        const local = elapsed < 0 ? 0 : Math.max(0, Math.min(1, (elapsed - voxel.delay) / 0.75));
        const fall = elapsed < 0 ? 0 : easeOutBounce(local);
        const visible = elapsed >= 0 && elapsed > voxel.delay;
        voxel.lift += ((i === hovered ? 1 : 0) - voxel.lift) * Math.min(1, dt * 12);
        if (!voxel.trial.correct && local >= 1) voxel.topple = Math.min(1, voxel.topple + dt * 2.2);
        if (reduced) voxel.topple = voxel.trial.correct ? 0 : 1;
        const topple = voxel.topple;
        position.set(voxel.home.x, (1 - fall) * 7 + voxel.lift * 0.35 - topple * SIZE * 0.12, voxel.home.z + topple * SIZE * 0.18);
        euler.set(topple * (Math.PI / 2) * 0.92, topple * 0.35, topple * 0.12);
        quaternion.setFromEuler(euler);
        scale.setScalar(visible ? 1 + voxel.lift * 0.15 : 0.0001);
        matrix.compose(position, quaternion, scale);
        mesh.setMatrixAt(i, matrix);

        tmpColor.copy(voxel.color);
        if (highlightArm && voxel.trial.arm !== highlightArm) tmpColor.lerp(dim, 0.75);
        if (voxel.lift > 0.01) tmpColor.lerp(white, voxel.lift * 0.35);
        mesh.setColorAt(i, tmpColor);

        if (!voxel.trial.correct) {
          position.set(voxel.home.x, -SIZE / 2 - 0.11, voxel.home.z + SIZE * 0.2);
          euler.set(-Math.PI / 2, 0, 0);
          quaternion.setFromEuler(euler);
          scale.setScalar(topple * (1 + 0.15 * Math.sin(time * 3 + i)));
          matrix.compose(position, quaternion, scale);
          failGlow.setMatrixAt(glowIndex++, matrix);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      failGlow.instanceMatrix.needsUpdate = true;

      composer.render(dt);
      labels.render(scene, camera);
    };
    const stop = runWhileVisible(wrap, frame);

    return () => {
      stop();
      api.current = null;
      startObserver.disconnect();
      sizeObserver.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      labels.domElement.remove();
      disposeScene(scene);
      scene.environment?.dispose();
      pixelPass.dispose();
      output.dispose();
      composer.dispose();
      renderer.dispose();
    };
    // The scene is built once per data set.
  }, [trials, jobs]);

  return (
    <div ref={wrapRef} className="battlefield-scene">
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
