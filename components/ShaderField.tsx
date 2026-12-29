"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    // Fullscreen clip-space quad: independent of the R3F camera.
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    float t = uTime * 0.16;

    float n = noise(p * 2.6 + vec2(t, -t * 0.7));
    float ridge = 1.0 - abs(sin((p.x + n * 0.45) * 6.0 - t * 2.4 + p.y * 3.0));
    float flow = pow(ridge, 6.0) * (0.35 + n * 0.65);

    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);
    float md = length(p - m);
    float halo = exp(-md * 3.2) * 0.35;

    vec2 cell = floor(uv * vec2(150.0 * aspect, 150.0));
    float spark = step(0.9965, hash(cell + floor(uTime * 0.7)));

    float energy = clamp(flow * 0.55 + halo + spark * 0.25, 0.0, 1.0);
    float alpha = energy * 0.32;
    alpha *= smoothstep(0.0, 0.16, uv.y) * smoothstep(0.0, 0.18, 1.0 - uv.y);

    vec3 lime = mix(vec3(0.36, 0.62, 0.08), vec3(0.75, 0.98, 0.35), energy);
    gl_FragColor = vec4(lime, alpha);
  }
`;

function Field({ paused }: { paused: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const mouse = useRef(new THREE.Vector2(0.5, 0.5));
  const { size } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    }),
    [],
  );

  useEffect(() => {
    uniforms.uResolution.value.set(size.width, size.height);
  }, [size, uniforms]);

  useEffect(() => {
    if (paused) return;
    const onMove = (event: MouseEvent) => {
      mouse.current.set(
        event.clientX / Math.max(window.innerWidth, 1),
        1 - event.clientY / Math.max(window.innerHeight, 1),
      );
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [paused]);

  useFrame(({ clock }) => {
    const material = materialRef.current;
    if (!material) return;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uMouse.value.lerp(mouse.current, 0.08);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function ShaderField({ paused = false }: { paused?: boolean }) {
  return (
    <div className="h-full w-full">
      <Canvas
        frameloop={paused ? "never" : "always"}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 1] }}
        gl={{
          alpha: true,
          antialias: false,
          powerPreference: "low-power",
          premultipliedAlpha: false,
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <Field paused={paused} />
      </Canvas>
    </div>
  );
}
