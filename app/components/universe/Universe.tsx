'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import CosmosBackground from '../CosmosBackground';
import { damp, getJourneyPosition } from '@/app/lib/journey';
import {
  createAsteroids,
  createBlackHole,
  createDust,
  createGalaxy,
  createPlanet,
  createSky,
  createStars,
  SceneObject,
} from './objects';
import { createCrystalPlanet } from './crystal-planet';

/** World units flown per section. */
const STATION_LENGTH = 160;
const FOV = 50;
/** How much the scene darkens behind text sections (0 to 1). */
const READING_DIM = 0.55;

/** Gentle curve so the flight drifts instead of running on a rail. */
const FLIGHT_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(-7, 3, -1),
  new THREE.Vector3(8, -4, -2),
  new THREE.Vector3(0, 2, -3),
  new THREE.Vector3(-9, -2, -4),
  new THREE.Vector3(4, 5, -5),
  new THREE.Vector3(0, 0, -6),
]);

function createLandmarks(small: boolean): SceneObject[] {
  const side = small ? 0.4 : 1;
  return [
    // Launch: behind the headline's right side
    createBlackHole(new THREE.Vector3(small ? 8 : 27, small ? 33 : 3, small ? -118 : -92), small ? 2.7 : 3.5, small ? 72 : 110),
    // Origin
    createPlanet({
      center: new THREE.Vector3(-80 * side, small ? 74 : 40, -385),
      radius: 20,
      colors: ['#131c44', '#4a68c4', '#d5def8'],
      bands: 1,
      tilt: [0.34, 0, -0.38],
      rings: { inner: 27, outer: 47 },
    }),
    // Toolkit: straight through the belt
    createAsteroids(new THREE.Vector3(0, 0, -470), small ? 170 : 380),
    // Trajectory
    createPlanet({
      center: new THREE.Vector3(82 * side, -30, -735),
      radius: 27,
      colors: ['#1b1220', '#6d4c5c', '#d9b096'],
      bands: 0,
      tilt: [0.1, 0, 0.3],
    }),
    // Missions and Transmission: the destination, growing for the rest of the page
    createGalaxy(new THREE.Vector3(150 * side, 66, -1200), 112, small ? 9000 : 24000),
  ];
}

/**
 * Full-page 3D backdrop. Scrolling flies a camera through space, past one landmark per
 * section, and ends above a crystal planet that rises with the footer. Between scrolls it keeps drifting, and it leans with the pointer.
 *
 * - Falls back to the 2D CosmosBackground when WebGL is unavailable.
 * - With reduced motion there is no flight: each section gets a still view.
 * - Lowers its own resolution on slow GPUs and stops while the tab is hidden.
 */
export default function Universe() {
  const hostRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setUnsupported(true);
      return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;

    // Shaders output display values directly.
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 1);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 2000);
    const sun = new THREE.DirectionalLight('#dfe6ff', 2.6);
    sun.position.set(-0.72, 0.5, 0.48);
    scene.add(sun, new THREE.AmbientLight('#4a5fae', 0.9));

    const crystalPlanet = createCrystalPlanet(small);
    const objects = [
      crystalPlanet,
      createSky(renderer, small ? 1024 : 2048),
      createStars(small ? 2600 : 6500),
      createDust(small ? 140 : 320),
      ...createLandmarks(small),
    ];
    objects.forEach(({ object }) => scene.add(object));

    let width = 0;
    let height = 0;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    let sectionTops: number[] = [];
    let pageHeight = 0;
    let horizonTop = Infinity;
    let progressTargets: HTMLElement[] = [];

    const measure = () => {
      sectionTops = Array.from(
        document.querySelectorAll<HTMLElement>('main section[id]'),
        (section) => section.getBoundingClientRect().top + window.scrollY
      );
      progressTargets = Array.from(document.querySelectorAll<HTMLElement>('[data-page-progress]'));
      const horizon = document.querySelector('[data-horizon]');
      horizonTop = horizon ? horizon.getBoundingClientRect().top + window.scrollY : Infinity;
      pageHeight = document.documentElement.scrollHeight;
    };

    const resize = () => {
      // clientHeight of the fixed host ignores mobile toolbars sliding in and out.
      width = host.clientWidth;
      height = host.clientHeight;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const readJourney = () => {
      const position = getJourneyPosition(sectionTops, window.scrollY, window.innerHeight, pageHeight);
      return reduceMotion ? Math.floor(position + 0.001) : position;
    };

    let publishedProgress = '';
    const publishPageProgress = () => {
      const scrollable = pageHeight - window.innerHeight;
      const value = scrollable > 0 ? Math.min(1, window.scrollY / scrollable).toFixed(4) : '0';
      if (value === publishedProgress) return;
      publishedProgress = value;
      for (const target of progressTargets) target.style.setProperty('--page-progress', value);
    };

    measure();
    resize();

    const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
    let journey = readJourney();
    let speed = 0;
    let time = 0;
    const base = new THREE.Vector3();

    const render = (delta: number) => {
      const target = readJourney();
      const previous = journey;
      journey = reduceMotion ? target : damp(journey, target, 5, delta);
      const rawSpeed = delta > 0 && !reduceMotion ? (journey - previous) / delta : 0;
      speed = damp(speed, THREE.MathUtils.clamp(rawSpeed * 1.3, -1, 1), 6, delta);
      pointer.easedX = damp(pointer.easedX, pointer.x, 2.5, delta);
      pointer.easedY = damp(pointer.easedY, pointer.y, 2.5, delta);

      // Weightless drift: slow waves with unrelated periods, so it never visibly repeats.
      const drift = reduceMotion ? 0 : 1;
      const swayX = drift * (Math.sin(time * 0.21) * 1.5 + Math.sin(time * 0.083 + 2) * 1.1);
      const swayY = drift * (Math.sin(time * 0.17 + 1) * 1.2 + Math.sin(time * 0.061) * 0.9);
      const creep = drift * time * 0.9;

      FLIGHT_PATH.getPoint(THREE.MathUtils.clamp(journey / 6, 0, 1), base);
      camera.position.set(
        base.x + swayX + pointer.easedX * 3.2,
        base.y + swayY - pointer.easedY * 2.2,
        -journey * STATION_LENGTH
      );
      camera.rotation.set(
        -pointer.easedY * 0.035 + drift * Math.sin(time * 0.13) * 0.008 - speed * 0.02,
        -pointer.easedX * 0.05 + drift * Math.sin(time * 0.11 + 0.7) * 0.01,
        drift * Math.sin(time * 0.09) * 0.018 + Math.sin(journey * 1.9) * 0.05 * drift
      );
      const fov = FOV + Math.abs(speed) * 9;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }

      base.z = camera.position.z;
      const horizonY = 1 - (2 * (horizonTop - window.scrollY)) / height;
      crystalPlanet.place(horizonY, base, Math.tan(THREE.MathUtils.degToRad(FOV / 2)));

      const state = {
        time,
        travel: journey * STATION_LENGTH + creep,
        speed,
        pointScale: (height * pixelRatio) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))),
        camera,
      };
      for (const { update } of objects) update?.(state);
      renderer.render(scene, camera);
      if (veilRef.current) {
        // Full brightness behind the headline, dimmed behind the sections people read.
        // The finale gets its light back as the crystal planet rises.
        const finale = THREE.MathUtils.smoothstep(horizonY, -0.7, 0.3);
        veilRef.current.style.opacity = (
          THREE.MathUtils.smoothstep(journey, 0.35, 1) * READING_DIM * (1 - finale * 0.8)
        ).toFixed(3);
      }
      publishPageProgress();
    };

    let frame = 0;
    let last = 0;
    let slowFrames = 0;

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const elapsed = last ? (now - last) / 1000 : 0;
      last = now;
      const delta = Math.min(elapsed, 0.1);
      time += delta;

      // Trade sharpness for smoothness when the GPU cannot keep up.
      // Resizing clears the canvas, so this has to happen before drawing.
      slowFrames = elapsed > 0.026 && elapsed < 0.5 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
      if (slowFrames > 24 && pixelRatio > 0.6) {
        pixelRatio = Math.max(0.6, pixelRatio * 0.78);
        slowFrames = 0;
        resize();
      }
      render(delta);
    };

    const start = () => {
      if (frame || reduceMotion) return;
      last = 0;
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const onVisibility = () => (document.hidden ? stop() : start());
    const onResize = () => {
      measure();
      resize();
      render(0);
    };
    const onStillScroll = () => render(0);
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      stop();
      delete document.documentElement.dataset.universe;
      setUnsupported(true);
    };

    const pageObserver = new ResizeObserver(() => {
      measure();
      if (reduceMotion) render(0);
    });
    pageObserver.observe(document.body);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    if (reduceMotion) {
      window.addEventListener('scroll', onStillScroll, { passive: true });
    } else {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    render(0);
    host.dataset.ready = 'true';
    document.documentElement.dataset.universe = 'on';
    start();

    return () => {
      stop();
      delete document.documentElement.dataset.universe;
      pageObserver.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onStillScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh || node instanceof THREE.Points || node instanceof THREE.LineSegments) {
          node.geometry.dispose();
          (node.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  if (unsupported) return <CosmosBackground />;

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none bg-black">
      <div ref={hostRef} className="universe absolute inset-0" />
      <div ref={veilRef} className="absolute inset-0 bg-black opacity-0" />
    </div>
  );
}
