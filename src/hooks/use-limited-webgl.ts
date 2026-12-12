import { useEffect, useState } from "react";

const MOBILE_UA = /Android|iPhone|iPad|iPod/i;

/**
 * Mobile browsers typically allow only ~8 WebGL contexts (desktop Chrome ~16).
 * Default to true so the first paint never creates extra canvases.
 */
const isLimited = () =>
  window.matchMedia("(pointer: coarse)").matches ||
  window.matchMedia("(max-width: 767px)").matches ||
  MOBILE_UA.test(navigator.userAgent);

export function useLimitedWebGL() {
  // Read synchronously on the first render, not in the effect: starting at
  // `true` and correcting afterwards paints one frame of CSS fallback balls
  // on desktop before the canvas replaces them, which reads as a flicker.
  const [limited, setLimited] = useState(isLimited);

  useEffect(() => {
    const coarseQuery = window.matchMedia("(pointer: coarse)");
    const narrowQuery = window.matchMedia("(max-width: 767px)");

    const update = () => setLimited(isLimited());

    update();
    coarseQuery.addEventListener("change", update);
    narrowQuery.addEventListener("change", update);

    return () => {
      coarseQuery.removeEventListener("change", update);
      narrowQuery.removeEventListener("change", update);
    };
  }, []);

  return limited;
}

