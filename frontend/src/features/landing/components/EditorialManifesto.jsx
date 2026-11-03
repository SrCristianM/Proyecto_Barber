import { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  useReducedMotion
} from "motion/react";

const MANIFESTO_TOKENS = [
  { text: "No", accent: false },
  { text: "despachamos", accent: false },
  { text: "turnos", accent: false },
  { text: "en", accent: false },
  { text: "serie.", accent: false },
  { text: "Esculpimos", accent: false },
  { text: "proporción,", accent: true },
  { text: "carácter", accent: true },
  { text: "y", accent: false },
  { text: "presencia", accent: true },
  { text: "con", accent: false },
  { text: "el", accent: false },
  { text: "rigor", accent: false },
  { text: "de", accent: false },
  { text: "la", accent: false },
  { text: "alta", accent: true },
  { text: "sastrería.", accent: true }
];

export default function EditorialManifesto() {
  const containerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [litCount, setLitCount] = useState(1);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 55%", "end 85%"]
  });

  const lineScaleX = useTransform(scrollYProgress, [0.05, 0.92], [0, 1]);
  const haloScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.75, 1.08, 0.95]);
  const haloOpacity = useTransform(scrollYProgress, [0, 0.5, 1], [0.08, 0.28, 0.12]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (shouldReduceMotion) return;
    const clamped = Math.max(0, Math.min(1, latest));
    const count = Math.max(
      1,
      Math.min(
        MANIFESTO_TOKENS.length,
        Math.round(clamped * MANIFESTO_TOKENS.length)
      )
    );
    setLitCount((prev) => (prev === count ? prev : count));
  });

  if (shouldReduceMotion) {
    return (
      <section className="py-24 bg-[#0B0B0E] hairline-b">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
          <div className="font-editorial-mono text-xs uppercase tracking-[0.24em] text-[#C9A24A] mb-5">
            Manifiesto de Autor
          </div>
          <p className="font-editorial-serif text-3xl sm:text-5xl font-semibold leading-[1.16] text-[#F5F2EB]">
            No despachamos turnos en serie. Esculpimos{" "}
            <span className="italic font-medium text-[#DFBC6A]">
              proporción, carácter y presencia
            </span>{" "}
            con el rigor de la{" "}
            <span className="italic font-medium text-[#DFBC6A]">alta sastrería.</span>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section ref={containerRef} className="relative h-[165vh] bg-[#0B0B0E] hairline-b">
      <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden px-5 sm:px-8">
        {/* Subtle Focal Aperture */}
        <motion.div
          aria-hidden="true"
          style={{ scale: haloScale, opacity: haloOpacity }}
          className="absolute w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(201,162,74,0.22)_0%,transparent_70%)] pointer-events-none"
        />

        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-3 mb-7">
            <span className="w-6 h-[1px] bg-[#C9A24A]/60" />
            <span className="font-editorial-mono text-[0.68rem] uppercase tracking-[0.26em] text-[#C9A24A]">
              Manifiesto de Autor
            </span>
            <span className="w-6 h-[1px] bg-[#C9A24A]/60" />
          </div>

          <p className="font-editorial-serif text-[2.15rem] sm:text-[3.35rem] lg:text-[4.1rem] font-semibold leading-[1.15] tracking-[-0.02em]">
            {MANIFESTO_TOKENS.map((token, idx) => {
              const isLit = idx < litCount;
              return (
                <span
                  key={`${token.text}-${idx}`}
                  className={`inline-block mr-[0.28em] transition-all duration-300 ease-out ${
                    token.accent
                      ? "italic font-medium text-[#DFBC6A]"
                      : "text-[#F5F2EB]"
                  } ${isLit ? "opacity-100 translate-y-0" : "opacity-[0.15] translate-y-1"}`}
                >
                  {token.text}
                </span>
              );
            })}
          </p>

          {/* Progressive Focus Hairline */}
          <div className="mt-10 max-w-xs mx-auto">
            <div className="h-[1px] w-full bg-[#F5F2EB]/12 overflow-hidden">
              <motion.div
                style={{ scaleX: lineScaleX }}
                className="h-full w-full bg-[#C9A24A] origin-left"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
