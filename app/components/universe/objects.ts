import * as THREE from 'three';
import {
  ATMOSPHERE_FRAG,
  BLACK_HOLE_FRAG,
  DUST_FRAG,
  DUST_VERT,
  GALAXY_VERT,
  NEBULA_FRAG,
  PLANET_FRAG,
  QUAD_VERT,
  RINGS_FRAG,
  SKY_FRAG,
  SKY_VERT,
  STAR_FRAG,
  STAR_VERT,
  WORLD_VERT,
} from './shaders';

export interface FrameState {
  time: number;
  /** Distance flown, in world units. */
  travel: number;
  /** Signed scroll speed, roughly -1 to 1. */
  speed: number;
  /** Pixels per world unit at distance 1, for sizing points. */
  pointScale: number;
  camera: THREE.PerspectiveCamera;
}

export interface SceneObject {
  object: THREE.Object3D;
  update?: (state: FrameState) => void;
}

/** Same sky on every visit, and server-independent. */
export function createRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Landmarks emerge from the dark one at a time instead of all showing from the start. */
const fadeIn = (distance: number, range: number) => 1 - THREE.MathUtils.smoothstep(distance, range * 0.7, range);

const LIGHT = new THREE.Vector3(-0.72, 0.5, 0.48).normalize();
const STAR_COLORS = [[1, 1, 1], [0.92, 0.95, 1], [0.68, 0.79, 1], [0.5, 0.64, 1], [1, 0.88, 0.74]];

export function createSky(renderer: THREE.WebGLRenderer, width: number): SceneObject {
  const target = new THREE.WebGLRenderTarget(width, width / 2, { depthBuffer: false });
  target.texture.wrapS = THREE.RepeatWrapping;

  const bakeScene = new THREE.Scene();
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: NEBULA_FRAG, depthTest: false })
  );
  quad.frustumCulled = false;
  bakeScene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(bakeScene, new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();

  const material = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: { uMap: { value: target.texture }, uGain: { value: 1 } },
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
  });
  material.addEventListener('dispose', () => target.dispose());

  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), material);
  sky.renderOrder = -10;
  sky.frustumCulled = false;

  return {
    object: sky,
    update: ({ camera, travel, time }) => {
      sky.position.copy(camera.position);
      // The whole sky turns slowly as you travel, so far clouds move too.
      sky.rotation.set(travel * 0.0006, 2.2 + travel * 0.0014 + time * 0.002, travel * 0.0003);
    },
  };
}

export function createStars(count: number): SceneObject {
  const random = createRandom(7);
  const depth = 520;
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 8 + Math.sqrt(random()) * 330;
    position.set([Math.cos(angle) * radius, Math.sin(angle) * radius * 0.75, random() * depth], i * 3);
    color.set(STAR_COLORS[Math.floor(random() * STAR_COLORS.length)], i * 3);
    // Mostly faint, with a few bright ones, as in a real sky.
    size[i] = 0.35 + Math.pow(random(), 9) * 2.1;
    phase[i] = random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const uniforms = { uTravel: { value: 0 }, uDepth: { value: depth }, uTime: { value: 0 }, uScale: { value: 1 } };
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  points.frustumCulled = false;

  return {
    object: points,
    update: ({ camera, travel, time, pointScale }) => {
      points.position.z = camera.position.z;
      uniforms.uTravel.value = travel;
      uniforms.uTime.value = time;
      uniforms.uScale.value = pointScale;
    },
  };
}

export function createDust(count: number): SceneObject {
  const random = createRandom(23);
  const depth = 110;
  const position = new Float32Array(count * 6);
  const end = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 5 + random() * 42;
    const point = [Math.cos(angle) * radius, Math.sin(angle) * radius, random() * depth];
    position.set([...point, ...point], i * 6);
    end[i * 2 + 1] = 1;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const uniforms = { uTravel: { value: 0 }, uDepth: { value: depth }, uSpeed: { value: 0 } };
  const lines = new THREE.LineSegments(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  lines.frustumCulled = false;

  return {
    object: lines,
    update: ({ camera, travel, speed }) => {
      lines.position.copy(camera.position);
      uniforms.uTravel.value = travel;
      uniforms.uSpeed.value = speed;
    },
  };
}

export function createBlackHole(center: THREE.Vector3, radius: number, steps: number): SceneObject {
  const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.2, 0, 0.36));
  const uniforms = {
    uCenter: { value: center },
    uTilt: { value: new THREE.Matrix3().setFromMatrix4(tilt) },
    uRadius: { value: radius },
    uTime: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 25, radius * 25),
    new THREE.ShaderMaterial({
      vertexShader: WORLD_VERT,
      fragmentShader: BLACK_HOLE_FRAG,
      defines: { STEPS: steps },
      uniforms,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  mesh.position.copy(center);
  mesh.renderOrder = 2;

  return {
    object: mesh,
    update: ({ camera, time }) => {
      uniforms.uTime.value = time;
      mesh.lookAt(camera.position);
      mesh.visible = camera.position.z > center.z + radius * 2;
    },
  };
}

interface PlanetOptions {
  center: THREE.Vector3;
  radius: number;
  colors: [string, string, string];
  /** 0 = rocky, 1 = banded gas giant. */
  bands: number;
  tilt: [number, number, number];
  rings?: { inner: number; outer: number };
}

export function createPlanet({ center, radius, colors, bands, tilt, rings }: PlanetOptions): SceneObject {
  const group = new THREE.Group();
  group.position.copy(center);
  group.rotation.set(...tilt);

  const [deep, mid, pale] = colors.map((hex) => {
    const value = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
    return { value };
  });
  const uLight = { value: LIGHT };
  const uFade = { value: 0 };
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 96, 64),
    new THREE.ShaderMaterial({
      vertexShader: WORLD_VERT,
      fragmentShader: PLANET_FRAG,
      transparent: true,
      uniforms: { uLight, uFade, uDeep: deep, uMid: mid, uPale: pale, uRadius: { value: radius }, uBands: { value: bands } },
    })
  );
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.07, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: WORLD_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      uniforms: { uLight, uFade },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  group.add(body, air);

  if (rings) {
    const disc = new THREE.Mesh(
      new THREE.RingGeometry(rings.inner, rings.outer, 160, 1),
      new THREE.ShaderMaterial({
        vertexShader: WORLD_VERT,
        fragmentShader: RINGS_FRAG,
        uniforms: {
          uLight,
          uFade,
          uCenter: { value: center },
          uInner: { value: rings.inner },
          uOuter: { value: rings.outer },
          uPlanetRadius: { value: radius },
        },
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
      })
    );
    disc.rotation.x = Math.PI / 2;
    group.add(disc);
  }

  return {
    object: group,
    update: ({ time, camera }) => {
      body.rotation.y = time * 0.03;
      const distance = camera.position.z - center.z;
      uFade.value = fadeIn(distance, 340);
      group.visible = uFade.value > 0 && distance > -radius * 2;
    },
  };
}

/** A belt the camera flies straight through. */
export function createAsteroids(center: THREE.Vector3, count: number): SceneObject {
  const random = createRandom(91);
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const vertices = geometry.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i++) {
    v.fromBufferAttribute(vertices, i);
    // Offset depends only on direction, so shared corners stay joined.
    const lump =
      1 + 0.24 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) + 0.16 * Math.sin(v.z * 5.3 + v.x * 2) + 0.07 * Math.sin(v.y * 11 + v.z * 7);
    v.multiplyScalar(lump);
    vertices.setXYZ(i, v.x, v.y * 0.8, v.z);
  }
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: '#8d95ad',
    roughness: 0.95,
    metalness: 0.05,
    flatShading: true,
    transparent: true,
  });
  const rocks = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 24 + Math.pow(random(), 0.8) * 62;
    dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.62, (random() - 0.5) * 130);
    dummy.rotation.set(random() * 6, random() * 6, random() * 6);
    dummy.scale.setScalar(0.35 + Math.pow(random(), 4) * 4.4);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.computeBoundingSphere();

  const group = new THREE.Group();
  group.position.copy(center);
  group.add(rocks);

  return {
    object: group,
    update: ({ time, camera }) => {
      rocks.rotation.z = time * 0.012;
      const distance = camera.position.z - center.z;
      material.opacity = fadeIn(distance, 300);
      group.visible = distance > -80 && material.opacity > 0;
    },
  };
}

export function createGalaxy(center: THREE.Vector3, radius: number, count: number): SceneObject {
  const random = createRandom(404);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const spread = () => (random() + random() + random() - 1.5) / 1.5;
  const core = new THREE.Vector3(1, 0.86, 0.7);
  const arm = new THREE.Vector3(0.38, 0.54, 1);
  const outer = new THREE.Vector3(0.5, 0.32, 0.95);
  const c = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const gas = i % 11 === 0;
    const bulge = random() < 0.2;
    const t = bulge ? Math.pow(random(), 1.3) * 0.26 : Math.pow(random(), 0.75);
    const angle = bulge
      ? random() * Math.PI * 2
      : Math.floor(random() * 2) * Math.PI + Math.log(1 + t * 9) * 2.5 + spread() * (0.75 - t * 0.35);
    const thickness = (bulge ? 0.09 : 0.025) * radius * (1 - t * 0.6);
    position.set(
      [Math.cos(angle) * t * radius + spread() * 3, spread() * thickness, Math.sin(angle) * t * radius + spread() * 3],
      i * 3
    );
    c.copy(core).lerp(arm, Math.min(1, t * 2.6)).lerp(outer, Math.max(0, t - 0.6) * 1.6);
    c.multiplyScalar(0.55 + random() * 0.6);
    color.set([c.x, c.y, c.z], i * 3);
    size[i] = gas ? 9 + random() * 9 : 0.5 + Math.pow(random(), 6) * 1.6;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const uniforms = { uScale: { value: 1 }, uFade: { value: 0 } };
  const disc = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: GALAXY_VERT,
      fragmentShader: STAR_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const group = new THREE.Group();
  group.position.copy(center);
  group.rotation.set(0.95, 0, -0.42);
  group.add(disc);

  return {
    object: group,
    update: ({ time, camera, pointScale }) => {
      disc.rotation.y = -time * 0.015;
      uniforms.uScale.value = pointScale;
      const distance = camera.position.z - center.z;
      uniforms.uFade.value = fadeIn(distance, 640) * 0.8;
      group.visible = uniforms.uFade.value > 0;
    },
  };
}
