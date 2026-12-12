import { Decal, Preload, useTexture } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { motion, useReducedMotion } from "framer-motion";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";

import { TECH_GROUPS } from "../constants";
import { SectionWrapper } from "../hoc";
import { useInView } from "../hooks/use-in-view";
import { useLimitedWebGL } from "../hooks/use-limited-webgl";
import { styles } from "../styles";
import {
  fadeIn,
  popIn,
  revealUp,
  staggerContainer,
  textVariant,
} from "../utils/motion";

/**
 * One canvas per group, not one per ball.
 *
 * Seventeen canvases means seventeen WebGL contexts, and with the hero, stars
 * and earth that runs past Chrome's ~16 ceiling - the browser drops the oldest
 * and that canvas renders as a broken element. Three groups keeps the whole
 * page at six contexts and gives each group one draw loop instead of six.
 */

/** Width of one grid cell, in CSS pixels. */
const CELL_PX = 132;
/** Extra height per row, reserved for the name under the ball. */
const LABEL_PX = 34;
/** Full row height: ball cell plus its caption. */
const ROW_PX = CELL_PX + LABEL_PX;

/** Width of one grid cell, in world units. Fixes the camera zoom. */
const CELL_WORLD = 2;
/** Row pitch in world units, so taller rows still line up with the DOM. */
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

type Tech = { readonly name: string; readonly icon: string };

const chunk = <T,>(items: readonly T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size) as T[]);
  }
  return out;
};

/* -------------------------------------------------------------------------- */
/*  CSS fallback - mobile, and anywhere WebGL contexts are scarce             */
/* -------------------------------------------------------------------------- */

const FlatBall = ({ name, icon }: Tech) => (
  // w-28 (112px) only fits two per row inside a 375px phone's padding, which
  // leaves the grid looking half-empty. w-24 fits three.
  <div className="flex w-24 flex-col items-center gap-2 xs:w-28">
    <div
      className="relative flex h-24 w-24 items-center justify-center rounded-full transition-transform duration-300 hover:scale-110"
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
        className="pointer-events-none absolute left-5 top-3 h-5 w-7 rounded-full bg-[#f5efe3]/25 blur-[2px]"
      />
      <img
        src={icon}
        alt={name}
        loading="lazy"
        className="relative z-10 h-12 w-12 object-contain"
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
  /** Seconds to wait before this ball drops in. */
  delay: number;
  reduced: boolean;
};

/** Overshoot-and-settle, so a ball lands rather than just growing. */
const easeOutBack = (x: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

const ENTRANCE_SECONDS = 0.55;

const Ball = ({ texture, position, phase, delay, reduced }: BallProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const scale = useRef(1);

  /**
   * Time is measured from this ball's own first frame, not from the shared
   * clock: the clock is already running when a group scrolls into view, so a
   * clock-based entrance would be over before anyone saw it.
   */
  const age = useRef(0);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const t = clock.getElapsedTime();
    age.current += Math.min(delta, 0.1);

    // Drift, and a lazy wobble so the decal face is never perfectly static.
    mesh.position.y = position[1] + Math.sin(t * 0.9 + phase) * 0.09;
    mesh.rotation.y = Math.sin(t * 0.35 + phase) * 0.32;
    mesh.rotation.x = Math.cos(t * 0.28 + phase) * 0.16;

    const progress = reduced
      ? 1
      : Math.min(1, Math.max(0, (age.current - delay) / ENTRANCE_SECONDS));
    const entrance = progress <= 0 ? 0 : easeOutBack(progress);

    const target = hovered ? 1.18 : 1;
    scale.current += (target - scale.current) * Math.min(delta * 9, 1);
    mesh.scale.setScalar(scale.current * entrance);

    // A quarter turn as it lands, unwinding into the idle wobble.
    if (progress < 1) mesh.rotation.z = (1 - progress) * Math.PI * 0.45;
    else if (mesh.rotation.z !== 0) mesh.rotation.z = 0;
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
/*  Scene for one group                                                        */
/* -------------------------------------------------------------------------- */

const GroupScene = ({
  items,
  cols,
  reduced,
}: {
  items: readonly Tech[];
  cols: number;
  reduced: boolean;
}) => {
  const textures = useTexture(items.map((t) => t.icon));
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

  const rows = Math.ceil(items.length / cols);

  const placed = useMemo(
    () =>
      items.map((tech, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;

        // Centre the final, possibly short, row - the caption overlay centres
        // its own short row the same way, with flex.
        const inRow = Math.min(cols, items.length - row * cols);

        return {
          name: tech.name,
          position: [
            (col - (inRow - 1) / 2) * CELL_WORLD,
            ((rows - 1) / 2 - row) * ROW_WORLD,
            0,
          ] as [number, number, number],
          phase: i * 1.21,
          // Reading order, so the row fills left to right.
          delay: i * 0.07,
        };
      }),
    [items, cols, rows],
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
          delay={item.delay}
          reduced={reduced}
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
 * own geometry so a caption always lands under its ball.
 */
const GroupLabels = ({ items, cols }: { items: readonly Tech[]; cols: number }) => (
  <motion.div
    className="pointer-events-none absolute inset-0"
    variants={staggerContainer(0.07, 0.12)}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, amount: 0.3 }}
  >
    {chunk(items, cols).map((row, r) => (
      <div
        key={`row-${r}`}
        className="flex justify-center"
        style={{ height: ROW_PX }}
      >
        {row.map((tech) => (
          <div
            key={tech.name}
            className="relative"
            style={{ width: CELL_PX, height: ROW_PX }}
          >
            <motion.span
              variants={revealUp(0, 8)}
              className="absolute inset-x-0 text-center text-[12px] font-medium leading-4 tracking-wide text-secondary"
              style={{ top: ROW_PX / 2 + LABEL_OFFSET_PX }}
            >
              {tech.name}
            </motion.span>
          </div>
        ))}
      </div>
    ))}
  </motion.div>
);

/* -------------------------------------------------------------------------- */
/*  One group                                                                  */
/* -------------------------------------------------------------------------- */

const BallGrid = ({ items }: { items: readonly Tech[] }) => {
  const { ref, isInView } = useInView();
  const limitedWebGL = useLimitedWebGL();
  const reduced = useReducedMotion() ?? false;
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

  const rows = Math.ceil(items.length / cols);

  /**
   * Both branches render through the same two wrappers on purpose.
   *
   * useInView observes ref.current once, on mount. useLimitedWebGL starts
   * true, so an early return for the flat fallback would leave ref unattached
   * at that moment - the observer would never be created, and when the hook
   * flipped to false the canvas branch would mount with isInView stuck at
   * false. The result is reserved height and captions with no balls in it.
   */
  return (
    <div ref={containerRef}>
      <div
        ref={ref}
        className="relative w-full"
        style={limitedWebGL ? undefined : { height: rows * ROW_PX }}
      >
        {limitedWebGL ? (
          <motion.div
            variants={staggerContainer(0.06, 0.1)}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="flex flex-wrap justify-center gap-x-3 gap-y-6 xs:gap-x-6 xs:gap-y-8"
          >
            {items.map((tech) => (
              <motion.div key={tech.name} variants={popIn()}>
                <FlatBall {...tech} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <>
            {isInView && (
              <Canvas
                orthographic
                camera={{ position: [0, 0, 10], zoom: CELL_PX / CELL_WORLD }}
                dpr={[1, 2]}
                gl={{ alpha: true, antialias: true }}
                onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "transparent",
                }}
              >
                <Suspense fallback={null}>
                  <GroupScene items={items} cols={cols} reduced={reduced} />
                </Suspense>
                <Preload all />
              </Canvas>
            )}

            <GroupLabels items={items} cols={cols} />
          </>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Section                                                                    */
/* -------------------------------------------------------------------------- */

export const Tech = () => (
  <SectionWrapper>
    <>
      <motion.div variants={textVariant()}>
        <p className={styles.sectionSubText}>What I work with</p>
        <h2 className={styles.sectionHeadText}>Tech Stack.</h2>
      </motion.div>

      <div className="mt-10 flex flex-col gap-6">
        {TECH_GROUPS.map((group, groupIdx) => (
          <motion.div
            key={group.title}
            variants={fadeIn("up", "spring", groupIdx * 0.12, 0.6)}
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="text-[18px] font-bold text-white">
                {group.title}
              </h3>
              <p className="text-[14px] text-secondary">{group.blurb}</p>
            </div>

            <motion.div
              className="mt-2 h-px w-full origin-left bg-gradient-to-r from-[#915eff]/40 via-white/5 to-transparent"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.8 }}
              transition={{
                duration: 0.7,
                ease: [0.22, 1, 0.36, 1],
                delay: 0.1,
              }}
            />

            <BallGrid items={group.items} />
          </motion.div>
        ))}
      </div>
    </>
  </SectionWrapper>
);
