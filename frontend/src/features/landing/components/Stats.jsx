import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

function AnimatedFigure({ target, suffix = "", decimals = 0, start }) {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(() =>
    shouldReduceMotion ? target : 0
  );

  useEffect(() => {
    if (!start) return;
    if (shouldReduceMotion) {
      setDisplayValue(target);
      return;
    }

    let rafId = null;
    const duration = 1200;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * target;
      setDisplayValue(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [start, target, shouldReduceMotion]);

  const formatted =
    decimals > 0
      ? Number(displayValue).toFixed(decimals)
      : Math.round(displayValue).toLocaleString("es-CO");

  return (
    <span className="tabular-nums-editorial">
      {formatted}
      {suffix}
    </span>
  );
}

export default function Stats({ stats = {} }) {
  const bandRef = useRef(null);
  const inView = useInView(bandRef, { once: true, amount: 0.35 });

  const metrics = [
    {
      target: Math.max(Number(stats?.activeServices || 4), 4),
      suffix: "",
      decimals: 0,
      label: "Servicios en carta",
      note: "Sincronizados con agenda"
    },
    {
      target: Math.max(Number(stats?.activeBarbers || 2), 2),
      suffix: "",
      decimals: 0,
      label: "Maestros activos",
      note: "Especialistas verificados"
    },
    {
      target: 100,
      suffix: "%",
      decimals: 0,
      label: "Esterilización UV",
      note: "Protocolo entre turnos"
    },
    {
      target: 4.9,
      suffix: "/5",
      decimals: 1,
      label: "Calificación media",
      note: "Clientes recurrentes"
    }
  ];

  return (
    <section ref={bandRef} className="bg-[#09090B] hairline-b">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-[#F5F2EB]/10">
          {metrics.map((metric) => (
            <div key={metric.label} className="py-12 sm:py-14 px-4 sm:px-8 first:pl-0 last:pr-0">
              <div className="font-editorial-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#F5F2EB] leading-none mb-2.5">
                <AnimatedFigure
                  target={metric.target}
                  suffix={metric.suffix}
                  decimals={metric.decimals}
                  start={inView}
                />
              </div>
              <div className="text-xs sm:text-sm font-medium text-[#DFBC6A] mb-0.5">
                {metric.label}
              </div>
              <div className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.16em] text-[#6E6960]">
                {metric.note}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
