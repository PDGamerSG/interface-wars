import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ArmKey } from '../data/types';
import { ARM_HEX, disposeScene, makeEnvironment, makeRenderer, prefersReducedMotion, runWhileVisible } from './common';

// A ceramic three-position switch with a pearl knob, floating among glass cubes on a transparent canvas.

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
}

export default function HeroScene({ arm, onArm }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ setArm: (arm: ArmKey) => void } | null>(null);
  const armRef = useRef(arm);
  const onArmRef = useRef(onArm);
  onArmRef.current = onArm;

  useEffect(() => {
    armRef.current = arm;
    api.current?.setArm(arm);
  }, [arm]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduced = prefersReducedMotion();
    const renderer = makeRenderer(canvas, { alpha: true, maxDpr: 2 });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.environment = makeEnvironment(renderer);
    scene.environmentIntensity = 0.95;

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
    camera.position.set(0, 1.4, 11);

    const rig = new THREE.Group();
    scene.add(rig);

    // ceramic body
    const bodyGeometry = new THREE.ExtrudeGeometry(pill(4.7, 2.06), {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.18,
      bevelSegments: 14,
      curveSegments: 80,
    });
    bodyGeometry.center();
    const body = new THREE.Mesh(
      bodyGeometry,
      new THREE.MeshPhysicalMaterial({ color: '#fbfcfe', roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }),
    );
    body.castShadow = true;
    body.receiveShadow = true;
    rig.add(body);

    // coloured channel the knob rides in
    const channelMaterial = new THREE.MeshPhysicalMaterial({
      color: ARM_HEX.mcp,
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      emissive: ARM_HEX.mcp,
      emissiveIntensity: 0.08,
    });
    const channel = new THREE.Mesh(
      new THREE.ExtrudeGeometry(pill(4.34, 1.7), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 6, curveSegments: 80 }),
      channelMaterial,
    );
    channel.position.z = 0.54;
    channel.receiveShadow = true;
    rig.add(channel);

    const pipMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    for (let i = 0; i < 3; i++) {
      const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24), pipMaterial);
      pip.rotation.x = Math.PI / 2;
      pip.position.set((i - 1) * TRAVEL, -0.6, 0.64);
      rig.add(pip);
    }

    // pearl knob
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.74, 96, 64),
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        sheen: 1,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color('#cfe3ff'),
        iridescence: 0.45,
        iridescenceIOR: 1.35,
      }),
    );
    knob.castShadow = true;
    knob.position.set(-TRAVEL, 0, 1.0);
    rig.add(knob);

    // ----- light -----
    scene.add(new THREE.HemisphereLight('#ffffff', '#d7dee8', 0.9));
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(-3, 6, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 30 });
    key.shadow.radius = 10;
    key.shadow.bias = -0.0004;
    scene.add(key);
    const tint = new THREE.PointLight(ARM_HEX.mcp, 6, 6, 2);
    tint.position.set(0, -0.2, 2.6);
    scene.add(tint);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.14 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.7;
    floor.receiveShadow = true;
    scene.add(floor);

    // ----- floating glass cubes -----
    const iceCount = 22;
    const ice = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.5, sheenColor: new THREE.Color('#cfe3ff') }),
      iceCount,
    );
    ice.castShadow = true;
    const tints = ['#f4f8fc', '#dce9f7', '#c9dcf2', '#ffffff', ARM_HEX.cli_skill, '#e7eef6', ARM_HEX.cli, '#d7e4f2', ARM_HEX.mcp, '#eef3f8'].map((c) => new THREE.Color(c));
    const iceState = Array.from({ length: iceCount }, (_, i) => {
      ice.setColorAt(i, tints[i % tints.length]);
      const side = i % 2 ? 1 : -1;
      return {
        x: side * (3.4 + Math.random() * 3.4),
        y: (Math.random() - 0.5) * 4.2,
        z: -3.5 + Math.random() * 4,
        s: 0.14 + Math.random() * 0.26,
        phase: Math.random() * Math.PI * 2,
        spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(0.5),
      };
    });
    scene.add(ice);

    // ----- winner burst -----
    const burstCount = 70;
    const burst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.1 }), burstCount);
    const burstColors = [ARM_HEX.cli_skill, '#7fd6b8', '#ffffff', '#0b0f14'].map((c) => new THREE.Color(c));
    const particles = Array.from({ length: burstCount }, (_, i) => {
      burst.setColorAt(i, burstColors[i % burstColors.length]);
      return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), life: 0, size: 0.05 + Math.random() * 0.09 };
    });
    burst.frustumCulled = false;
    rig.add(burst);
    const fireBurst = () => {
      if (reduced) return;
      for (const particle of particles) {
        particle.p.set(knob.position.x, knob.position.y, knob.position.z + 0.2);
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 4;
        particle.v.set(Math.cos(angle) * speed, Math.sin(angle) * speed * 0.8 + 3, (Math.random() - 0.2) * 3);
        particle.r.set(Math.random() * 3, Math.random() * 3, 0);
        particle.life = 1;
      }
    };

    // ----- size -----
    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = 11 * Math.max(1, 1.45 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);

    // ----- input -----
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
      if (dragging) dragX = Math.max(-1.15, Math.min(1.15, dragging.start + ((event.clientX - dragging.x) / rect.width) * 3.6));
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
    const onCancel = () => (dragging = null);
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onCancel);

    api.current = { setArm: (next) => (target = ORDER.indexOf(next) - 1) };

    const colorA = new THREE.Color();
    const colorB = new THREE.Color();
    const armColor = (value: number) => {
      const t = Math.max(-1, Math.min(1, value));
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
      const squash = reduced ? 0 : Math.min(0.3, Math.abs(velocity) * 0.045);
      knob.scale.set(1 + squash, 1 - squash * 0.45, 1 - squash * 0.3);
      knob.rotation.z = -knobX * 1.6;

      const color = armColor(knobX);
      channelMaterial.color.copy(color);
      channelMaterial.emissive.copy(color);
      tint.color.copy(color);
      tint.position.x = knob.position.x;

      smooth.lerp(mouse, Math.min(1, dt * 3.5));
      if (!reduced) {
        rig.position.y = Math.sin(time * 0.9) * 0.06;
        rig.rotation.y = smooth.x * 0.2 + Math.sin(time * 0.4) * 0.035;
        rig.rotation.x = -smooth.y * 0.1 - 0.06;
        camera.position.x = smooth.x * 0.5;
        camera.position.y = 1.4 + smooth.y * 0.3;
      } else {
        rig.rotation.x = -0.06;
      }
      camera.lookAt(0, -0.15, 0);

      for (let i = 0; i < iceCount; i++) {
        const d = iceState[i];
        const bob = reduced ? 0 : Math.sin(time * 0.6 + d.phase) * 0.25;
        position.set(d.x + smooth.x * (d.z + 3) * 0.08, d.y + bob, d.z);
        euler.set(d.phase + (reduced ? 0 : time * d.spin.x), d.phase * 0.7 + (reduced ? 0 : time * d.spin.y), reduced ? 0 : time * d.spin.z);
        quaternion.setFromEuler(euler);
        scale.setScalar(d.s);
        matrix.compose(position, quaternion, scale);
        ice.setMatrixAt(i, matrix);
      }
      ice.instanceMatrix.needsUpdate = true;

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

      renderer.render(scene, camera);
    };
    const stop = runWhileVisible(canvas, frame);

    return () => {
      stop();
      api.current = null;
      sizeObserver.disconnect();
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      disposeScene(scene);
      scene.environment?.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="hero-canvas"
      role="img"
      aria-label={`A 3D switch set to ${arm === 'cli_skill' ? 'CLI + Skill' : arm.toUpperCase()}. Drag or click it to flip between the three arms.`}
    />
  );
}
