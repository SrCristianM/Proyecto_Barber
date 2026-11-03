import { useRef } from "react";
import { ArrowDownRight } from "lucide-react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import QuickBookingBar from "./QuickBookingBar";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export default function Hero({ services = [], barbers = [], stats = {} }) {
  const heroRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });

  // Receding scroll-linked depth: hero plate sinks & scales gently while curtain dims
  const mediaY = useTransform(scrollYProgress, [0, 1], shouldReduceMotion ? [0, 0] : [0, 96]);
  const mediaScale = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [1, 1] : [1, 1.09]
  );
  const copyY = useTransform(scrollYProgress, [0, 1], shouldReduceMotion ? [0, 0] : [0, -32]);
  const curtainOpacity = useTransform(scrollYProgress, [0, 0.9], [0, 0.56]);

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] flex flex-col justify-between pt-28 sm:pt-32 pb-12 overflow-hidden bg-[#09090B]"
    >
      {/* Background Architectural Studio Plate with Receding Scroll Parallax */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          style={{ y: mediaY, scale: mediaScale }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1920&q=85"
            alt=""
            decoding="async"
            className="w-full h-full object-cover object-center opacity-42"
          />
        </motion.div>

        {/* Directional dark editorial scrims for crisp contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/82 to-[#09090B]/42" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/70" />
        <div className="absolute inset-0 landing-grain-overlay opacity-45" />

        {/* Scroll-linked darkening veil as next chapter approaches */}
        <motion.div
          style={{ opacity: curtainOpacity }}
          className="absolute inset-0 bg-[#09090B]"
        />
      </div>

      {/* Main Editorial Spread */}
      <motion.div
        style={{ y: copyY }}
        className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 my-auto pt-4 pb-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-end">
          {/* Left 8 Columns: Baseline Masked Headline */}
          <div className="lg:col-span-8">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              className="inline-flex items-center gap-3 mb-6"
            >
              <span className="w-8 h-[1px] bg-[#C9A24A]" />
              <span className="font-editorial-mono text-[0.68rem] uppercase tracking-[0.24em] text-[#C9A24A]">
                Estudio de Barbería & Agenda Digital
              </span>
            </motion.div>

            <h1 className="font-editorial-serif text-[2.85rem] sm:text-[4.25rem] lg:text-[5.35rem] leading-[0.96] font-semibold text-[#F5F2EB] tracking-[-0.025em]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={shouldReduceMotion ? false : { y: "108%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.78, delay: 0.06, ease: EDITORIAL_EASE }}
                  className="block"
                >
                  Precisión de autor,
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-2">
                <motion.span
                  initial={shouldReduceMotion ? false : { y: "108%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.78, delay: 0.16, ease: EDITORIAL_EASE }}
                  className="block italic font-medium text-[#DFBC6A]"
                >
                  ritual sin esperas.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.28, ease: EDITORIAL_EASE }}
              className="mt-6 text-base sm:text-lg text-[#A19B90] max-w-xl leading-relaxed font-normal"
            >
              Sastrería capilar, visagismo y afeitado clásico al vapor ejecutados con rigor técnico.
              Elige tu maestro barbero y asegura tu silla en tiempo real.
            </motion.p>
          </div>

          {/* Right 4 Columns: Editorial Spec Ledger */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.34, ease: EDITORIAL_EASE }}
            className="lg:col-span-4 lg:pl-6 lg:border-l border-[#F5F2EB]/12 space-y-5"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="font-editorial-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tabular-nums-editorial">
                  {Math.max(Number(stats?.activeServices || 4), 4)}
                </div>
                <div className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.18em] text-[#A19B90] mt-1">
                  Rituales activos
                </div>
              </div>
              <div>
                <div className="font-editorial-serif text-3xl sm:text-4xl font-semibold text-[#F5F2EB] tabular-nums-editorial">
                  {Math.max(Number(stats?.activeBarbers || 2), 1)}
                </div>
                <div className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.18em] text-[#A19B90] mt-1">
                  Maestros en sala
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F5F2EB]/10 flex items-center justify-between">
              <a
                href="#servicios"
                className="group inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#F5F2EB] hover:text-[#C9A24A] transition-colors"
              >
                <span>Explorar la carta</span>
                <ArrowDownRight className="w-4 h-4 text-[#C9A24A] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </a>
              <span className="font-editorial-mono text-[0.62rem] text-[#A19B90] uppercase tracking-[0.16em]">
                Lun — Sáb · 09h–20h
              </span>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Bottom Live Quick-Booking Console */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.72, delay: 0.4, ease: EDITORIAL_EASE }}
        className="relative z-20 max-w-7xl w-full mx-auto px-5 sm:px-8"
      >
        <QuickBookingBar services={services} barbers={barbers} />
      </motion.div>
    </section>
  );
}
