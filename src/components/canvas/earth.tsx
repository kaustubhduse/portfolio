import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useMemo } from "react";
import * as THREE from "three";

import { useInView } from "../../hooks/use-in-view";
import CanvasLoader from "../loader";

/**
 * The model was drawn at a hard-coded scale of 2.5, which is roughly 5 world
 * units across against the ~6.3 visible in a phone-width frame. Once the
 * cloud shell and its own margin were counted it overran the frame entirely
 * and read as a mess of pale ribbons rather than a planet.
 *
 * Measuring the model and fitting it to the viewport keeps it correctly
 * framed at any container size instead of only the one it was tuned for.
 */
const FILL = 0.78;

const Earth = () => {
  const { scene } = useGLTF("./planet/scene.gltf");
  const viewport = useThree((state) => state.viewport);

  const span = useMemo(() => {
    const size = new THREE.Box3()
      .setFromObject(scene)
      .getSize(new THREE.Vector3());
    return Math.max(size.x, size.y, size.z) || 1;
  }, [scene]);

  const scale =
    (Math.min(viewport.width, viewport.height) * FILL) / span;

  return <primitive object={scene} scale={scale} position-y={0} rotation-y={0} />;
};

const EarthCanvas = () => {
  const { ref, isInView } = useInView();

  return (
    <div ref={ref} className="h-full w-full">
      {isInView && (
        <Canvas
          shadows
          // autoRotate needs a tick every frame; on "demand" the globe only
          // moved when something else happened to request a render.
          frameloop="always"
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, alpha: true }}
          camera={{ fov: 45, near: 0.1, far: 200, position: [-4, 3, 6] }}
        >
          <Suspense fallback={<CanvasLoader />}>
            <OrbitControls
              autoRotate
              enableZoom={false}
              maxPolarAngle={Math.PI / 2}
              minPolarAngle={Math.PI / 2}
            />

            <Earth />
          </Suspense>
        </Canvas>
      )}
    </div>
  );
};

export default EarthCanvas;
