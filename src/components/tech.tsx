import { Decal, Preload, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { TECHNOLOGIES } from "../constants";
import { SectionWrapper } from "../hoc";
import { useInView } from "../hooks/use-in-view";
import { useLimitedWebGL } from "../hooks/use-limited-webgl";

/**
 * Every ball lives in ONE canvas.
 *
 * Giving each technology its own <Canvas> means one WebGL context each, and
 * with the hero, stars and earth canvases on the page that runs past Chrome's
 * ~16 context ceiling - the browser then drops the oldest context and that
 * canvas renders as a broken element. A single context also means one draw
 * loop instead of seventeen.
 */

/** Width of one grid cell, in CSS pixels. */
const CELL_PX = 132;
/** Extra height per row, reserved for the name under the ball. */
const LABEL_PX = 34;
/** Full row height: ball cell plus its caption. */
const ROW_PX = CELL_PX + LABEL_PX;

/** Width of one grid cell, in world units. Fixes the camera zoom. */
const CELL_WORLD = 2;
/** Row pitch in world units, so the taller rows still line up with the DOM. */
const ROW_WORLD = (CELL_WORLD * ROW_PX) / CELL_PX;
const BALL_RADIUS = 0.72;

/**
 * Distance from a cell's vertical centre down to the top of its caption.
 *
 * The ball is BALL_RADIUS * zoom = ~47px at rest, ~56px hovered, and floats
 * +/- 6px, so its lowest edge sits at ~62px. Anything smaller here and a
 * hovered ball would clip its own name.
 */
const LABEL_OFFSET_PX = 64;

const BALL_CREAM = "#f3ead8";

const LABEL_CLASS =
  "absolute inset-x-0 text-center text-[12px] font-medium leading-4 tracking-wide text-secondary";

/** Rows of technologies, left to right, for the caption overlay. */
const chunk = <T,>(items: readonly T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size) as T[]);
  }
  return out;
};

/* -------------------------------------------------------------------------- */
/*  CSS fallback - used on mobile and when motion is reduced                  */
/* -------------------------------------------------------------------------- */

const FlatBall = ({ name, icon }: { name: string; icon: string }) => (
  <div className="flex w-28 flex-col items-center gap-2">
    <div
      className="relative w-24 h-24 rounded-full flex items-center justify-center"
      style={{
        background:
          "radial-gradient(circle at 32% 28%, #efe6d4 0%, #ddd0b8 52%, #c4b49a 100%)",
        boxShadow: [
          "inset 5px 5px 12px rgba(255, 248, 235, 0.28)",
          "inset -8px -10px 16px rgba(55, 42, 28, 0.22)",
          "0 12px 20px -8px rgba(0, 0, 0, 0.4)",
        ].join(", "),
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-3 left-5 h-5 w-7 rounded-full bg-[#f5efe3]/25 blur-[2px]"
      />
      <img
        src={icon}
        alt={name}
        loading="lazy"
        className="relative z-10 w-12 h-12 object-contain"
      />
    </div>
    <span className="text-center text-[12px] font-medium leading-4 tracking-wide text-secondary">
      {name}
    </span>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  One ball                                                                   */
/* -------------------------------------------------------------------------- */

type BallProps = {
  texture: THREE.Texture;
  position: [number, number, number];
  phase: number;
};

const Ball = ({ texture, position, phase }: BallProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const scale = useRef(1);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = clock.getElapsedTime();

    // Drift, and a lazy wobble so the decal face is never perfectly static.
    mesh.position.y = position[1] + Math.sin(t * 0.9 + phase) * 0.09;
    mesh.rotation.y = Math.sin(t * 0.35 + phase) * 0.32;
    mesh.rotation.x = Math.cos(t * 0.28 + phase) * 0.16;

    const target = hovered ? 1.18 : 1;
    scale.current += (target - scale.current) * Math.min(delta * 9, 1);
    mesh.scale.setScalar(scale.current);
  });

  return (
    <mesh
      ref={meshRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <icosahedronGeometry args={[BALL_RADIUS, 1]} />
      <meshStandardMaterial
        color={BALL_CREAM}
        flatShading
        roughness={0.45}
        metalness={0.05}
        polygonOffset
        polygonOffsetFactor={-5}
      />
      <Decal
        position={[0, 0, BALL_RADIUS]}
        rotation={[0, 0, 0]}
        scale={BALL_RADIUS * 1.35}
        map={texture}
      />
    </mesh>
  );
};

/* -------------------------------------------------------------------------- */
/*  Grid                                                                       */
/* -------------------------------------------------------------------------- */

const TechGrid = ({ cols }: { cols: number }) => {
  const textures = useTexture(TECHNOLOGIES.map((t) => t.icon));
  const { camera } = useThree();

  useEffect(() => {
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
    });
  }, [textures]);

  // Orthographic zoom is fixed by the cell size, so world and CSS grids match.
  useLayoutEffect(() => {
    camera.zoom = CELL_PX / CELL_WORLD;
    camera.updateProjectionMatrix();
  }, [camera, cols]);

  const rows = Math.ceil(TECHNOLOGIES.length / cols);

  const placed = useMemo(
    () =>
      TECHNOLOGIES.map((tech, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;

        // Centre the final, possibly short, row - the caption overlay centres
        // its own short row the same way, with flex.
        const inRow = Math.min(cols, TECHNOLOGIES.length - row * cols);

        return {
          name: tech.name,
          position: [
            (col - (inRow - 1) / 2) * CELL_WORLD,
            ((rows - 1) / 2 - row) * ROW_WORLD,
            0,
          ] as [number, number, number],
          phase: i * 1.21,
        };
      }),
    [cols, rows],
  );

  return (
    <>
      <ambientLight intensity={0.6} />
      <hemisphereLight intensity={0.35} groundColor="#1a1430" />
      <directionalLight position={[4, 6, 8]} intensity={1.1} />
      <pointLight position={[-6, -4, 6]} intensity={18} color="#915eff" decay={2} />

      {placed.map((item, i) => (
        <Ball
          key={item.name}
          texture={textures[i]}
          position={item.position}
          phase={item.phase}
        />
      ))}
    </>
  );
};

/* -------------------------------------------------------------------------- */
/*  Captions                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Names are DOM, not 3D text: crisp at any DPI, selectable, readable by
 * screen readers, and no font atlas to load. The overlay reuses the grid's
 * own geometry (same cell width, same centred short row) so a caption always
 * lands under its ball.
 */
const TechLabels = ({ cols }: { cols: number }) => (
  // Not aria-hidden: the balls are canvas pixels with no accessible name,
  // so these captions are the only text a screen reader can reach.
  <div className="pointer-events-none absolute inset-0">
    {chunk(TECHNOLOGIES, cols).map((row, r) => (
      <div
        key={`tech-row-${r}`}
        className="flex justify-center"
        style={{ height: ROW_PX }}
      >
        {row.map((tech) => (
          <div
            key={tech.name}
            className="relative"
            style={{ width: CELL_PX, height: ROW_PX }}
          >
            <span
              className={LABEL_CLASS}
              style={{ top: ROW_PX / 2 + LABEL_OFFSET_PX }}
            >
              {tech.name}
            </span>
          </div>
        ))}
      </div>
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export const Tech = () => {
  const { ref, isInView } = useInView();
  const limitedWebGL = useLimitedWebGL();
  const containerRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(6);

  // Pick a column count from the real container width.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const width = el.clientWidth || window.innerWidth;
      const next = Math.max(3, Math.min(8, Math.floor(width / CELL_PX)));
      setCols((prev) => (prev === next ? prev : next));
    };

    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const rows = Math.ceil(TECHNOLOGIES.length / cols);
  const use3D = isInView && !limitedWebGL;

  return (
    <SectionWrapper>
      <div ref={containerRef}>
        <div ref={ref}>
          {use3D ? (
            <div
              style={{ height: rows * ROW_PX }}
              className="relative w-full"
            >
              <Canvas
                orthographic
                camera={{ position: [0, 0, 10], zoom: CELL_PX / CELL_WORLD }}
                dpr={[1, 2]}
                gl={{ alpha: true, antialias: true }}
                onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
                style={{ position: "absolute", inset: 0, background: "transparent" }}
              >
                <Suspense fallback={null}>
                  <TechGrid cols={cols} />
                </Suspense>
                <Preload all />
              </Canvas>

              <TechLabels cols={cols} />
            </div>
          ) : (
            <div className="flex flex-row flex-wrap justify-center gap-x-6 gap-y-8">
              {TECHNOLOGIES.map((technology) => (
                <FlatBall
                  key={technology.name}
                  name={technology.name}
                  icon={technology.icon}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
};
