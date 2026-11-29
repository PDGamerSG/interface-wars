import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { RenderPixelatedPass } from 'three/addons/postprocessing/RenderPixelatedPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { ArmKey } from '../data/types';
import { ARM_HEX, BG_HEX, disposeScene, makeEnvironment, makeRenderer, prefersReducedMotion, runWhileVisible } from './common';

const ORDER: ArmKey[] = ['mcp', 'cli', 'cli_skill'];
const TRAVEL = 1.32;

function pill(width: number, height: number) {
  const r = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 + r, -r);
  shape.lineTo(width / 2 - r, -r);
  shape.absarc(width / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-width / 2 + r, r);
  shape.absarc(-width / 2 + r, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false);
  return shape;
}

interface Props {
  arm: ArmKey;
  onArm: (arm: ArmKey) => void;
  pixelated: boolean;
}

export default function HeroScene({ arm, onArm, pixelated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ setArm: (arm: ArmKey) => void; setPixelated: (on: boolean) => void } | null>(null);
  const armRef = useRef(arm);
  const onArmRef = useRef(onArm);
  onArmRef.current = onArm;

  useEffect(() => {
    armRef.current = arm;
    api.current?.setArm(arm);
  }, [arm]);
  useEffect(() => api.current?.setPixelated(pixelated), [pixelated]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduced = prefersReducedMotion();
    const renderer = makeRenderer(canvas, { maxDpr: 1.75 });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.92;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG_HEX);
    scene.environment = makeEnvironment(renderer);
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    camera.position.set(0, 1.2, 10);

    // ---------- the switch ----------
    const rig = new THREE.Group();
    scene.add(rig);

    const bodyGeometry = new THREE.ExtrudeGeometry(pill(4.7, 2.06), {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.2,
      bevelSize: 0.17,
      bevelSegments: 12,
      curveSegments: 72,
    });
    bodyGeometry.center();
    const body = new THREE.Mesh(
      bodyGeometry,
      new THREE.MeshPhysicalMaterial({ color: '#15121f', metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
    );
    body.castShadow = true;
    body.receiveShadow = true;
    rig.add(body);

    const plateMaterial = new THREE.MeshStandardMaterial({ color: ARM_HEX.mcp, emissive: ARM_HEX.mcp, emissiveIntensity: 0.3, roughness: 0.55, metalness: 0.05 });
    const plate = new THREE.Mesh(
      new THREE.ExtrudeGeometry(pill(4.36, 1.72), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 72 }),
      plateMaterial,
    );
    plate.position.z = 0.52;
    plate.receiveShadow = true;
    rig.add(plate);

    const pipMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6 });
    for (let i = 0; i < 3; i++) {
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), pipMaterial);
      pip.position.set((i - 1) * TRAVEL, -0.62, 0.62);
      rig.add(pip);
    }

    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.74, 96, 64),
      new THREE.MeshPhysicalMaterial({ color: '#e4e0ff', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.6, sheenColor: new THREE.Color('#b8afff') }),
    );
    knob.castShadow = true;
    knob.position.set(-TRAVEL, 0, 0.98);
    rig.add(knob);

    // pixel sparkles near the knob, like the Toggle Wars logo
    const sparkleMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const sparkleCube = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    const sparkles: THREE.Group[] = [];
    const sparkleSpots: [number, number, number, number][] = [
      [-0.95, 0.75, 1.3, 1],
      [0.85, -0.7, 1.3, 0.8],
      [1.05, 0.95, 1.1, 0.6],
    ];
    for (const [x, y, z, size] of sparkleSpots) {
      const group = new THREE.Group();
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const cube = new THREE.Mesh(sparkleCube, sparkleMaterial);
        cube.position.set(dx * 0.075, dy * 0.075, 0);
        group.add(cube);
      }
      group.position.set(x, y, z);
      group.userData = { base: size, offset: Math.random() * 6 };
      knob.add(group);
      sparkles.push(group);
    }

    // ---------- light ----------
    const key = new THREE.DirectionalLight('#ffffff', 1.9);
    key.position.set(-3.5, 5, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.radius = 6;
    scene.add(key);
    const rim = new THREE.PointLight(ARM_HEX.mcp, 16, 14, 1.6);
    rim.position.set(0, 1.5, -2.5);
    scene.add(rim);
    const knobLight = new THREE.PointLight(ARM_HEX.mcp, 3, 4, 2);
    knobLight.position.set(0, 0, 2.2);
    scene.add(knobLight);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.75;
    floor.receiveShadow = true;
    scene.add(floor);

    // ---------- voxel dust ----------
    const dustCount = 260;
    const palette = ['#8b7bff', '#f5a524', '#e07bb0', '#56b4e9', '#3a3550', '#3a3550', '#26232f'].map((c) => new THREE.Color(c));
    const dust = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.06 }),
      dustCount,
    );
    const dustState = Array.from({ length: dustCount }, (_, i) => {
      const color = palette[i % palette.length];
      dust.setColorAt(i, color);
      return {
        x: (Math.random() - 0.5) * 26,
        y: (Math.random() - 0.5) * 12,
        z: -3 - Math.random() * 14,
        s: 0.05 + Math.random() * 0.13,
        speed: 0.1 + Math.random() * 0.35,
        spin: (Math.random() - 0.5) * 1.5,
      };
    });
    scene.add(dust);

    // ---------- champion burst ----------
    const burstCount = 90;
    const burst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.35 }), burstCount);
    const burstColors = ['#f5a524', '#ffd27a', '#ffffff', '#8b7bff'].map((c) => new THREE.Color(c));
    const particles = Array.from({ length: burstCount }, (_, i) => {
      burst.setColorAt(i, burstColors[i % burstColors.length]);
      return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), life: 0, size: 0.06 + Math.random() * 0.1 };
    });
    burst.frustumCulled = false;
    rig.add(burst);
    const fireBurst = () => {
      if (reduced) return;
      for (const particle of particles) {
        particle.p.set(knob.position.x, knob.position.y, knob.position.z + 0.2);
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 4.5;
        particle.v.set(Math.cos(angle) * speed, Math.sin(angle) * speed * 0.8 + 3, (Math.random() - 0.2) * 3);
        particle.r.set(Math.random() * 3, Math.random() * 3, 0);
        particle.life = 1;
      }
    };

    // ---------- post ----------
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const pixelPass = new RenderPixelatedPass(4, scene, camera, { normalEdgeStrength: 0.45, depthEdgeStrength: 0.6 });
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.9);
    const output = new OutputPass();
    let pixelOn = pixelated;
    const buildPasses = () => {
      while (composer.passes.length) composer.removePass(composer.passes[0]);
      composer.addPass(pixelOn ? pixelPass : renderPass);
      composer.addPass(bloom);
      composer.addPass(output);
    };
    buildPasses();

    // ---------- size ----------
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      composer.setPixelRatio(renderer.getPixelRatio());
      pixelPass.setPixelSize(Math.max(3, Math.round(4 * renderer.getPixelRatio())));
      camera.aspect = width / height;
      camera.position.z = 10 * Math.max(1, 1.55 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);

    // ---------- input ----------
    let target = ORDER.indexOf(armRef.current) - 1;
    let knobX = reduced ? target : -1;
    let velocity = 0;
    let dragging: { x: number; start: number } | null = null;
    let dragX = 0;
    const mouse = new THREE.Vector2();
    const smooth = new THREE.Vector2();
    let lastArrived: number | null = null;

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -(((event.clientY - rect.top) / rect.height) * 2 - 1));
      mouse.clampScalar(-1.5, 1.5);
      if (dragging) dragX = Math.max(-1.15, Math.min(1.15, dragging.start + ((event.clientX - dragging.x) / rect.width) * 3.4));
    };
    const onDown = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId);
      dragging = { x: event.clientX, start: knobX };
      dragX = knobX;
    };
    const onUp = (event: PointerEvent) => {
      if (!dragging) return;
      const moved = Math.abs(event.clientX - dragging.x) > 5;
      dragging = null;
      const index = moved ? Math.round(Math.max(-1, Math.min(1, dragX))) + 1 : (ORDER.indexOf(armRef.current) + 1) % 3;
      target = index - 1;
      onArmRef.current(ORDER[index]);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', () => (dragging = null));

    api.current = {
      setArm: (next) => (target = ORDER.indexOf(next) - 1),
      setPixelated: (on) => {
        pixelOn = on;
        buildPasses();
      },
    };

    const colorA = new THREE.Color();
    const colorB = new THREE.Color();
    const armColor = (x: number) => {
      const t = Math.max(-1, Math.min(1, x));
      if (t < 0) return colorA.set(ARM_HEX.mcp).lerp(colorB.set(ARM_HEX.cli), t + 1);
      return colorA.set(ARM_HEX.cli).lerp(colorB.set(ARM_HEX.cli_skill), t);
    };

    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    const euler = new THREE.Euler();
    const t0 = performance.now();

    const frame = (now: number, dt: number) => {
      const time = (now - t0) / 1000;
      // knob spring
      if (dragging) {
        velocity = (dragX - knobX) / Math.max(dt, 0.001);
        knobX = dragX;
      } else if (reduced) {
        knobX = target;
        velocity = 0;
      } else {
        velocity += ((target - knobX) * 190 - velocity * 15) * dt;
        knobX += velocity * dt;
      }
      const settled = Math.abs(target - knobX) < 0.02 && Math.abs(velocity) < 0.2;
      if (settled && lastArrived !== target) {
        lastArrived = target;
        if (target === 1) fireBurst();
      }
      if (!settled && Math.abs(target - knobX) > 0.4) lastArrived = null;
      knob.position.x = knobX * TRAVEL;
      const squash = reduced ? 0 : Math.min(0.32, Math.abs(velocity) * 0.045);
      knob.scale.set(1 + squash, 1 - squash * 0.45, 1 - squash * 0.3);
      knob.rotation.z = -knobX * 1.6;

      const color = armColor(knobX);
      plateMaterial.color.copy(color).multiplyScalar(0.5);
      plateMaterial.emissive.copy(color);
      rim.color.copy(color);
      knobLight.color.copy(color);
      knobLight.position.x = knob.position.x;

      smooth.lerp(mouse, Math.min(1, dt * 3.5));
      if (!reduced) {
        rig.position.y = Math.sin(time * 0.9) * 0.07;
        rig.rotation.y = smooth.x * 0.22 + Math.sin(time * 0.4) * 0.04;
        rig.rotation.x = -smooth.y * 0.12 - 0.08;
        camera.position.x = smooth.x * 0.55;
        camera.position.y = 1.2 + smooth.y * 0.35;
        for (const group of sparkles) {
          const { base, offset } = group.userData as { base: number; offset: number };
          const s = base * (0.55 + 0.45 * Math.max(0, Math.sin(time * 2.4 + offset)));
          group.scale.setScalar(s);
        }
      } else {
        rig.rotation.x = -0.08;
      }
      camera.lookAt(0, -0.1, 0);

      for (let i = 0; i < dustCount; i++) {
        const d = dustState[i];
        if (!reduced) {
          d.y += d.speed * dt * 0.5;
          if (d.y > 7) d.y = -7;
        }
        position.set(d.x + smooth.x * d.z * 0.04, d.y, d.z);
        euler.set(time * d.spin, time * d.spin * 0.7, 0);
        quaternion.setFromEuler(euler);
        scale.setScalar(d.s);
        matrix.compose(position, quaternion, scale);
        dust.setMatrixAt(i, matrix);
      }
      dust.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < burstCount; i++) {
        const particle = particles[i];
        if (particle.life > 0) {
          particle.life -= dt * 0.75;
          particle.v.y -= 9.8 * dt;
          particle.v.multiplyScalar(1 - dt * 0.6);
          particle.p.addScaledVector(particle.v, dt);
          particle.r.x += dt * 6;
          particle.r.y += dt * 4;
        }
        quaternion.setFromEuler(particle.r);
        scale.setScalar(particle.life > 0 ? particle.size * Math.min(1, particle.life * 2) : 0);
        matrix.compose(particle.p, quaternion, scale);
        burst.setMatrixAt(i, matrix);
      }
      burst.instanceMatrix.needsUpdate = true;

      composer.render(dt);
    };
    const stop = runWhileVisible(canvas, frame);

    return () => {
      stop();
      api.current = null;
      sizeObserver.disconnect();
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      disposeScene(scene);
      scene.environment?.dispose();
      pixelPass.dispose();
      bloom.dispose();
      output.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="hero-canvas"
      role="img"
      aria-label={`A 3D toggle switch set to ${arm === 'cli_skill' ? 'CLI + Skill' : arm.toUpperCase()}. Drag or click it to flip between the three arms.`}
    />
  );
}
