import { Decal, Line, Preload, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";

import {
  amazonwebservices,
  docker,
  express,
  kubernetes,
  mongodb,
  nodejs,
  postgresql,
  rabbitmq,
  redis,
  typescript,
} from "../../assets";
import { useInView } from "../../hooks/use-in-view";

/* -------------------------------------------------------------------------- */
/*  System geometry                                                            */
/* -------------------------------------------------------------------------- */

/**
 * The whole system is built in the XZ plane and then tilted back by TILT, so
 * the orbits read as wide, shallow ellipses that span the viewport instead of
 * a ball sitting in the middle of it. SYSTEM_POS drops the sun below the hero
 * copy so no planet ever crosses the headline.
 */
const TILT = 0.3;
const SYSTEM_POS: [number, number, number] = [0.6, -2.9, 0];

const SUN_COLOR = "#915eff";

type PlanetSpec = {
  name: string;
  icon: string;
  /** Orbital radius in world units. */
  radius: number;
  /** Sphere radius. */
  size: number;
  /** Radians per second. */
  speed: number;
  /** Starting angle, so they never line up. */
  phase: number;
  color: string;
  ring?: boolean;
  /** One line, shown in the hover tooltip. */
  blurb: string;
};

const PLANETS: PlanetSpec[] = [
  { name: "TypeScript", icon: typescript, radius: 2.7, size: 0.34, speed: 0.250, phase: 0.4, color: "#3178c6", blurb: "Typed end to end - what most of my services are written in." },
  { name: "Node.js", icon: nodejs, radius: 3.6, size: 0.40, speed: 0.200, phase: 2.1, color: "#5fa04e", blurb: "The runtime behind every API and background worker I ship." },
  { name: "Express", icon: express, radius: 4.4, size: 0.30, speed: 0.168, phase: 4.0, color: "#9aa4b2", blurb: "Routing, middleware and the HTTP edge of most services." },
  { name: "Redis", icon: redis, radius: 5.2, size: 0.38, speed: 0.143, phase: 0.9, color: "#ff4438", blurb: "Caching, rate limits, streams and atomic Lua operations." },
  { name: "PostgreSQL", icon: postgresql, radius: 6.0, size: 0.42, speed: 0.124, phase: 3.3, color: "#4169e1", blurb: "Relational store of record when the data has a shape." },
  /* asteroid belt sits at 6.6 - 7.3 */
  { name: "MongoDB", icon: mongodb, radius: 7.9, size: 0.40, speed: 0.096, phase: 5.2, color: "#00ed64", blurb: "Document store for schemas that are still moving." },
  { name: "RabbitMQ", icon: rabbitmq, radius: 8.7, size: 0.34, speed: 0.085, phase: 1.6, color: "#ff6600", blurb: "Async messaging between services that must not block." },
  { name: "Docker", icon: docker, radius: 9.6, size: 0.46, speed: 0.076, phase: 3.9, color: "#2496ed", blurb: "One image per service, identical from laptop to cluster." },
  { name: "Kubernetes", icon: kubernetes, radius: 10.5, size: 0.44, speed: 0.068, phase: 0.2, color: "#326ce5", blurb: "Rollouts, scaling and self-healing on AWS EKS." },
  { name: "AWS", icon: amazonwebservices, radius: 11.5, size: 0.42, speed: 0.060, phase: 2.7, color: "#ff9900", blurb: "EKS, networking and the cloud the whole system runs on.", ring: true },
];

const PLANET_ICONS = PLANETS.map((p) => p.icon);

/**
 * Phones get their own system, not a slice of the desktop one.
 *
 * Work the sizing through and the camera drops out of it: the scale is
 * chosen so the outer orbit fits the visible half-width, and visible width
 * is itself a function of the viewport, so a planet's size on screen reduces
 * to
 *
 *     diameter = (body / outer radius) * viewport width * 0.95
 *
 * Band height and camera distance cancel. Showing eight of the desktop
 * orbits therefore capped bodies at ~16px however the band was arranged -
 * dots, with unreadable logos. Fewer orbits, spaced evenly and with
 * deliberately oversized bodies, gets to ~25px: planets you can actually
 * identify, which is the entire point of putting logos on them.
 */
const MOBILE_NAMES = ["TypeScript", "Node.js", "Redis", "Docker", "AWS"];
const MOBILE_INNER = 3.0;
const MOBILE_STEP = 1.8;
/** Real planets are specks beside their orbits; a readable graphic is not. */
const MOBILE_BODY = 1.7;

const MOBILE_PLANETS: PlanetSpec[] = MOBILE_NAMES.map((name, i) => {
  const base = PLANETS.find((planet) => planet.name === name);
  if (!base) throw new Error(`Unknown planet in MOBILE_NAMES: ${name}`);

  return {
    ...base,
    radius: MOBILE_INNER + i * MOBILE_STEP,
    size: base.size * MOBILE_BODY,
    // A ring at this body scale reads as a sixth planet and eats the width
    // budget every other body is competing for.
    ring: false,
  };
});

const MOBILE_OUTER =
  MOBILE_PLANETS[MOBILE_PLANETS.length - 1].radius +
  MOBILE_PLANETS[MOBILE_PLANETS.length - 1].size +
  0.35;

/**
 * A steeper tilt on phones. At the desktop 0.3 the orbits collapse into a
 * near-flat line that leaves the band looking empty; opening it up uses the
 * vertical space without costing any width.
 */
const MOBILE_TILT = 0.52;

/* -------------------------------------------------------------------------- */
/*  Entrance choreography                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The system builds itself: the star ignites, the orbits sweep outward from
 * it, then the planets emerge from the centre and settle onto their rings.
 *
 * Every stage is driven off each component's own age rather than the shared
 * clock, because the clock is already running by the time this canvas mounts
 * - a clock-based entrance would be long finished before it was ever drawn.
 */
const ENTRANCE = {
  sun: { delay: 0, span: 0.9 },
  orbit: { delay: 0.3, step: 0.055, span: 0.65 },
  planet: { delay: 0.5, step: 0.085, span: 0.85 },
  belt: { delay: 1.15, span: 0.9 },
  comet: { delay: 1.5, span: 0.9 },
  settle: { delay: 0, span: 1.8 },
};

/** Overshoot and settle, so a body lands rather than merely growing. */
const easeOutBack = (x: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/** 0 before `delay`, 1 after `delay + span`, linear in between. */
const stage = (age: number, delay: number, span: number) =>
  Math.min(1, Math.max(0, (age - delay) / span));

/**
 * Seconds since this component's first frame.
 *
 * Call it before the component's own useFrame: same-priority callbacks run in
 * subscription order, so this keeps the age fresh rather than a frame stale.
 */
const useAge = () => {
  const age = useRef(0);

  useFrame((_state, delta) => {
    age.current += Math.min(delta, 0.1);
  });

  return age;
};

/* -------------------------------------------------------------------------- */
/*  Shared glow sprite                                                         */
/* -------------------------------------------------------------------------- */

const useGlowTexture = () =>
  useMemo(() => {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0.0, "rgba(255,255,255,1)");
      g.addColorStop(0.2, "rgba(255,255,255,0.55)");
      g.addColorStop(0.5, "rgba(255,255,255,0.14)");
      g.addColorStop(1.0, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    return new THREE.CanvasTexture(canvas);
  }, []);

type GlowProps = {
  texture: THREE.Texture;
  color: string;
  scale: number;
  opacity?: number;
  depthTest?: boolean;
};

const Glow = ({ texture, color, scale, opacity = 1, depthTest = true }: GlowProps) => (
  <sprite scale={[scale, scale, scale]}>
    <spriteMaterial
      map={texture}
      color={color}
      transparent
      opacity={opacity}
      depthWrite={false}
      depthTest={depthTest}
      blending={THREE.AdditiveBlending}
    />
  </sprite>
);

/* -------------------------------------------------------------------------- */
/*  Procedural star: simplex-noise plasma surface + wispy animated corona      */
/* -------------------------------------------------------------------------- */

const NOISE_GLSL = /* glsl */ `
  // Simplex noise (Ashima Arts / Stefan Gustavson) - public domain
  vec3 mod289(vec3 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 mod289(vec4 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 permute(vec4 x){ return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
               i.z + vec4(0.0, i1.z, i2.z, 1.0))
             + i.y + vec4(0.0, i1.y, i2.y, 1.0))
             + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float fbm(vec3 p){
    float value = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amp * snoise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return value;
  }
`;

const STAR_VERT = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const STAR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uHot;
  uniform vec3 uRim;

  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;

  ${NOISE_GLSL}

  void main() {
    vec3 p = normalize(vPos);
    float t = uTime * 0.07;

    // Two octave sets at different scales and drifts: slow convection cells
    // under fast granulation, which is what keeps it from looking like a blob.
    float cells = fbm(p * 2.1 + vec3(0.0, t, t * 0.4));
    float gran  = fbm(p * 6.5 - vec3(t * 1.9, t * 0.6, 0.0));
    float h = clamp((cells * 0.62 + gran * 0.38) * 0.5 + 0.5, 0.0, 1.0);

    vec3 col = mix(uDeep, uMid, smoothstep(0.28, 0.56, h));
    col = mix(col, uHot, smoothstep(0.58, 0.86, h));

    // A few genuinely white-hot spots so there is a highlight to read.
    col += vec3(1.0) * smoothstep(0.88, 0.97, h) * 0.5;

    // Limb darkening, then a rim that burns back up at the silhouette.
    float ndv = abs(dot(normalize(vNormal), normalize(vView)));
    col *= mix(0.45, 1.1, pow(ndv, 0.55));
    col += uRim * pow(1.0 - ndv, 3.0) * 1.5;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CORONA_VERT = STAR_VERT;

const CORONA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;

  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vView;

  ${NOISE_GLSL}

  void main() {
    vec3 p = normalize(vPos);
    float wisp = fbm(p * 3.1 + vec3(0.0, uTime * 0.14, uTime * 0.05));
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.3);
    float alpha = rim * (0.45 + 0.55 * (wisp * 0.5 + 0.5)) * uIntensity;
    gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 1.0));
  }
`;

const Corona = ({ color, scale }: { color: string; scale: number }) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 1.0 },
    }),
    [color],
  );

  useFrame(({ clock }) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <mesh scale={scale}>
      <icosahedronGeometry args={[1, 5]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={CORONA_VERT}
        fragmentShader={CORONA_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.BackSide}
      />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Sun                                                                        */
/* -------------------------------------------------------------------------- */

const Sun = ({
  glowTexture,
  simple,
  reduced,
}: {
  glowTexture: THREE.Texture;
  simple: boolean;
  reduced: boolean;
}) => {
  const bodyRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const age = useAge();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color("#2a0a6b") },
      uMid: { value: new THREE.Color("#7c3aed") },
      uHot: { value: new THREE.Color("#ddc8ff") },
      uRim: { value: new THREE.Color("#a78bfa") },
    }),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (matRef.current) matRef.current.uniforms.uTime.value = t;
    if (bodyRef.current) {
      bodyRef.current.rotation.y = t * 0.06;
      bodyRef.current.scale.setScalar(1 + Math.sin(t * 1.4) * 0.018);
    }

    const p = reduced ? 1 : stage(age.current, ENTRANCE.sun.delay, ENTRANCE.sun.span);
    const grow = p <= 0 ? 0 : easeOutBack(p);

    if (groupRef.current) groupRef.current.scale.setScalar(grow);
    // Ramp the light with it, or the planets are lit by a star that has not
    // appeared yet.
    if (lightRef.current) lightRef.current.intensity = 2.4 * p;
  });

  return (
    <group ref={groupRef} scale={0}>
      <mesh ref={bodyRef}>
        <icosahedronGeometry args={[1.3, simple ? 4 : 6]} />
        {/* Phones used to get the flat lilac disc too, which read as a
            placeholder. The shader is per-pixel and the sun covers a small
            patch of a phone screen, so it is cheap there; the flat material
            is now only for reduced motion, where the canvas is on
            frameloop="demand" and an animated surface would never tick. */}
        {reduced ? (
          <meshBasicMaterial color="#8b5cf6" />
        ) : (
          <shaderMaterial
            ref={matRef}
            vertexShader={STAR_VERT}
            fragmentShader={STAR_FRAG}
            uniforms={uniforms}
          />
        )}
      </mesh>

      {!simple && <Corona color="#a78bfa" scale={1.7} />}

      {/* One restrained halo. Two stacked sprites is what blew the sun out. */}
      <Glow texture={glowTexture} color={SUN_COLOR} scale={6.0} opacity={0.3} />

      {/* decay 0 keeps inner and outer planets lit on the same curve */}
      <pointLight ref={lightRef} color="#fff2ff" intensity={2.4} decay={0} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Orbit path                                                                 */
/* -------------------------------------------------------------------------- */

const OrbitPath = ({
  radius,
  color,
  index,
  reduced,
}: {
  radius: number;
  color: string;
  index: number;
  reduced: boolean;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const age = useAge();

  useFrame(() => {
    if (!groupRef.current) return;

    const p = reduced
      ? 1
      : stage(
          age.current,
          ENTRANCE.orbit.delay + index * ENTRANCE.orbit.step,
          ENTRANCE.orbit.span,
        );

    // Scaling the ring reads as the orbit sweeping out from the star, which
    // a plain opacity fade does not.
    groupRef.current.scale.setScalar(easeOutCubic(p));
  });

  const points = useMemo(() => {
    const segments = 160;
    return Array.from({ length: segments + 1 }, (_, i) => {
      const a = (i / segments) * Math.PI * 2;
      return [Math.cos(a) * radius, 0, Math.sin(a) * radius] as [number, number, number];
    });
  }, [radius]);

  return (
    <group ref={groupRef} scale={0}>
      <Line
        points={points}
        color={color}
        lineWidth={1}
        transparent
        opacity={0.17}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Planet                                                                     */
/* -------------------------------------------------------------------------- */

type PlanetProps = {
  spec: PlanetSpec;
  texture: THREE.Texture;
  glowTexture: THREE.Texture;
  drag: React.RefObject<DragState>;
  index: number;
  reduced: boolean;
  onHover: (spec: PlanetSpec, entering: boolean) => void;
};

const Planet = ({
  spec,
  texture,
  glowTexture,
  drag,
  index,
  reduced,
  onHover,
}: PlanetProps) => {
  const age = useAge();
  const orbitRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  /**
   * The angle is accumulated rather than derived from the clock, because a
   * clock-derived angle cannot be paused - letting go would snap the planet
   * forward to wherever it "should" have been.
   */
  const angle = useRef(spec.phase);
  const hovered = useRef(false);
  const scale = useRef(1);

  const setHovered = (next: boolean) => {
    hovered.current = next;
    onHover(spec, next);
  };

  useEffect(
    () => () => {
      if (hovered.current) onHover(spec, false);
    },
    [onHover, spec],
  );

  useFrame((_state, delta) => {
    const step = Math.min(delta, 0.1);
    const frozen = hovered.current && !drag.current.dragging;

    if (!frozen) angle.current += step * spec.speed;

    const p = reduced
      ? 1
      : stage(
          age.current,
          ENTRANCE.planet.delay + index * ENTRANCE.planet.step,
          ENTRANCE.planet.span,
        );

    if (orbitRef.current) {
      // Radius eases out from 0, so the planet rises out of the star and
      // drifts onto its ring instead of popping into place on it.
      const reach = spec.radius * easeOutCubic(p);

      orbitRef.current.position.set(
        Math.cos(angle.current) * reach,
        0,
        Math.sin(angle.current) * reach,
      );

      const target = frozen ? 1.2 : 1;
      scale.current += (target - scale.current) * Math.min(step * 10, 1);
      orbitRef.current.scale.setScalar(
        scale.current * (p <= 0 ? 0 : easeOutBack(p)),
      );
    }

    // Keep the logo facing the viewer wherever the planet is in its orbit.
    if (bodyRef.current) bodyRef.current.lookAt(camera.position);
  });

  return (
    <group ref={orbitRef} scale={0}>
      <mesh
        ref={bodyRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[spec.size, 32, 32]} />
        <meshStandardMaterial
          color={spec.color}
          emissive={spec.color}
          emissiveIntensity={0.35}
          roughness={0.55}
          metalness={0.15}
          polygonOffset
          polygonOffsetFactor={-5}
        />
        <Decal
          position={[0, 0, spec.size]}
          rotation={[0, 0, 0]}
          scale={spec.size * 1.5}
          map={texture}
        />
      </mesh>

      {/* Saturn-style ring for the outermost planet */}
      {spec.ring && (
        <mesh rotation={[Math.PI / 2.35, 0, 0.35]}>
          <ringGeometry args={[spec.size * 1.5, spec.size * 2.4, 64]} />
          <meshBasicMaterial
            color={spec.color}
            transparent
            opacity={0.38}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Five sprites is cheap, and the halo is what separates a planet from
          the orbit line behind it at phone sizes. */}
      <Glow texture={glowTexture} color={spec.color} scale={spec.size * 5.5} opacity={0.3} />
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Asteroid belt                                                              */
/* -------------------------------------------------------------------------- */

const AsteroidBelt = ({
  count = 440,
  reduced,
}: {
  count?: number;
  reduced: boolean;
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const scaleRef = useRef<THREE.Group>(null);
  const age = useAge();

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 6.6 + Math.random() * 0.7;

      dummy.position.set(
        Math.cos(angle) * radius,
        (Math.random() - 0.5) * 0.22,
        Math.sin(angle) * radius,
      );
      dummy.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI,
      );
      dummy.scale.setScalar(0.011 + Math.random() * 0.026);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }, [count]);

  useFrame(({ clock }) => {
    if (groupRef.current) groupRef.current.rotation.y = clock.getElapsedTime() * 0.045;

    if (scaleRef.current) {
      const p = reduced
        ? 1
        : stage(age.current, ENTRANCE.belt.delay, ENTRANCE.belt.span);
      scaleRef.current.scale.setScalar(easeOutCubic(p));
    }
  });

  return (
    <group ref={scaleRef} scale={0}>
      <group ref={groupRef}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
        <tetrahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#8678ad" emissive="#3d3163" emissiveIntensity={0.25} roughness={0.95} flatShading />
        </instancedMesh>
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Comet — long ellipse, with a sampled tail                                 */
/* -------------------------------------------------------------------------- */

const TAIL_LENGTH = 14;

const Comet = ({
  glowTexture,
  reduced,
}: {
  glowTexture: THREE.Texture;
  reduced: boolean;
}) => {
  const scaleRef = useRef<THREE.Group>(null);
  const age = useAge();
  const headRef = useRef<THREE.Group>(null);
  const tailRefs = useRef<(THREE.Sprite | null)[]>([]);
  const history = useRef<THREE.Vector3[]>(
    Array.from({ length: TAIL_LENGTH }, () => new THREE.Vector3()),
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const angle = t * 0.075 + 1.2;

    // Off-centre ellipse so it swings close to the sun then back out.
    const x = Math.cos(angle) * 12.4 - 1.8;
    const z = Math.sin(angle) * 4.6;

    if (headRef.current) headRef.current.position.set(x, 0, z);

    // Shift the history buffer and lay the tail along it.
    for (let i = history.current.length - 1; i > 0; i--) {
      history.current[i].copy(history.current[i - 1]);
    }
    history.current[0].set(x, 0, z);

    if (scaleRef.current) {
      const p = reduced
        ? 1
        : stage(age.current, ENTRANCE.comet.delay, ENTRANCE.comet.span);
      scaleRef.current.scale.setScalar(easeOutCubic(p));
    }

    tailRefs.current.forEach((sprite, i) => {
      if (!sprite) return;
      sprite.position.copy(history.current[i]);
      const fade = 1 - i / TAIL_LENGTH;
      sprite.scale.setScalar(0.78 * fade);
      (sprite.material as THREE.SpriteMaterial).opacity = 0.6 * fade * fade;
    });
  });

  return (
    <group ref={scaleRef} scale={0}>
      <group ref={headRef}>
        <mesh>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshBasicMaterial color="#eaf6ff" toneMapped={false} />
        </mesh>
        <Glow texture={glowTexture} color="#9fe4ff" scale={1.1} opacity={0.75} />
      </group>

      {Array.from({ length: TAIL_LENGTH }, (_, i) => (
        <sprite
          key={`tail-${i}`}
          ref={(el) => {
            tailRefs.current[i] = el;
          }}
        >
          <spriteMaterial
            map={glowTexture}
            color="#8fd8ff"
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Pointer tracking + drag                                                    */
/* -------------------------------------------------------------------------- */

/** Orientation the user has dragged the system to, plus its spin-down. */
export type DragState = {
  rotX: number;
  rotY: number;
  velX: number;
  velY: number;
  dragging: boolean;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The canvas sits behind the hero copy with pointer-events disabled, so R3F's
 * own pointer never updates. Listen on the window instead and normalise to
 * -1..1 so the parallax still follows the cursor.
 */
const useWindowPointer = () => {
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return pointer;
};

/* -------------------------------------------------------------------------- */
/*  The system                                                                 */
/* -------------------------------------------------------------------------- */

type SolarSystemProps = {
  simple: boolean;
  /** Phone layout: the canvas owns only the lower band of the hero. */
  compact: boolean;
  reduced: boolean;
  drag: React.RefObject<DragState>;
  onHover: (spec: PlanetSpec, entering: boolean) => void;
};

const SolarSystem = ({
  simple,
  compact,
  reduced,
  drag,
  onHover,
}: SolarSystemProps) => {
  const age = useAge();
  const glowTexture = useGlowTexture();
  const textures = useTexture(PLANET_ICONS);
  const iconIndex = useMemo(
    () => new Map(PLANETS.map((planet, i) => [planet.icon, i])),
    [],
  );
  const rootRef = useRef<THREE.Group>(null);
  const lean = useRef({ x: 0, y: 0 });
  const pointer = useWindowPointer();
  const viewport = useThree((state) => state.viewport);

  useEffect(() => () => glowTexture.dispose(), [glowTexture]);

  useEffect(() => {
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
    });
  }, [textures]);

  const planets = compact ? MOBILE_PLANETS : PLANETS;

  /**
   * On a phone the canvas no longer spans the whole hero - it owns the band
   * below the copy (see SolarSystemCanvas). That matters for more than
   * overlap: fov is vertical, so the visible world height is fixed at ~12.9
   * whatever the element's pixel height, and the visible WIDTH is that times
   * the aspect ratio. Full-bleed on a 390x844 phone meant aspect 0.46 and
   * only ~2.9 world units either side of centre, which the old fixed 0.47
   * scale overran before the outer planet's body and halo were even counted.
   *
   * Giving the canvas a short, wide band turns that aspect into roughly 1.1,
   * so the system both fits and gets to be considerably larger. The scale is
   * measured from the viewport rather than hard-coded, so it holds from a
   * 360px phone to a tablet.
   */
  const layout = useMemo(() => {
    if (!compact) return { position: SYSTEM_POS, scale: 1 };

    return {
      position: [0, 0, 0] as [number, number, number],
      scale: Math.min(0.85, (viewport.width / 2) * 0.95 / MOBILE_OUTER),
    };
  }, [compact, viewport.width]);

  useFrame((_state, delta) => {
    if (!rootRef.current) return;

    const d = drag.current;
    const step = Math.min(delta, 0.1);

    if (!d.dragging) {
      // Carry the throw, then settle back into a slow idle drift.
      d.rotY += d.velY;
      d.rotX += d.velX;
      d.velY *= 0.935;
      d.velX *= 0.935;
      d.rotY += step * 0.035;
    }

    // Stop short of the poles so the system never flips inside out.
    d.rotX = clamp(d.rotX, -0.45, 1.35);

    // Gentle parallax on top, so it reacts before you even grab it.
    const ease = 1 - Math.pow(0.004, step);
    const leanTargetX = d.dragging ? 0 : pointer.current.x * 0.45;
    const leanTargetY = d.dragging ? 0 : pointer.current.y * 0.22;
    lean.current.x += (leanTargetX - lean.current.x) * ease;
    lean.current.y += (leanTargetY - lean.current.y) * ease;

    // A touch of extra spin at the start that unwinds as the system forms,
    // so the whole thing settles instead of appearing already at rest.
    const settle = reduced
      ? 1
      : stage(age.current, ENTRANCE.settle.delay, ENTRANCE.settle.span);
    const windDown = (1 - easeOutCubic(settle)) * 0.7;

    rootRef.current.rotation.y = d.rotY + lean.current.x + windDown;
    rootRef.current.rotation.x = d.rotX - lean.current.y;
  });

  return (
    <group position={layout.position} scale={layout.scale}>
      <group ref={rootRef}>
        <Sun glowTexture={glowTexture} simple={simple} reduced={reduced} />

        {planets.map((spec, i) => (
          <OrbitPath
            key={`orbit-${spec.name}`}
            radius={spec.radius}
            color={spec.color}
            index={i}
            reduced={reduced}
          />
        ))}

        {planets.map((spec, i) => (
          <Planet
            key={spec.name}
            spec={spec}
            texture={textures[iconIndex.get(spec.icon) ?? i]}
            glowTexture={glowTexture}
            drag={drag}
            index={i}
            reduced={reduced}
            onHover={onHover}
          />
        ))}

        {!simple && <AsteroidBelt reduced={reduced} />}
        {!simple && <Comet glowTexture={glowTexture} reduced={reduced} />}
      </group>
    </group>
  );
};

/* -------------------------------------------------------------------------- */
/*  Canvas                                                                     */
/* -------------------------------------------------------------------------- */

const SolarSystemCanvas = () => {
  const { ref, isInView } = useInView({ initialVisible: true });
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia("(max-width: 767px)").matches,
  );
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [contextLost, setContextLost] = useState(false);
  const [grabbing, setGrabbing] = useState(false);
  const [hovered, setHovered] = useState<PlanetSpec | null>(null);

  const tipRef = useRef<HTMLDivElement>(null);
  /** Last cursor position, so a fresh tooltip is placed before it paints. */
  const cursor = useRef({ x: 0, y: 0 });

  // Stable identity: a new function each render would re-render all ten
  // planets every time the pointer crossed one.
  const handleHover = useCallback((spec: PlanetSpec, entering: boolean) => {
    setHovered((prev) => {
      if (entering) return spec;
      return prev === spec ? null : prev;
    });
  }, []);

  const drag = useRef<DragState>({
    rotX: window.matchMedia("(max-width: 767px)").matches ? MOBILE_TILT : TILT,
    rotY: 0,
    velX: 0,
    velY: 0,
    dragging: false,
  });
  const last = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncMobile = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    const syncMotion = (e: MediaQueryListEvent) => setReducedMotion(e.matches);

    setIsMobile(mobileQuery.matches);
    setReducedMotion(motionQuery.matches);

    mobileQuery.addEventListener("change", syncMobile);
    motionQuery.addEventListener("change", syncMotion);

    return () => {
      mobileQuery.removeEventListener("change", syncMobile);
      motionQuery.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    if (isInView) setContextLost(false);
  }, [isInView]);

  // Drag to twist the system. Move/up live on the window so the gesture keeps
  // working if the cursor leaves the canvas mid-throw.
  useEffect(() => {
    if (isMobile) return;

    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.dragging) return;

      const dx = (e.clientX - last.current.x) * 0.011;
      const dy = (e.clientY - last.current.y) * 0.011;
      last.current = { x: e.clientX, y: e.clientY };

      d.rotY += dx;
      d.rotX += dy;
      d.velY = dx;
      d.velX = dy;
    };

    const onUp = () => {
      if (!drag.current.dragging) return;
      drag.current.dragging = false;
      setGrabbing(false);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [isMobile]);

  /**
   * The tooltip is moved by writing a transform directly, not by storing the
   * cursor in state - a re-render per mousemove would stutter the canvas.
   */
  const placeTip = useCallback((x: number, y: number) => {
    const el = tipRef.current;
    if (!el) return;

    const pad = 18;
    const { offsetWidth: w, offsetHeight: h } = el;
    const flipX = x + pad + w > window.innerWidth - 8;
    const flipY = y + pad + h > window.innerHeight - 8;

    el.style.transform = `translate3d(${flipX ? x - w - pad : x + pad}px, ${
      flipY ? y - h - pad : y + pad
    }px, 0)`;
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      cursor.current = { x: e.clientX, y: e.clientY };
      if (tipRef.current) placeTip(e.clientX, e.clientY);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [placeTip]);

  useEffect(() => {
    const clear = () => setHovered(null);
    window.addEventListener("scroll", clear, { passive: true });
    return () => window.removeEventListener("scroll", clear);
  }, []);

  // Place it before first paint, or it flashes at the top-left corner.
  useLayoutEffect(() => {
    if (hovered) placeTip(cursor.current.x, cursor.current.y);
  }, [hovered, placeTip]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobile) return;
    setHovered(null);
    drag.current.dragging = true;
    drag.current.velX = 0;
    drag.current.velY = 0;
    last.current = { x: e.clientX, y: e.clientY };
    setGrabbing(true);
  };

  const simple = isMobile || reducedMotion;

  return (
    <div
      // Phones: sit below the copy rather than behind it. Also widens the
      // canvas's aspect ratio, which is what lets the system be drawn large.
      className="hero-mesh-canvas absolute inset-x-0 bottom-0 top-[57%] z-0 md:top-0"
      ref={ref}
      onPointerDown={onPointerDown}
      style={{
        // Mobile keeps pointer events off so the page still scrolls by touch.
        pointerEvents: isMobile ? "none" : "auto",
        cursor: isMobile ? "default" : grabbing ? "grabbing" : "grab",
        touchAction: "pan-y",
      }}
    >
      {isInView && !contextLost && (
        <Canvas
          frameloop={reducedMotion ? "demand" : "always"}
          dpr={isMobile ? 1 : [1, 2]}
          camera={{ position: [0, 0, 28], fov: 26 }}
          gl={{
            alpha: true,
            antialias: !isMobile,
            powerPreference: isMobile ? "low-power" : "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.domElement.addEventListener(
              "webglcontextlost",
              (event) => {
                event.preventDefault();
                setContextLost(true);
              },
              { once: true },
            );
          }}
          style={{
            background: "transparent",
            touchAction: "pan-y",
            pointerEvents: isMobile ? "none" : "auto",
          }}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.5} />
            <hemisphereLight intensity={0.3} groundColor="#05030f" />
            <SolarSystem
              simple={simple}
              compact={isMobile}
              reduced={reducedMotion}
              drag={drag}
              onHover={handleHover}
            />
          </Suspense>

          <Preload all />
        </Canvas>
      )}

      {/* Glassmorphism tooltip. Fixed + transform so it follows the cursor
          without re-rendering, and pointer-events-none so it can never sit
          between the cursor and the planet that opened it. */}
      {hovered && !grabbing && (
        <div
          ref={tipRef}
          role="tooltip"
          className="pointer-events-none fixed left-0 top-0 z-30 w-60 rounded-xl border border-white/15 bg-[#0d0a1f]/75 p-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.6)] backdrop-blur-md"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: hovered.color,
                boxShadow: `0 0 10px ${hovered.color}`,
              }}
            />
            <p className="text-[14px] font-semibold text-white">
              {hovered.name}
            </p>
          </div>
          <p className="mt-1.5 text-[12px] leading-[18px] text-secondary">
            {hovered.blurb}
          </p>
        </div>
      )}
    </div>
  );
};

export default SolarSystemCanvas;
