import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AUTHENTIC_GLB_MODEL_URL, type MT15ColorVariant } from './mt15ColorsData';

interface ThreeShowroomStageProps {
  activeColor: MT15ColorVariant;
  isActiveSection: boolean;
  spinDeg?: number;
  onModeDetected?: (mode: '3d-glb' | 'studio-stage' | 'static-fallback') => void;
  onDragDelta?: (azimuthDeg: number) => void;
}

interface PaintableTargets {
  primary: THREE.MeshStandardMaterial[];
  secondary: THREE.MeshStandardMaterial[];
  rim: THREE.MeshStandardMaterial[];
  fork: THREE.MeshStandardMaterial[];
}

function hasWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

export const ThreeShowroomStage: React.FC<ThreeShowroomStageProps> = ({
  activeColor,
  isActiveSection,
  spinDeg = 45,
  onModeDetected,
  onDragDelta,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(() => !hasWebGLSupport());
  const [glbOrbitActive, setGlbOrbitActive] = useState(false);

  // Refs to update Three.js scene smoothly without tearing down WebGL context
  const activeColorRef = useRef<MT15ColorVariant>(activeColor);
  const isSectionVisibleRef = useRef<boolean>(isActiveSection);
  const spinDegRef = useRef<number>(spinDeg);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const paintTargetsRef = useRef<PaintableTargets>({
    primary: [],
    secondary: [],
    rim: [],
    fork: [],
  });
  const targetColorsRef = useRef({
    primary: new THREE.Color(activeColor.primaryHex),
    secondary: new THREE.Color(activeColor.secondaryHex),
    rim: new THREE.Color(activeColor.rimHex),
    fork: new THREE.Color(activeColor.forkHex),
    ambient: new THREE.Color(activeColor.ambientHex),
  });

  useEffect(() => {
    activeColorRef.current = activeColor;
    targetColorsRef.current.primary.set(activeColor.primaryHex);
    targetColorsRef.current.secondary.set(activeColor.secondaryHex);
    targetColorsRef.current.rim.set(activeColor.rimHex);
    targetColorsRef.current.fork.set(activeColor.forkHex);
    targetColorsRef.current.ambient.set(activeColor.ambientHex);
  }, [activeColor]);

  useEffect(() => {
    isSectionVisibleRef.current = isActiveSection;
    if (isActiveSection) {
      wakeLoopRef.current?.();
    }
  }, [isActiveSection]);

  useEffect(() => {
    spinDegRef.current = spinDeg;
  }, [spinDeg]);

  useEffect(() => {
    if (webglFailed) {
      onModeDetected?.('static-fallback');
      return;
    }
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onModeDetected?.('static-fallback');
      return;
    }

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;
    const maxDpr = width < 768 ? 1.25 : 1.5;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
      onModeDetected?.('static-fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#050505', 0.14);

    // Defer heavy RoomEnvironment PMREM convolution until a binary .glb actually loads
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    // Default front three-quarter showroom camera framing
    camera.position.set(3.2, 1.35, 4.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    // Disable background camera orbit in studio-stage mode so the turntable floor never rotates independently of the static 2D motorcycle frame.
    controls.enabled = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.target.set(0, 0.65, 0);
    controls.minPolarAngle = Math.PI * 0.25;
    controls.maxPolarAngle = Math.PI * 0.55;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.rotateSpeed = 0.52;

    // -----------------------------------------------------------------------
    // 3D SHOWROOM LIGHTING RIG (Fast Lambert + Directional + Floor Pool)
    // -----------------------------------------------------------------------
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.35);
    scene.add(ambientLight);

    const overheadLight = new THREE.DirectionalLight('#ffffff', 1.45);
    overheadLight.position.set(0.15, 5.8, 0.9);
    scene.add(overheadLight);

    const floorBounceLight = new THREE.PointLight(activeColorRef.current.ambientHex, 2.2, 6.0, 1.8);
    floorBounceLight.position.set(0, 0.25, 0.25);
    scene.add(floorBounceLight);

    // -----------------------------------------------------------------------
    // REFLECTIVE DARK OBSIDIAN TURNTABLE (Synced 1-to-1 with 360 bike spin)
    // -----------------------------------------------------------------------
    const turntableGroup = new THREE.Group();
    scene.add(turntableGroup);

    const floorGeo = new THREE.CircleGeometry(3.2, 72);
    const floorMat = new THREE.MeshLambertMaterial({
      color: '#050608',
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.58;
    floorMesh.receiveShadow = false;
    turntableGroup.add(floorMesh);

    const outerRingGeo = new THREE.RingGeometry(1.92, 1.935, 128);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const outerRingMesh = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRingMesh.rotation.x = -Math.PI / 2;
    outerRingMesh.position.y = -0.575;
    turntableGroup.add(outerRingMesh);

    const innerRingGeo = new THREE.RingGeometry(1.38, 1.392, 128);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: activeColorRef.current.ambientHex,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    });
    const innerRingMesh = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRingMesh.rotation.x = -Math.PI / 2;
    innerRingMesh.position.y = -0.574;
    turntableGroup.add(innerRingMesh);

    // 8 Subtle Radial Degree Tick Markers rotating directly beneath the motorcycle
    const tickGeo = new THREE.PlaneGeometry(0.022, 0.14);
    const tickMatDefault = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const tickMatAccent = new THREE.MeshBasicMaterial({
      color: '#FF5A1F',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const tickMesh = new THREE.Mesh(tickGeo, i === 0 ? tickMatAccent : tickMatDefault);
      tickMesh.rotation.x = -Math.PI / 2;
      tickMesh.rotation.z = -ang;
      const radius = 1.93;
      tickMesh.position.set(Math.sin(ang) * radius, -0.573, Math.cos(ang) * radius);
      turntableGroup.add(tickMesh);
    }

    // Subtle floating atmospheric dust motes
    const dustCount = 72;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 7.5;
      dustPositions[i * 3 + 1] = (Math.random() - 0.15) * 3.2;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#cfd6e0',
      size: 0.018,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    turntableGroup.add(dustPoints);

    // -----------------------------------------------------------------------
    // GENUINE GLB AUTO-LOADER (Checks /models/mt15/mt15.glb safely via header)
    // -----------------------------------------------------------------------
    let isDisposed = false;
    let dracoLoader: { dispose: () => void } | null = null;
    let glbGroup: THREE.Group | null = null;

    const tryLoadAuthenticGlb = async () => {
      if (!AUTHENTIC_GLB_MODEL_URL) {
        onModeDetected?.('studio-stage');
        return;
      }

      try {
        const res = await fetch(AUTHENTIC_GLB_MODEL_URL);
        if (!res.ok || isDisposed) {
          onModeDetected?.('studio-stage');
          return;
        }
        const buf = await res.arrayBuffer();
        if (isDisposed || buf.byteLength < 12) {
          onModeDetected?.('studio-stage');
          return;
        }
        const magic = new DataView(buf).getUint32(0, true);
        // Binary glTF ('glTF' = 0x46546C67)
        if (magic !== 0x46546c67) {
          onModeDetected?.('studio-stage');
          return;
        }

        const [{ GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await Promise.all([
          import('three/examples/jsm/loaders/GLTFLoader.js'),
          import('three/examples/jsm/loaders/DRACOLoader.js'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
        ]);
        if (isDisposed || !renderer) return;

        pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
        scene.environment = envTarget.texture;
        roomEnv.dispose();

        const overheadSpot = new THREE.SpotLight('#ffffff', 9.5, 16, Math.PI * 0.26, 0.85, 1.8);
        overheadSpot.position.set(0.15, 5.8, 0.9);
        scene.add(overheadSpot);

        const rimLeft = new THREE.SpotLight('#dbe4f0', 7.5, 14, Math.PI * 0.28, 0.85, 1.7);
        rimLeft.position.set(-4.2, 2.8, -2.5);
        scene.add(rimLeft);

        const rimRight = new THREE.SpotLight('#f2f2f2', 6.5, 14, Math.PI * 0.28, 0.88, 1.7);
        rimRight.position.set(4.5, 2.4, -2.2);
        scene.add(rimRight);

        const draco = new DRACOLoader();
        draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
        dracoLoader = draco;
        const loader = new GLTFLoader();
        loader.setDRACOLoader(draco);

        loader.parse(
          buf,
          '/models/mt15/',
          (gltf) => {
            if (isDisposed) return;
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.6 / maxDim;
            model.scale.setScalar(scale);
            model.position.set(
              -center.x * scale,
              -box.min.y * scale - 0.57,
              -center.z * scale
            );

            const collected: PaintableTargets = {
              primary: [],
              secondary: [],
              rim: [],
              fork: [],
            };

            model.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach((m) => {
                  if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                    const std = m as THREE.MeshStandardMaterial;
                    const key = `${mesh.name} ${std.name}`.toLowerCase();
                    if (/tank|fuel|headlight_cowl|mask|fairing|body/.test(key)) {
                      collected.primary.push(std);
                    } else if (/shroud|scoop|fender|mudguard|tail|panel/.test(key)) {
                      collected.secondary.push(std);
                    } else if (/rim|alloy|wheel_paint/.test(key)) {
                      collected.rim.push(std);
                    } else if (/fork|stanchion|usd/.test(key)) {
                      collected.fork.push(std);
                    }
                  }
                });
              }
            });

            paintTargetsRef.current = collected;
            glbGroup = model;
            scene.add(model);
            // Unlock full 360 deg horizontal rotation and soft shadows when authentic mesh is active
            if (renderer) {
              renderer.shadowMap.enabled = true;
              renderer.shadowMap.type = THREE.PCFSoftShadowMap;
              floorMesh.receiveShadow = true;
              overheadSpot.castShadow = true;
              overheadSpot.shadow.mapSize.set(1024, 1024);
              overheadSpot.shadow.bias = -0.0005;
            }
            controls.enabled = true;
            controls.minAzimuthAngle = -Infinity;
            controls.maxAzimuthAngle = Infinity;
            setGlbOrbitActive(true);
            onModeDetected?.('3d-glb');
          },
          () => {
            if (!isDisposed) onModeDetected?.('studio-stage');
          }
        );
      } catch {
        if (!isDisposed) onModeDetected?.('studio-stage');
      }
    };

    tryLoadAuthenticGlb();

    // -----------------------------------------------------------------------
    // ADAPTIVE RENDER LOOP (60fps during drag/tint lerp, ~24fps idle dust drift)
    // -----------------------------------------------------------------------
    let rafId = 0;
    let isInteracting = false;
    let lastRenderTs = 0;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prevSpherical = new THREE.Spherical();
    const tmpOffsetVec = new THREE.Vector3();
    let lastEmitDeg = 999;

    const handleControlStart = () => { isInteracting = true; };
    const handleControlEnd = () => { isInteracting = false; };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('end', handleControlEnd);

    // Warm up single initial frame asynchronously on next animation frame to prevent scroll stutter
    requestAnimationFrame(() => {
      if (!isDisposed && renderer) {
        renderer.render(scene, camera);
      }
    });

    const animate = (now: number) => {
      if (isDisposed || !isSectionVisibleRef.current || !renderer) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const moved = controls.update();

      // Emit subtle showroom azimuth offset with zero per-frame object allocation
      if (onDragDelta) {
        tmpOffsetVec.subVectors(camera.position, controls.target);
        prevSpherical.setFromVector3(tmpOffsetVec);
        const deg = THREE.MathUtils.radToDeg(prevSpherical.theta);
        if (Math.abs(deg - lastEmitDeg) > 0.05) {
          lastEmitDeg = deg;
          onDragDelta(deg);
        }
      }

      // Smooth color transition for showroom ambiance & GLB body materials
      const tgt = targetColorsRef.current;
      const colorDelta =
        Math.abs(innerRingMat.color.r - tgt.ambient.r) +
        Math.abs(innerRingMat.color.g - tgt.ambient.g) +
        Math.abs(innerRingMat.color.b - tgt.ambient.b);

      floorBounceLight.color.lerp(tgt.ambient, 0.12);
      innerRingMat.color.lerp(tgt.ambient, 0.12);

      // Sync obsidian turntable floor & tick ring smoothly with 360° motorcycle rotation
      let turntableSpinning = false;
      if (!glbGroup) {
        const targetRad = -THREE.MathUtils.degToRad(spinDegRef.current - 45);
        // Shortest-arc modular angle lerp so wrapping 359° -> 0° never whips backward
        const diff = Math.atan2(
          Math.sin(targetRad - turntableGroup.rotation.y),
          Math.cos(targetRad - turntableGroup.rotation.y)
        );
        if (Math.abs(diff) > 0.002) {
          turntableGroup.rotation.y += diff * (prefersReducedMotion ? 1 : 0.22);
          turntableSpinning = true;
        }
      }

      if (glbGroup) {
        const pt = paintTargetsRef.current;
        pt.primary.forEach((m) => m.color.lerp(tgt.primary, 0.09));
        pt.secondary.forEach((m) => m.color.lerp(tgt.secondary, 0.09));
        pt.fork.forEach((m) => m.color.lerp(tgt.fork, 0.09));
        pt.rim.forEach((m) => m.color.lerp(tgt.rim, 0.09));
      }

      const activeMotion = isInteracting || moved || turntableSpinning || colorDelta > 0.004;
      if (!activeMotion && (prefersReducedMotion || now - lastRenderTs < 42)) {
        return;
      }
      lastRenderTs = now;

      // Slow ambient drift of studio dust motes
      if (!prefersReducedMotion) {
        dustPoints.rotation.y += 0.00055;
      }

      renderer.render(scene, camera);
    };

    wakeLoopRef.current = () => {
      if (!isDisposed && rafId === 0) {
        rafId = requestAnimationFrame(animate);
      }
    };

    if (isSectionVisibleRef.current) {
      rafId = requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      if (isDisposed || !renderer) return;
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      wakeLoopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('end', handleControlEnd);
      controls.dispose();
      dracoLoader?.dispose();
      renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          (mesh.material as THREE.Material).dispose();
        }
      });

      envTarget?.dispose();
      pmremGenerator?.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [webglFailed, onModeDetected, onDragDelta]);

  if (webglFailed) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        cursor: glbOrbitActive ? 'grab' : 'default',
      }}
    />
  );
};
