import { useEffect, useState } from "react";

/** False until the browser says that movement is welcome. */
export function useMotion() {
  const [motion, setMotion] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return motion;
}
