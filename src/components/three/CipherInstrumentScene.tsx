"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PortfolioProject } from "@/data/portfolioData";

export interface ChamberTelemetry {
  z: number;
  degree: number;
  lightBlend: number;
  nearestIndex: number;
  fps: number;
}

interface CipherInstrumentSceneProps {
  projects: PortfolioProject[];
  chamberZs: number[];
  hasEntered: boolean;
  targetZ: number;
  explodedIndex: number;
  isMobile: boolean;
  reducedMotion: boolean;
  onEnter: () => void;
  onSelectSpecimen: (idx: number) => void;
  onCollapseExploded: () => void;
  onScrollDelta: (deltaZ: number) => void;
  onTelemetry: (t: ChamberTelemetry) => void;
}

const PLATE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uReduced;
  void main() {
    vUv = uv;
    vec3 p = position;
    float wave = uReduced > 0.5 ? 0.0 : sin(uv.y * 3.14159) * uVelocity * 0.42 + sin(uv.x * 4.0 + uTime * 1.2) * 0.018;
    p.z += wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const PLATE_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uTex;
  uniform float uVelocity;
  uniform float uOpacity;
  void main() {
    float shift = abs(uVelocity) * 0.013;
    float r = texture2D(uTex, vUv + vec2(shift, 0.0)).r;
    float g = texture2D(uTex, vUv).g;
    float b = texture2D(uTex, vUv - vec2(shift, 0.0)).b;
    gl_FragColor = vec4(r, g, b, uOpacity);
  }
`;

function buildSchematicTexture(project: PortfolioProject): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 540;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1b1814";
  ctx.fillRect(0, 0, 960, 540);
  ctx.strokeStyle = "#c87b42";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 888, 468);
  ctx.fillStyle = "#c87b42";
  ctx.font = "500 18px monospace";
  ctx.fillText(`CHAMBER ${project.index} // ${project.repoName.toUpperCase()}`, 72, 92);
  ctx.fillStyle = "#f2ede4";
  ctx.font = "400 40px Georgia, serif";
  ctx.fillText(project.title, 72, 148);
  ctx.font = "400 19px monospace";
  project.highlights.slice(0, 4).forEach((line, idx) => {
    const truncated = line.length > 68 ? line.slice(0, 65) + "..." : line;
    ctx.strokeStyle = "rgba(242,237,228,0.16)";
    ctx.beginPath();
    ctx.moveTo(72, 222 + idx * 62);
    ctx.lineTo(888, 222 + idx * 62);
    ctx.stroke();
    ctx.fillStyle = "#e6dfd4";
    ctx.fillText(`0${idx + 1} · ${truncated}`, 72, 210 + idx * 62);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildLogicPlaneTexture(project: PortfolioProject): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 540;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(22, 19, 16, 0.92)";
  ctx.fillRect(0, 0, 960, 540);
  ctx.strokeStyle = "#c87b42";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 920, 500);

  ctx.fillStyle = "#c87b42";
  ctx.font = "500 18px monospace";
  ctx.fillText(`PLANE 02 // ENGINEERING ARCHITECTURE — ${project.repoName.toUpperCase()}`, 52, 74);

  const lines = [
    `ARCHITECTURE: ${project.architecture}`,
    `IMPLEMENTED:  ${project.implementation}`,
    `STACK:        ${project.stack.slice(0, 6).join(" · ")}`,
  ];

  let y = 148;
  ctx.font = "400 19px monospace";
  lines.forEach((raw) => {
    const words = raw.split(" ");
    let current = "";
    const wrapped: string[] = [];
    words.forEach((w) => {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > 840) {
        wrapped.push(current);
        current = w;
      } else {
        current = test;
      }
    });
    if (current) wrapped.push(current);

    ctx.fillStyle = "#f2ede4";
    wrapped.slice(0, 3).forEach((ln) => {
      ctx.fillText(ln, 52, y);
      y += 28;
    });
    y += 26;
    ctx.strokeStyle = "rgba(200,123,66,0.25)";
    ctx.beginPath();
    ctx.moveTo(52, y - 14);
    ctx.lineTo(908, y - 14);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function CipherInstrumentScene({
  projects,
  chamberZs,
  hasEntered,
  targetZ,
  explodedIndex,
  isMobile,
  reducedMotion,
  onEnter,
  onSelectSpecimen,
  onCollapseExploded,
  onScrollDelta,
  onTelemetry,
}: CipherInstrumentSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync reactive React props into animation loop refs without tearing down WebGL context
  const stateRef = useRef({
    hasEntered,
    targetZ,
    explodedIndex,
    isMobile,
    reducedMotion,
    onEnter,
    onSelectSpecimen,
    onCollapseExploded,
    onScrollDelta,
    onTelemetry,
  });
  stateRef.current = {
    hasEntered,
    targetZ,
    explodedIndex,
    isMobile,
    reducedMotion,
    onEnter,
    onSelectSpecimen,
    onCollapseExploded,
    onScrollDelta,
    onTelemetry,
  };

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, stateRef.current.isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const darkBg = new THREE.Color("#11100e");
    const lightBg = new THREE.Color("#eae5dc");
    const bgColor = darkBg.clone();
    scene.background = bgColor;
    scene.fog = new THREE.Fog("#11100e", 7, 34);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    camera.position.set(0, 0, 12);

    const ambientLight = new THREE.AmbientLight("#d6cfc3", 0.55);
    const grazingLight = new THREE.SpotLight("#e8a878", 52, 40, Math.PI / 3.4, 0.55, 1.3);
    grazingLight.position.set(4, 6, 12);
    scene.add(ambientLight, grazingLight, grazingLight.target);

    // Instanced bronze & fluted glass corridor baffles
    const chamberGroup = new THREE.Group();
    scene.add(chamberGroup);

    const bronzeFinMat = new THREE.MeshStandardMaterial({
      color: "#2b241d",
      metalness: 0.78,
      roughness: 0.36,
    });
    const glassFinMat = new THREE.MeshStandardMaterial({
      color: "#c8c0b4",
      metalness: 0.25,
      roughness: 0.18,
      transparent: true,
      opacity: 0.2,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: "#12110e",
      metalness: 0.25,
      roughness: 0.84,
    });
    const floorGeo = new THREE.PlaneGeometry(40, 160);
    const floorPlane = new THREE.Mesh(floorGeo, floorMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.set(0, -2.15, -45);
    chamberGroup.add(floorPlane);

    const finGeo = new THREE.BoxGeometry(0.06, 5.2, 1.45);
    const edgeRingMat = new THREE.MeshBasicMaterial({
      color: "#564c40",
      transparent: true,
      opacity: 0.32,
    });
    const ringGeo = new THREE.TorusGeometry(4.6, 0.012, 8, 72);

    const count = 28;
    const bronzeInst = new THREE.InstancedMesh(finGeo, bronzeFinMat, 19);
    const glassInst = new THREE.InstancedMesh(finGeo, glassFinMat, 9);
    const ringInst = new THREE.InstancedMesh(ringGeo, edgeRingMat, count);
    const dummy = new THREE.Object3D();
    let bi = 0;
    let gi = 0;

    for (let i = 0; i < count; i++) {
      const z = 7 - i * 3.85;
      const side = i % 2 === 0 ? -1 : 1;
      dummy.position.set(side * (3.2 + (i % 3) * 0.45), 0.35, z);
      dummy.rotation.set(0, side * -0.18, 0);
      dummy.updateMatrix();
      if (i % 3 === 1 && gi < 9) glassInst.setMatrixAt(gi++, dummy.matrix);
      else if (bi < 19) bronzeInst.setMatrixAt(bi++, dummy.matrix);

      dummy.position.set(Math.sin(i * 0.4) * 0.6, 0.1, z - 1.5);
      dummy.rotation.set(0, 0, i * 0.12);
      dummy.updateMatrix();
      ringInst.setMatrixAt(i, dummy.matrix);
    }
    chamberGroup.add(bronzeInst, glassInst, ringInst);

    const texLoader = new THREE.TextureLoader();
    const disposables: Array<{ dispose: () => void }> = [
      envTarget,
      pmrem,
      bronzeFinMat,
      glassFinMat,
      floorMat,
      floorGeo,
      finGeo,
      edgeRingMat,
      ringGeo,
    ];

    const frontGeo = new THREE.PlaneGeometry(3.2, 1.8, 20, 14);
    const midGeo = new THREE.PlaneGeometry(3.15, 1.77);
    const frameBox = new THREE.BoxGeometry(3.24, 1.84, 0.02);
    const frameEdgesGeo = new THREE.EdgesGeometry(frameBox);
    const backBox = new THREE.BoxGeometry(3.32, 1.92, 0.04);
    const backEdgesGeo = new THREE.EdgesGeometry(backBox);
    disposables.push(frontGeo, midGeo, frameBox, frameEdgesGeo, backBox, backEdgesGeo);

    const specimenGroups: Array<{
      group: THREE.Group;
      frontMesh: THREE.Mesh;
      middleMesh: THREE.Mesh;
      backMesh: THREE.LineSegments;
      shaderMat: THREE.ShaderMaterial;
      frameMat: THREE.LineBasicMaterial;
      logicMat: THREE.MeshBasicMaterial;
      backMat: THREE.LineBasicMaterial;
      baseX: number;
      rotY: number;
      z: number;
    }> = [];
    const hitPlates: THREE.Mesh[] = [];

    projects.forEach((project, idx) => {
      const z = chamberZs[idx];
      const baseX = idx % 2 === 0 ? 1.25 : -1.3;
      const rotY = idx % 2 === 0 ? -0.19 : 0.21;

      const group = new THREE.Group();
      const xMultiplier = stateRef.current.isMobile ? 0 : 1;
      group.position.set(baseX * xMultiplier, Math.sin(idx * 1.3) * 0.18, z);
      group.rotation.y = rotY;

      let frontTex: THREE.Texture;
      if (project.screenshot) {
        frontTex = texLoader.load(`${basePath}${project.screenshot}`);
        frontTex.colorSpace = THREE.SRGBColorSpace;
      } else {
        frontTex = buildSchematicTexture(project);
      }
      const logicTex = buildLogicPlaneTexture(project);
      disposables.push(frontTex, logicTex);

      const shaderMat = new THREE.ShaderMaterial({
        vertexShader: PLATE_VERTEX_SHADER,
        fragmentShader: PLATE_FRAGMENT_SHADER,
        uniforms: {
          uTex: { value: frontTex },
          uVelocity: { value: 0 },
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uReduced: { value: stateRef.current.reducedMotion ? 1 : 0 },
        },
        transparent: true,
        side: THREE.DoubleSide,
      });

      const frontMesh = new THREE.Mesh(frontGeo, shaderMat);
      frontMesh.userData = { index: idx };

      const frameMat = new THREE.LineBasicMaterial({
        color: "#c87b42",
        transparent: true,
        opacity: 0.72,
      });
      frontMesh.add(new THREE.LineSegments(frameEdgesGeo, frameMat));

      const logicMat = new THREE.MeshBasicMaterial({
        map: logicTex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const middleMesh = new THREE.Mesh(midGeo, logicMat);

      const backMat = new THREE.LineBasicMaterial({
        color: "#786958",
        transparent: true,
        opacity: 0,
      });
      const backMesh = new THREE.LineSegments(backEdgesGeo, backMat);

      disposables.push(shaderMat, frameMat, logicMat, backMat);
      group.add(frontMesh, middleMesh, backMesh);
      scene.add(group);

      specimenGroups.push({
        group,
        frontMesh,
        middleMesh,
        backMesh,
        shaderMat,
        frameMat,
        logicMat,
        backMat,
        baseX,
        rotY,
        z,
      });
      hitPlates.push(frontMesh);
    });

    // Interaction Handlers (Pointer, Raycast, Wheel, Mobile Touch Swipe)
    const pointer = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    let hoveredPlateIdx = -1;
    let lastTouchY: number | null = null;

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onCanvasClick = () => {
      const s = stateRef.current;
      if (!s.hasEntered) return;
      if (hoveredPlateIdx !== -1) {
        if (s.explodedIndex === hoveredPlateIdx) s.onCollapseExploded();
        else s.onSelectSpecimen(hoveredPlateIdx);
      } else if (s.explodedIndex !== -1) {
        s.onCollapseExploded();
      }
    };

    const onWheel = (e: WheelEvent) => {
      const s = stateRef.current;
      if (!s.hasEntered) {
        if (e.deltaY > 15) s.onEnter();
        return;
      }
      if (s.explodedIndex !== -1) s.onCollapseExploded();
      s.onScrollDelta(-e.deltaY * 0.016);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) lastTouchY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (lastTouchY === null || e.touches.length === 0) return;
      const s = stateRef.current;
      const dy = lastTouchY - e.touches[0].clientY;
      lastTouchY = e.touches[0].clientY;
      if (!s.hasEntered && dy > 10) {
        s.onEnter();
        return;
      }
      if (s.hasEntered) {
        if (s.explodedIndex !== -1 && Math.abs(dy) > 12) s.onCollapseExploded();
        s.onScrollDelta(-dy * 0.06);
      }
    };

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, stateRef.current.isMobile ? 1.5 : 2));
      renderer.setSize(w, h);
      const xm = stateRef.current.isMobile ? 0 : 1;
      specimenGroups.forEach((sg) => {
        sg.group.position.x = sg.baseX * xm;
      });
    };

    window.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onCanvasClick);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let currentZ = 12;
    let frameCounter = 0;
    let fpsAccumulator = 0;
    let measuredFps = 60;
    let lastReportTime = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.elapsedTime;
      const s = stateRef.current;

      frameCounter++;
      fpsAccumulator += dt;
      if (fpsAccumulator >= 0.5) {
        measuredFps = Math.round(frameCounter / fpsAccumulator);
        frameCounter = 0;
        fpsAccumulator = 0;
      }

      const speedK = s.reducedMotion ? 16 : 4.8;
      const smooth = 1 - Math.exp(-speedK * dt);
      const layerSmooth = 1 - Math.exp(-(s.reducedMotion ? 18 : 6.5) * dt);

      const prevZ = currentZ;
      currentZ = THREE.MathUtils.lerp(currentZ, s.targetZ, smooth);
      const rawVel = (currentZ - prevZ) / Math.max(dt, 0.016);
      const restrainedVel = s.reducedMotion ? 0 : THREE.MathUtils.clamp(rawVel * 0.018, -0.26, 0.26);

      const totalTravel = 106; // z = 12 -> z = -94
      const pct = THREE.MathUtils.clamp((12 - currentZ) / totalTravel, 0, 1);
      const lightBlend = THREE.MathUtils.smoothstep(pct, 0.86, 0.97);

      bgColor.lerpColors(darkBg, lightBg, lightBlend);
      scene.background = bgColor;
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(bgColor);
      chamberGroup.visible = lightBlend < 0.95;
      floorMat.color.copy(bgColor);

      if (s.explodedIndex !== -1 && specimenGroups[s.explodedIndex]) {
        const sg = specimenGroups[s.explodedIndex].group;
        const px = s.reducedMotion ? 0 : pointer.x * 0.38;
        const py = s.reducedMotion ? 0 : pointer.y * 0.22;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, sg.position.x + px, smooth);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, sg.position.y + py, smooth);
        camera.position.z = currentZ;
        camera.lookAt(sg.position.x, sg.position.y, sg.position.z);
      } else {
        const curveX = Math.sin((12 - currentZ) * 0.085) * (s.isMobile ? 0.18 : 0.65);
        const px = s.reducedMotion ? 0 : pointer.x * 0.32;
        const py = s.reducedMotion ? 0 : pointer.y * 0.22;
        camera.position.set(curveX + px, py, currentZ);
        camera.lookAt(curveX * 0.5, 0, currentZ - 8);
      }
      grazingLight.position.set(camera.position.x + 4, 5, camera.position.z + 2);
      grazingLight.target.position.set(camera.position.x, 0, camera.position.z - 8);

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitPlates, false);
      hoveredPlateIdx = hits.length > 0 ? hits[0].object.userData.index : -1;
      renderer.domElement.style.cursor = s.hasEntered && hoveredPlateIdx !== -1 ? "pointer" : "default";

      const entryFade = THREE.MathUtils.smoothstep(12 - currentZ, 4.0, 9.0);
      let nearestIdx = -1;
      let nearestDist = 999;

      specimenGroups.forEach((item, idx) => {
        item.shaderMat.uniforms.uTime.value = t;
        item.shaderMat.uniforms.uVelocity.value = restrainedVel;
        item.shaderMat.uniforms.uReduced.value = s.reducedMotion ? 1 : 0;
        const visFade = entryFade * (1 - lightBlend);
        item.shaderMat.uniforms.uOpacity.value = visFade * 0.96;
        item.frameMat.opacity = visFade * 0.72;

        const isExploded = s.explodedIndex === idx;
        const txFront = isExploded ? (s.isMobile ? 0 : -1.72) : 0;
        const tyFront = isExploded ? (s.isMobile ? 0.95 : 0) : 0;
        const tzFront = isExploded ? 0.35 : 0;

        const txMid = isExploded ? (s.isMobile ? 0 : 1.72) : 0;
        const tyMid = isExploded ? (s.isMobile ? -0.95 : 0) : 0;
        const tzMid = isExploded ? 0.05 : -0.05;

        item.frontMesh.position.lerp(new THREE.Vector3(txFront, tyFront, tzFront), layerSmooth);
        item.middleMesh.position.lerp(new THREE.Vector3(txMid, tyMid, tzMid), layerSmooth);
        item.backMesh.position.z = THREE.MathUtils.lerp(item.backMesh.position.z, isExploded ? -0.75 : -0.1, layerSmooth);
        item.logicMat.opacity = THREE.MathUtils.lerp(item.logicMat.opacity, isExploded ? 0.98 : 0, layerSmooth);
        item.backMat.opacity = THREE.MathUtils.lerp(item.backMat.opacity, isExploded ? 0.6 : 0, layerSmooth);

        const targetRotY = isExploded
          ? s.reducedMotion
            ? 0
            : pointer.x * 0.2
          : item.rotY + (s.reducedMotion ? 0 : pointer.x * 0.05);
        const targetRotX = isExploded && !s.reducedMotion ? -pointer.y * 0.12 : 0;
        item.group.rotation.y = THREE.MathUtils.lerp(item.group.rotation.y, targetRotY, layerSmooth);
        item.group.rotation.x = THREE.MathUtils.lerp(item.group.rotation.x, targetRotX, layerSmooth);

        const dz = Math.abs(currentZ - (item.z + (s.isMobile ? 6.4 : 4.6)));
        if (dz < nearestDist) {
          nearestDist = dz;
          nearestIdx = idx;
        }
      });

      if (t - lastReportTime >= 0.05) {
        lastReportTime = t;
        s.onTelemetry({
          z: currentZ,
          degree: Math.round(pct * 360),
          lightBlend,
          nearestIndex: nearestDist < 6.4 ? nearestIdx : -1,
          fps: measuredFps,
        });
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onCanvasClick);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (host.contains(renderer.domElement)) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [projects, chamberZs]);

  return <div ref={containerRef} className="fixed inset-0 z-[1] w-full h-full" />;
}
