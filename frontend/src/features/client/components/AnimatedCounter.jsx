import { useEffect, useState, useRef } from "react";

export default function AnimatedCounter({ value = 0, duration = 800, prefix = "", suffix = "" }) {
  const target = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(target);
  const prevValueRef = useRef(target);

  useEffect(() => {
    const from = prevValueRef.current;
    const to = target;
    prevValueRef.current = to;

    if (from === to) {
      setDisplayValue(to);
      return;
    }

    let startTimestamp = null;
    let animId = null;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // Easing out cubic
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (to - from) * easedProgress);
      setDisplayValue(current);

      if (progress < 1) {
        animId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(to);
      }
    };

    animId = window.requestAnimationFrame(step);
    return () => {
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [target, duration]);

  return (
    <span>
      {prefix}
      {displayValue.toLocaleString("es-CO")}
      {suffix}
    </span>
  );
}
