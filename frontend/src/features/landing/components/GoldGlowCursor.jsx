import { useEffect, useState } from "react";
import { motion, useSpring, useReducedMotion } from "motion/react";

export default function GoldGlowCursor() {
  const [enabled, setEnabled] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const springConfig = { damping: 34, stiffness: 240, mass: 0.45 };
  const cursorX = useSpring(-200, springConfig);
  const cursorY = useSpring(-200, springConfig);

  useEffect(() => {
    if (shouldReduceMotion) {
      setEnabled(false);
      return;
    }

    const media = window.matchMedia("(pointer: fine)");
    if (!media.matches) return;
    setEnabled(true);

    const handleMouseMove = (e) => {
      cursorX.set(e.clientX - 160);
      cursorY.set(e.clientY - 160);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [cursorX, cursorY, shouldReduceMotion]);

  if (!enabled || shouldReduceMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: cursorX, y: cursorY }}
      className="fixed top-0 left-0 w-[320px] h-[320px] rounded-full pointer-events-none z-30 opacity-20 mix-blend-screen"
    >
      <div className="w-full h-full rounded-full bg-[radial-gradient(circle,rgba(201,162,74,0.18)_0%,rgba(201,162,74,0.04)_45%,transparent_70%)] blur-2xl" />
    </motion.div>
  );
}
