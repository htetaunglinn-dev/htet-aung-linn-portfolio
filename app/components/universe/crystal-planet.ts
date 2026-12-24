import * as THREE from 'three';
import { createRandom, SceneObject } from './objects';
import { ATMOSPHERE_FRAG, NOISE, WORLD_VERT } from './shaders';

const RADIUS = 44;
/** Distance from the camera to the planet's centre, along the view direction. */
const DEPTH = 80;
const DEPTH_SMALL = 104;
const LIGHT = new THREE.Vector3(-0.5, 0.78, 0.38).normalize();

/**
 * One crystal: a six-sided column that narrows slightly and ends in an off-centre point.
 * Geometry is a unit column; aShape gives its length and where the tip leans.
 */
const CRYSTAL_VERT = /* glsl */ `
  attribute vec3 aTint, aShape;
  varying vec3 vPos, vEye, vTint, vShape, vX, vY, vZ;
  varying float vSeed;
  void main() {
    vec3 p = position;
    if (p.y > 1.5) p = vec3(aShape.y, aShape.x + TIP, aShape.z);
    else if (p.y > 0.5) p = vec3(p.x * SHOULDER, aShape.x, p.z * SHOULDER);
    mat4 m = modelMatrix * instanceMatrix;
    vPos = p;
    vEye = (inverse(m) * vec4(cameraPosition, 1.0)).xyz;
    vX = normalize(m[0].xyz); vY = normalize(m[1].xyz); vZ = normalize(m[2].xyz);
    vTint = aTint;
    vShape = aShape;
    vSeed = fract(float(gl_InstanceID) * 0.618034);
    gl_Position = projectionMatrix * viewMatrix * m * vec4(p, 1.0);
  }
`;

/** Light is refracted into the crystal, bounced between its faces, and split slightly on the way out. */
const CRYSTAL_FRAG = /* glsl */ `
  uniform vec3 uLight;
  uniform float uTime;
  varying vec3 vPos, vEye, vTint, vShape, vX, vY, vZ;
  varying float vSeed;
  ${NOISE}

  vec3 studio(vec3 d) {
    vec3 c = mix(vec3(0.07, 0.17, 0.5), vec3(0.5, 0.76, 1.15), smoothstep(-0.7, 0.8, d.y));
    c += vec3(1.0, 0.98, 0.95) * 4.0 * pow(max(dot(d, uLight), 0.0), 18.0);
    c += vec3(0.5, 0.74, 1.0) * 2.0 * pow(max(dot(d, normalize(vec3(0.85, 0.25, 0.5))), 0.0), 22.0);
    c += vec3(0.62, 0.5, 1.0) * 1.5 * pow(max(dot(d, normalize(vec3(-0.3, -0.2, 0.93))), 0.0), 26.0);
    c += vec3(0.8, 0.92, 1.0) * 0.8 * smoothstep(0.55, 0.85, noise(d * 2.6 + 3.0));
    return c;
  }

  void face(vec3 n, vec3 q, vec3 p, vec3 d, inout float t, inout vec3 hit) {
    float s = dot(n, d);
    if (s < 1e-4) return;
    float k = dot(n, q - p) / s;
    if (k > 2e-3 && k < t) { t = k; hit = n; }
  }

  float nextFace(vec3 p, vec3 d, out vec3 n) {
    float t = 40.0;
    n = vec3(0.0, -1.0, 0.0);
    face(n, vec3(0.0), p, d, t, n);
    vec3 apex = vec3(vShape.y, vShape.x + TIP, vShape.z);
    for (int i = 0; i < 6; i++) {
      float a = (float(i) + 0.5) * 1.0471976;
      vec3 r = vec3(sin(a), 0.0, cos(a)), edge = vec3(cos(a), 0.0, -sin(a));
      vec3 top = r * 0.8660254 * SHOULDER + vec3(0.0, vShape.x, 0.0);
      vec3 side = normalize(r * vShape.x + vec3(0.0, 0.8660254 * (1.0 - SHOULDER), 0.0));
      face(side, top, p, d, t, n);
      vec3 tip = normalize(cross(apex - top, edge));
      if (dot(tip, r) < 0.0) tip = -tip;
      face(tip, top, p, d, t, n);
    }
    return t;
  }

  void main() {
    mat3 toWorld = mat3(normalize(vX), normalize(vY), normalize(vZ));
    vec3 v = normalize(vPos - vEye);
    vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
    if (dot(n, v) > 0.0) n = -n;

    float fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(-v, n), 0.0), 4.0);
    vec3 mirror = toWorld * reflect(v, n);

    vec3 d = refract(v, n, 1.0 / 1.6), p = vPos, last = d, m = n;
    float path = 0.0;
    for (int i = 0; i < 3; i++) {
      float t = nextFace(p, d, m);
      p += d * t;
      path += t;
      last = d;
      if (length(refract(d, -m, 1.6)) > 0.0) break;
      d = reflect(d, m);
    }
    vec3 r = refract(last, -m, 1.54), g = refract(last, -m, 1.6), b = refract(last, -m, 1.67);
    if (dot(r, r) < 0.1) r = d;
    if (dot(g, g) < 0.1) g = d;
    if (dot(b, b) < 0.1) b = d;
    vec3 inside = vec3(studio(toWorld * r).r, studio(toWorld * g).g, studio(toWorld * b).b);
    inside *= exp(-path * (1.05 - min(vTint, vec3(1.0))) * 0.26);

    // Cloudy and glowing at the root, clearing towards the tip, with faint growth lines.
    float height = clamp(vPos.y / (vShape.x + TIP), 0.0, 1.0);
    float cloud = fbm(vec3(vPos.x * 1.6, vPos.y * 0.9, vPos.z * 1.6) + vSeed * 30.0);
    float milk = clamp(smoothstep(0.75, 0.0, height) * (0.35 + cloud), 0.0, 0.85);
    vec3 col = mix(inside * (0.5 + 0.5 * vTint), vTint * vec3(0.24, 0.5, 1.05) * (0.5 + 1.0 * cloud), milk);
    col *= 0.94 + 0.06 * sin(vPos.y * 34.0 + cloud * 6.0);

    // Light held inside: strongest along the edges of each face and at the tip.
    float core = pow(1.0 - max(dot(-v, n), 0.0), 1.6);
    col += vTint * vec3(0.2, 0.42, 0.95) * (0.16 + 0.5 * core + 0.5 * smoothstep(0.55, 1.0, height));

    // Face shading keeps the column readable as a solid.
    float lit = 0.62 + 0.75 * max(dot(toWorld * n, uLight), 0.0);
    col = col * lit + studio(mirror) * fresnel;
    float glint = pow(max(dot(mirror, uLight), 0.0), 60.0);
    col += glint * (1.3 + 0.9 * sin(uTime * 1.3 + vSeed * 40.0));
    gl_FragColor = vec4(1.0 - exp(-max(col, 0.0) * 1.25), 1.0);
  }
`;

const BODY_FRAG = /* glsl */ `
  uniform vec3 uLight;
  uniform float uTime, uRadius;
  varying vec3 vWorld, vNormalW, vLocal;
  ${NOISE}

  // Nearest crystal cell: xyz = a random facet direction, w = distance to the cell's edge.
  vec4 crystal(vec3 p) {
    vec3 id = floor(p), f = fract(p), best = vec3(0.0);
    float d1 = 9.0, d2 = 9.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z)), c = id + g;
      vec3 h = vec3(hash(c + 0.5), hash(c + 17.3), hash(c + 41.7));
      vec3 o = g + h - f;
      float d = dot(o, o);
      if (d < d1) { d2 = d1; d1 = d; best = h; } else if (d < d2) d2 = d;
    }
    return vec4(best * 2.0 - 1.0, sqrt(d2) - sqrt(d1));
  }

  void main() {
    vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld), p = vLocal / uRadius;
    vec4 cell = crystal(p * 30.0);
    vec3 facet = normalize(n + cell.xyz * 0.34);
    float land = smoothstep(0.42, 0.6, fbm(p * 3.4));
    vec3 col = mix(vec3(0.02, 0.07, 0.3), vec3(0.09, 0.27, 0.85), land * 0.7 + 0.3 * cell.x);
    float lit = smoothstep(-0.05, 1.0, dot(facet, uLight));
    vec3 halfway = normalize(uLight + v);
    float shine = pow(max(dot(facet, halfway), 0.0), 60.0);
    float vein = smoothstep(0.05, 0.0, cell.w);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    col = col * (0.05 + 1.15 * lit) + vec3(0.7, 0.85, 1.0) * shine * 0.5;
    col += vec3(0.25, 0.5, 1.0) * vein * (0.03 + 0.2 * lit);
    col += vec3(0.32, 0.55, 1.0) * rim * (0.25 + 1.3 * smoothstep(-0.3, 0.7, dot(n, uLight)));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const DEFINES = { TIP: '1.5', SHOULDER: '0.86' };

/** Unit column: base ring at y=0, shoulder ring at y=1, tip at y=2 (placed by the vertex shader). */
function createCrystalGeometry() {
  const profile = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profile, 6);
}

const CLEAR = [0.92, 0.99, 1.05];
const SKY = [0.45, 0.8, 1.15];
const SAPPHIRE = [0.3, 0.55, 1.2];
const VIOLET = [0.72, 0.55, 1.2];

/** Collects per-crystal data, then turns it into one instanced mesh. */
class CrystalField {
  private matrices: THREE.Matrix4[] = [];
  private tints: number[] = [];
  private shapes: number[] = [];

  add(matrix: THREE.Matrix4, tint: number[], length: number, leanX: number, leanZ: number) {
    this.matrices.push(matrix.clone());
    this.tints.push(...tint);
    this.shapes.push(length, leanX, leanZ);
  }

  build(material: THREE.Material) {
    const geometry = createCrystalGeometry();
    geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(this.tints), 3));
    geometry.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(this.shapes), 3));
    const mesh = new THREE.InstancedMesh(geometry, material, this.matrices.length);
    this.matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.frustumCulled = false;
    return mesh;
  }
}

export interface CrystalPlanet extends SceneObject {
  /**
   * Puts the top of the planet at a height on screen (-1 bottom, 1 top), as seen from `origin`.
   * Tying it to the footer makes the planet scroll with the page while staying truly 3D.
   */
  place: (screenY: number, origin: THREE.Vector3, tanHalfFov: number) => void;
}

export function createCrystalPlanet(small: boolean): CrystalPlanet {
  const random = createRandom(2026);
  const depth = small ? DEPTH_SMALL : DEPTH;
  const group = new THREE.Group();
  const globe = new THREE.Group();
  const belt = new THREE.Group();
  const uniforms = { uLight: { value: LIGHT }, uTime: { value: 0 }, uRadius: { value: RADIUS } };

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS, 160, 100),
    new THREE.ShaderMaterial({ vertexShader: WORLD_VERT, fragmentShader: BODY_FRAG, uniforms })
  );
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS * 1.09, 96, 64),
    new THREE.ShaderMaterial({
      vertexShader: WORLD_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      uniforms: { uLight: { value: LIGHT }, uFade: { value: 1 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const crystalMaterial = new THREE.ShaderMaterial({ 
    vertexShader: CRYSTAL_VERT,
    fragmentShader: CRYSTAL_FRAG,
    defines: DEFINES,
    uniforms,
  });
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3();
  const side = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  const lean = () => (random() - 0.5) * 0.7;

  // Clusters grow like quartz: a few tall columns in the middle, shorter ones fanning outwards.
  const field = new CrystalField();
  const clusters = small ? 150 : 260;
  for (let c = 0; c < clusters; c++) {
    // Evenly spread directions with jitter, so there are no bald patches.
    const y = 1 - (2 * (c + 0.5)) / clusters;
    const ring = Math.sqrt(1 - y * y);
    const turn = c * 2.399963;
    normal.set(Math.cos(turn) * ring, y, Math.sin(turn) * ring);
    normal.x += (random() - 0.5) * 0.16;
    normal.y += (random() - 0.5) * 0.16;
    normal.z += (random() - 0.5) * 0.16;
    normal.normalize();
    side.crossVectors(normal, Math.abs(normal.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    forward.crossVectors(normal, side);

    const scale = 0.34 + Math.pow(random(), 2.4) * 0.95;
    const pick = random();
    const tint = pick < 0.34 ? CLEAR : pick < 0.64 ? SKY : pick < 0.9 ? SAPPHIRE : VIOLET;
    const members = Math.round((small ? 6 : 8) + random() * (small ? 5 : 9));
    for (let i = 0; i < members; i++) {
      const out = Math.sqrt(i / members);
      const angle = i * 2.4 + random() * 0.9;
      const reach = out * 2.6 * scale;
      const spreadX = Math.cos(angle);
      const spreadZ = Math.sin(angle);
      direction
        .copy(normal)
        .addScaledVector(side, spreadX * out * (0.5 + random() * 0.45))
        .addScaledVector(forward, spreadZ * out * (0.5 + random() * 0.45))
        .normalize();
      const thickness = scale * (0.95 - out * 0.55) * (0.75 + random() * 0.5);
      const length = (6.4 - out * 3.4) * (0.65 + random() * 0.6);
      dummy.position
        .copy(normal)
        .multiplyScalar(RADIUS - 0.5 * scale - (reach * reach) / (2 * RADIUS))
        .addScaledVector(side, spreadX * reach)
        .addScaledVector(forward, spreadZ * reach);
      dummy.quaternion.setFromUnitVectors(up, direction).multiply(spin.setFromAxisAngle(up, random() * 6));
      dummy.scale.setScalar(thickness);
      dummy.updateMatrix();
      field.add(dummy.matrix, tint, length, lean(), lean());
    }
  }
  const crystals = field.build(crystalMaterial);

  // Broken shards drifting above the ground.
  const beltCount = small ? 90 : 190;
  const orbiters = Array.from({ length: beltCount }, () => ({
    angle: random() * Math.PI * 2,
    radius: RADIUS * (1.24 + Math.pow(random(), 1.4) * 0.22),
    height: (random() - 0.5) * 3.4,
    size: 0.12 + Math.pow(random(), 3) * 0.4,
    spin: 0.2 + random() * 0.8,
    phase: random() * 6,
  }));
  const shards = new CrystalField();
  orbiters.forEach(() => shards.add(new THREE.Matrix4(), random() < 0.5 ? CLEAR : SKY, 1.6 + random() * 2.4, lean(), lean()));
  const floating = shards.build(crystalMaterial);
  const layBelt = (time: number) => {
    orbiters.forEach(({ angle, radius, height, size, spin: rate, phase }, i) => {
      const a = angle + time * 0.035;
      dummy.position.set(Math.cos(a) * radius, height, Math.sin(a) * radius);
      dummy.rotation.set(phase + time * rate * 0.6, time * rate, phase * 2);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      floating.setMatrixAt(i, dummy.matrix);
    });
    floating.instanceMatrix.needsUpdate = true;
  };
  layBelt(0);

  belt.rotation.set(1.02, 0, -0.24);
  belt.add(floating);
  globe.add(body, crystals);
  group.add(globe, air, belt);
  group.visible = false;

  return {
    object: group,
    place: (screenY, origin, tanHalfFov) => {
      // The belt reaches above the ground, so show the planet a little before its rim arrives.
      group.visible = screenY > -2.1;
      if (!group.visible) return;
      const target = Math.atan(screenY * tanHalfFov);
      let low = -200;
      let high = 600;
      for (let i = 0; i < 24; i++) {
        const drop = (low + high) / 2;
        const top = Math.asin(RADIUS / Math.hypot(drop, depth)) - Math.atan(drop / depth);
        if (top > target) low = drop;
        else high = drop;
      }
      group.position.set(origin.x, origin.y - (low + high) / 2, origin.z - depth);
      // Rolls towards you as it rises.
      globe.rotation.x = 0.35 + screenY * 0.22;
    },
    update: ({ time }) => {
      if (!group.visible) return;
      uniforms.uTime.value = time;
      globe.rotation.y = time * 0.022;
      layBelt(time);
    },
  };
}
