/** GLSL for the universe backdrop. Colours are written as display (sRGB) values. */

export const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0, amp = 0.5;
    for (int i = 0; i < 5; i++) { sum += amp * noise(p); p = p * 2.03 + 11.7; amp *= 0.5; }
    return sum;
  }
`;

export const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Baked once into a texture at start-up; sampling it afterwards is almost free. */
export const NEBULA_FRAG = /* glsl */ `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float lon = vUv.x * 6.2831853, lat = (vUv.y - 0.5) * 3.1415927;
    vec3 d = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
    vec3 warp = vec3(fbm(d * 2.1), fbm(d * 2.1 + 5.2), fbm(d * 2.1 + 9.4)) - 0.5;
    float cloud = fbm(d * 2.6 + warp * 2.4);
    float wisps = fbm(d * 7.0 + warp * 3.0);
    float dust = smoothstep(0.44, 0.7, fbm(d * 4.2 - warp * 2.0 + 21.0));
    float glow = smoothstep(0.42, 0.82, cloud) * (0.55 + 0.75 * wisps);
    float hue = smoothstep(0.35, 0.65, fbm(d * 1.4 + 3.0));
    vec3 col = mix(vec3(0.13, 0.25, 0.72), vec3(0.36, 0.17, 0.62), hue);
    col = mix(col, vec3(0.42, 0.62, 1.0), smoothstep(0.62, 0.9, cloud) * 0.6);
    col = col * pow(glow, 1.35) * (1.0 - 0.8 * dust) * 0.62;
    gl_FragColor = vec4(col + vec3(0.006, 0.009, 0.022), 1.0);
  }
`;

export const SKY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
export const SKY_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uGain;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * uGain, 1.0); }
`;

/** Endless star field: each star wraps around in depth as the camera travels. */
export const STAR_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  uniform float uTravel, uDepth, uTime, uScale;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.z = -mod(p.z - uTravel, uDepth);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float dist = max(-mv.z, 0.1);
    float size = aSize * uScale / dist;
    gl_PointSize = clamp(size, 1.4, 26.0);
    float twinkle = 0.78 + 0.22 * sin(uTime * (0.5 + aPhase * 1.6) + aPhase * 40.0);
    vAlpha = twinkle * min(1.0, 0.3 + size / 2.4)
      * smoothstep(uDepth, uDepth * 0.72, -p.z) * smoothstep(2.0, 16.0, -p.z);
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
  }
`;
export const STAR_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = exp(-d * d * 5.0) * smoothstep(1.0, 0.7, d);
    gl_FragColor = vec4(vColor + exp(-d * d * 18.0) * 0.4, a * vAlpha);
  }
`;

/** Near dust drawn as lines: dots at rest, streaks while scrolling. */
export const DUST_VERT = /* glsl */ `
  attribute float aEnd;
  uniform float uTravel, uDepth, uSpeed;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.z = -mod(p.z - uTravel, uDepth);
    float fade = smoothstep(uDepth, uDepth * 0.55, -p.z) * smoothstep(3.0, 14.0, -p.z);
    p.z -= aEnd * (0.12 + abs(uSpeed) * 9.0);
    vAlpha = fade * (1.0 - aEnd * 0.9) * (0.16 + min(abs(uSpeed), 1.0) * 0.5);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
export const DUST_FRAG = /* glsl */ `
  varying float vAlpha;
  void main() { gl_FragColor = vec4(0.72, 0.82, 1.0, vAlpha); }
`;

export const WORLD_VERT = /* glsl */ `
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vLocal;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vLocal = position;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/**
 * Black hole: light rays are traced through curved space, so the far side of the
 * disk bends up and over the shadow. Units are Schwarzschild radii.
 */
export const BLACK_HOLE_FRAG = /* glsl */ `
  uniform vec3 uCenter;
  uniform mat3 uTilt;
  uniform float uRadius, uTime;
  varying vec3 vWorld;
  ${NOISE}
  const float INNER = 2.6;
  const float OUTER = 9.0;

  vec4 disk(vec3 p, vec3 dir) {
    float r = length(p.xz);
    float t = (r - INNER) / (OUTER - INNER);
    if (t < 0.0 || t > 1.0) return vec4(0.0);
    float spin = uTime * 1.6 / pow(r, 1.5) + 7.0 / r;
    float c = cos(spin), s = sin(spin);
    vec2 q = mat2(c, -s, s, c) * p.xz;
    vec2 ring = q / r;
    float streaks = fbm(vec3(ring * 2.6, r * 2.8));
    float fine = noise(vec3(ring * 5.0, r * 11.0));
    float density = smoothstep(0.0, 0.05, t) * pow(1.0 - t, 1.5) * (0.25 + 1.5 * streaks * streaks + 0.35 * fine);
    vec3 orbit = normalize(vec3(-p.z, 0.0, p.x));
    float beam = pow(1.0 + 0.5 * dot(orbit, -dir), 3.0);
    vec3 col = mix(vec3(1.0, 0.97, 0.93), vec3(0.45, 0.62, 1.0), smoothstep(0.0, 0.3, t));
    col = mix(col, vec3(0.2, 0.28, 0.86), smoothstep(0.25, 0.85, t));
    return vec4(col * density * beam * 1.9, clamp(density * 1.3, 0.0, 0.92));
  }

  void main() {
    vec3 dir = uTilt * normalize(vWorld - cameraPosition);
    vec3 pos = uTilt * (cameraPosition - uCenter) / uRadius;

    // Skip ahead to where gravity matters.
    float b = dot(pos, dir), k = b * b - dot(pos, pos) + 144.0;
    if (k < 0.0) discard;
    pos += dir * max(0.0, -b - sqrt(k));

    vec3 vel = dir;
    vec3 am = cross(pos, vel);
    float h2 = dot(am, am);
    vec3 col = vec3(0.0);
    float alpha = 0.0, nearest = 100.0;

    for (int i = 0; i < STEPS; i++) {
      float r = length(pos);
      nearest = min(nearest, r);
      if (r < 1.0) { alpha = 1.0; break; }
      if (r > 12.6 || alpha > 0.98) break;
      float dt = clamp(r * (r < 3.5 ? 0.075 : 0.14), 0.04, 0.9);
      vec3 next = pos + vel * dt;
      if (pos.y * next.y < 0.0) {
        vec3 hit = mix(pos, next, pos.y / (pos.y - next.y));
        vec4 d = disk(hit, normalize(vel));
        col += (1.0 - alpha) * d.rgb;
        alpha += (1.0 - alpha) * d.a;
      }
      vel += -1.5 * h2 * next / pow(max(r, 1.0), 5.0) * dt;
      pos = next;
    }
    float halo = exp(-max(nearest - 1.5, 0.0) * 1.15) * 0.16 * (1.0 - alpha);
    col += vec3(0.35, 0.5, 1.0) * halo;
    float edge = smoothstep(12.0, 7.0, sqrt(h2));
    gl_FragColor = vec4((1.0 - exp(-col * 1.25)) * edge, alpha * edge);
  }
`;

export const PLANET_FRAG = /* glsl */ `
  uniform vec3 uLight, uDeep, uMid, uPale;
  uniform float uRadius, uBands, uFade;
  varying vec3 vWorld, vNormalW, vLocal;
  ${NOISE}
  void main() {
    vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld), p = vLocal / uRadius;
    float turb = fbm(p * vec3(2.2, 5.0, 2.2));
    float gas = 0.5 + 0.5 * sin(p.y * 17.0 + turb * 5.0);
    gas = mix(gas, fbm(p * vec3(3.0, 16.0, 3.0)), 0.5);
    float rock = fbm(p * 3.2 + fbm(p * 7.0) * 1.4);
    float craters = smoothstep(0.55, 0.42, noise(p * 9.0)) * 0.25;
    float tone = mix(rock * 1.25 - craters, gas, uBands);
    vec3 col = mix(uDeep, uMid, smoothstep(0.2, 0.55, tone));
    col = mix(col, uPale, smoothstep(0.55, 0.9, tone));
    float lit = smoothstep(-0.12, 0.95, dot(n, uLight));
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.2);
    vec3 air = vec3(0.36, 0.52, 1.0) * rim * (0.15 + 1.1 * smoothstep(-0.35, 0.6, dot(n, uLight)));
    gl_FragColor = vec4(col * lit + air, uFade);
  }
`;

export const ATMOSPHERE_FRAG = /* glsl */ `
  uniform vec3 uLight;
  uniform float uFade;
  varying vec3 vWorld, vNormalW, vLocal;
  void main() {
    vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld);
    float a = pow(clamp(dot(n, -v) * 2.0, 0.0, 1.0), 2.4) * smoothstep(-0.5, 0.7, dot(n, uLight));
    gl_FragColor = vec4(vec3(0.3, 0.46, 1.0), a * 0.75 * uFade);
  }
`;

export const RINGS_FRAG = /* glsl */ `
  uniform vec3 uLight, uCenter;
  uniform float uInner, uOuter, uPlanetRadius, uFade;
  varying vec3 vWorld, vNormalW, vLocal;
  ${NOISE}
  void main() {
    float t = (length(vLocal.xy) - uInner) / (uOuter - uInner);
    float bands = noise(vec3(t * 22.0, 1.0, 1.0)) * 0.6 + noise(vec3(t * 90.0, 4.0, 2.0)) * 0.4;
    float gap = 1.0 - smoothstep(0.02, 0.0, abs(t - 0.62) - 0.02);
    float a = smoothstep(0.0, 0.05, t) * smoothstep(1.0, 0.92, t) * (0.12 + bands * 0.85) * gap;
    // Shadow the planet casts across its own rings.
    vec3 rel = vWorld - uCenter;
    float along = dot(rel, uLight);
    float off = length(rel - uLight * along);
    float shade = along < 0.0 ? smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.06, off) : 1.0;
    gl_FragColor = vec4(mix(vec3(0.42, 0.5, 0.78), vec3(0.86, 0.9, 1.0), bands) * (0.06 + 0.94 * shade), a * 0.85 * uFade);
  }
`;

export const GALAXY_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  uniform float uScale, uFade;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uScale / max(-mv.z, 1.0), 1.2, 60.0);
    vColor = aColor;
    vAlpha = uFade * (aSize > 6.0 ? 0.07 : 0.6);
    gl_Position = projectionMatrix * mv;
  }
`;
