"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface HeroRouteSpec {
  id: string;
  label: string;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  probability: number;
  tier: "High Intent" | "Medium Intent" | "Low Intent";
  driver: string;
  latencyMs: number;
}

export const HERO_ROUTES: HeroRouteSpec[] = [
  {
    id: "LHRJFK",
    label: "LHR → JFK",
    fromLat: 51.47,
    fromLon: -0.45,
    toLat: 40.64,
    toLon: -73.78,
    probability: 0.842,
    tier: "High Intent",
    driver: "short_notice_booking (+0.28)",
    latencyMs: 14.2,
  },
  {
    id: "KULSIN",
    label: "KUL → SIN",
    fromLat: 2.74,
    fromLon: 101.7,
    toLat: 1.36,
    toLon: 103.99,
    probability: 0.786,
    tier: "High Intent",
    driver: "ancillary_bundle_count (+0.24)",
    latencyMs: 11.8,
  },
  {
    id: "SYDMEL",
    label: "SYD → MEL",
    fromLat: -33.94,
    fromLon: 151.18,
    toLat: -37.67,
    toLon: 144.84,
    probability: 0.714,
    tier: "High Intent",
    driver: "direct_web_channel (+0.19)",
    latencyMs: 12.4,
  },
  {
    id: "AKLKUL",
    label: "AKL → KUL",
    fromLat: -37.0,
    fromLon: 174.79,
    toLat: 2.74,
    toLon: 101.7,
    probability: 0.284,
    tier: "Low Intent",
    driver: "extreme_lead_time (-0.31)",
    latencyMs: 13.6,
  },
];

const EXTRA_HUBS: Array<[number, number]> = [
  [25.25, 55.36], // DXB
  [35.77, 140.39], // NRT
  [33.94, -118.41], // LAX
  [39.85, -104.67], // DEN
];

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export function AviationGlobe3D({ activeRoute }: { activeRoute: HeroRouteSpec }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetRotRef = useRef<{ x: number; y: number }>({ x: 0.25, y: 0.8 });
  const isDraggingRef = useRef(false);
  const [webglFailed, setWebglFailed] = useState(false);

  // Smoothly orient globe toward selected route corridor
  useEffect(() => {
    const midLon = (activeRoute.fromLon + activeRoute.toLon) / 2;
    const midLat = (activeRoute.fromLat + activeRoute.toLat) / 2;
    targetRotRef.current = {
      x: THREE.MathUtils.clamp(midLat * 0.012, -0.65, 0.65),
      y: -((midLon + 90) * Math.PI) / 180,
    };
  }, [activeRoute]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 5.2);

    // Soft studio lighting
    const ambient = new THREE.AmbientLight(0xfcfbf8, 1.4);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x1f5e5b, 0.8);
    rimLight.position.set(-5, -3, -4);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const RADIUS = 1.65;

    // 1. Warm mineral inner core
    const coreGeo = new THREE.SphereGeometry(RADIUS, 48, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xebe6dc,
      roughness: 0.88,
      metalness: 0.05,
      transparent: true,
      opacity: 0.92,
    });
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // 2. Botanical teal wireframe architectural graticule
    const wireGeo = new THREE.SphereGeometry(RADIUS + 0.012, 26, 18);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1f5e5b,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    // 3. Outer orbital ring
    const ringGeo = new THREE.RingGeometry(RADIUS + 0.34, RADIUS + 0.355, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1f5e5b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.3;
    ringMesh.rotation.y = 0.2;
    globeGroup.add(ringMesh);

    // 4. Airport beacons
    const hubGeo = new THREE.SphereGeometry(0.036, 16, 16);
    const hubMat = new THREE.MeshBasicMaterial({ color: 0x1f5e5b });
    const activeHubMat = new THREE.MeshBasicMaterial({ color: 0x2d6a4f });

    const allCoords: Array<[number, number, boolean]> = [...EXTRA_HUBS.map(([la, lo]) => [la, lo, false] as [number, number, boolean])];
    HERO_ROUTES.forEach((r) => {
      allCoords.push([r.fromLat, r.fromLon, r.id === activeRoute.id]);
      allCoords.push([r.toLat, r.toLon, r.id === activeRoute.id]);
    });

    allCoords.forEach(([lat, lon, isActive]) => {
      const m = new THREE.Mesh(hubGeo, isActive ? activeHubMat : hubMat);
      m.position.copy(latLonToVec3(lat, lon, RADIUS + 0.02));
      globeGroup.add(m);
    });

    // 5. Curved 3D great-circle flight arcs + animated pulse particles
    interface MovingPulse {
      curve: THREE.QuadraticBezierCurve3;
      mesh: THREE.Mesh;
      speed: number;
      offset: number;
    }
    const pulses: MovingPulse[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.044, 14, 14);

    HERO_ROUTES.forEach((r, idx) => {
      const start = latLonToVec3(r.fromLat, r.fromLon, RADIUS + 0.02);
      const end = latLonToVec3(r.toLat, r.toLon, RADIUS + 0.02);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const arcHeight = RADIUS + 0.38 + start.distanceTo(end) * 0.22;
      mid.normalize().multiplyScalar(arcHeight);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const pts = curve.getPoints(48);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);

      const color =
        r.tier === "High Intent"
          ? 0x2d6a4f
          : r.tier === "Medium Intent"
          ? 0xb0722b
          : 0xb44c43;

      const lineMat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: r.id === activeRoute.id ? 0.95 : 0.45,
      });
      globeGroup.add(new THREE.Line(lineGeo, lineMat));

      const pulseMat = new THREE.MeshBasicMaterial({ color });
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      globeGroup.add(pulseMesh);
      pulses.push({
        curve,
        mesh: pulseMesh,
        speed: 0.22 + idx * 0.04,
        offset: idx * 0.25,
      });
    });

    // Pointer drag-to-orbit
    let prevX = 0;
    let prevY = 0;
    const onPointerDown = (e: PointerEvent) => {
      isDraggingRef.current = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotRef.current.y += dx * 0.008;
      targetRotRef.current.x = THREE.MathUtils.clamp(
        targetRotRef.current.x + dy * 0.006,
        -0.8,
        0.8
      );
    };
    const onPointerUp = () => {
      isDraggingRef.current = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (!isDraggingRef.current) {
        targetRotRef.current.y += 0.0022;
      }

      globeGroup.rotation.y += (targetRotRef.current.y - globeGroup.rotation.y) * 0.06;
      globeGroup.rotation.x += (targetRotRef.current.x - globeGroup.rotation.x) * 0.06;
      ringMesh.rotation.z = elapsed * 0.12;

      pulses.forEach((p) => {
        const t = (elapsed * p.speed + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPoint(t));
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.dispose();
    };
  }, [activeRoute.id]);

  if (webglFailed) {
    return (
      <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-[#e4dfd5] bg-[#f4f1ea] text-xs text-[#5c6660]">
        3D Interactive Route Globe ({activeRoute.label})
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-[380px] w-full cursor-grab active:cursor-grabbing sm:h-[420px]"
      aria-label="Interactive 3D Global Airline Booking Intent Globe"
    />
  );
}
