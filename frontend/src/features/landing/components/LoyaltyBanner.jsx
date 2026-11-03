import { useRef } from "react";
import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  useReducedMotion
} from "motion/react";

const MEMBERSHIP_PERKS = [
  {
    code: "01",
    title: "Acumulación automática",
    detail: "Cada cita completada y producto adquirido suma puntos en tu perfil digital."
  },
  {
    code: "02",
    title: "Prioridad de agenda",
    detail: "Acceso anticipado a franjas de alta demanda los viernes y sábados."
  },
  {
    code: "03",
    title: "Cortesías de fidelidad",
    detail: "Beneficios progresivos de nivel Bronce, Plata y Oro en servicios de autor."
  }
];

function ProgressivePerk({ perk, index, scrollYProgress }) {
  const start = 0.14 + index * 0.24;
  const peak = start + 0.12;
  const end = start + 0.26;

  const opacity = useTransform(
    scrollYProgress,
    [start - 0.08, start, peak, end],
    index === MEMBERSHIP_PERKS.length - 1 ? [0.22, 1, 1, 1] : [0.22, 1, 1, 0.35]
  );
  const y = useTransform(scrollYProgress, [start - 0.08, start], [12, 0]);

  return (
    <motion.div
      style={{ opacity, y }}
      className="pt-5 border-t border-[#F5F2EB]/12 will-change-[opacity,transform]"
    >
      <div className="font-editorial-mono text-xs text-[#C9A24A] mb-1.5">{perk.code}</div>
      <h3 className="text-sm sm:text-base font-semibold text-[#F5F2EB] mb-1">{perk.title}</h3>
      <p className="text-xs sm:text-sm text-[#A19B90] leading-relaxed">{perk.detail}</p>
    </motion.div>
  );
}

export default function LoyaltyBanner() {
  const stageRef = useRef(null);
  const cardRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"]
  });

  // Scroll-scrubbed 3D card unfold + metallic light sweep
  const scrollRotateY = useTransform(scrollYProgress, [0, 0.45, 1], [-26, 0, 6]);
  const scrollRotateX = useTransform(scrollYProgress, [0, 0.45, 1], [16, 0, -4]);
  const cardScale = useTransform(scrollYProgress, [0, 0.45], [0.9, 1]);
  const sheenX = useTransform(scrollYProgress, [0.05, 0.75], ["-130%", "170%"]);

  // Pointer micro-tilt layered cleanly on top
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const pointerRotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [6, -6]), {
    stiffness: 220,
    damping: 26
  });
  const pointerRotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), {
    stiffness: 220,
    damping: 26
  });

  const handlePointerMove = (e) => {
    if (shouldReduceMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  if (shouldReduceMotion) {
    return (
      <section className="py-24 bg-[#12110E] hairline-y">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
              Club Tu Turno · Membresía Digital
            </div>
            <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.03] mb-5">
              La constancia merece{" "}
              <span className="italic font-medium text-[#DFBC6A]">privilegios propios.</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#F5F2EB]/10 mb-8">
              {MEMBERSHIP_PERKS.map((perk) => (
                <div key={perk.code}>
                  <div className="font-editorial-mono text-xs text-[#C9A24A] mb-1">{perk.code}</div>
                  <h3 className="text-sm font-semibold text-[#F5F2EB] mb-1">{perk.title}</h3>
                  <p className="text-xs text-[#A19B90] leading-relaxed">{perk.detail}</p>
                </div>
              ))}
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C9A24A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em]"
            >
              <span>Activar mi cuenta sin costo</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative bg-[#12110E] hairline-y">
      {/* Mobile Clean Layout (< lg) */}
      <div className="lg:hidden py-24 px-5 sm:px-8 max-w-3xl mx-auto">
        <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
          Club Tu Turno · Membresía Digital
        </div>
        <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.03] mb-5">
          La constancia merece{" "}
          <span className="italic font-medium text-[#DFBC6A]">privilegios propios.</span>
        </h2>
        <p className="text-sm text-[#A19B90] leading-relaxed mb-8">
          Al registrarte sin costo en nuestra plataforma activas tu pase digital con historial de
          estilos y rangos exclusivos.
        </p>

        <div className="space-y-5 mb-8">
          {MEMBERSHIP_PERKS.map((perk) => (
            <div key={perk.code} className="pt-4 border-t border-[#F5F2EB]/10">
              <div className="font-editorial-mono text-xs text-[#C9A24A] mb-1">{perk.code}</div>
              <h3 className="text-sm font-semibold text-[#F5F2EB] mb-1">{perk.title}</h3>
              <p className="text-xs text-[#A19B90] leading-relaxed">{perk.detail}</p>
            </div>
          ))}
        </div>

        <Link
          to="/register"
          className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C9A24A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em]"
        >
          <span>Activar mi cuenta sin costo</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Desktop Pinned 3D Unfold & Progressive Perks Stage (>= lg) */}
      <div ref={stageRef} className="hidden lg:block relative h-[195vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
          <div className="max-w-7xl w-full mx-auto px-8 grid grid-cols-12 gap-16 items-center">
            {/* Left 7 Columns: Progressive Perks */}
            <div className="col-span-7">
              <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
                Club Tu Turno · Membresía Digital
              </div>
              <h2 className="font-editorial-serif text-5xl xl:text-6xl font-semibold text-[#F5F2EB] leading-[1.03] mb-5">
                La constancia merece{" "}
                <span className="italic font-medium text-[#DFBC6A]">privilegios propios.</span>
              </h2>
              <p className="text-base text-[#A19B90] max-w-xl leading-relaxed mb-9">
                Al registrarte sin costo en nuestra plataforma activas tu pase digital. Consulta tu
                historial de estilos, reprograma en un toque y desbloquea beneficios por rango.
              </p>

              <div className="grid grid-cols-3 gap-6 mb-10">
                {MEMBERSHIP_PERKS.map((perk, idx) => (
                  <ProgressivePerk
                    key={perk.code}
                    perk={perk}
                    index={idx}
                    scrollYProgress={scrollYProgress}
                  />
                ))}
              </div>

              <Link
                to="/register"
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-[#C9A24A] hover:bg-[#DFBC6A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
              >
                <span>Activar mi cuenta sin costo</span>
                <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>

            {/* Right 5 Columns: Scroll-Unfolding 3D Obsidian Pass */}
            <div style={{ perspective: 1200 }} className="col-span-5 flex justify-center">
              <motion.div
                style={{
                  rotateY: scrollRotateY,
                  rotateX: scrollRotateX,
                  scale: cardScale
                }}
                className="w-full max-w-[410px] will-change-transform"
              >
                <motion.div
                  ref={cardRef}
                  onPointerMove={handlePointerMove}
                  onPointerLeave={handlePointerLeave}
                  style={{ rotateX: pointerRotateX, rotateY: pointerRotateY }}
                  className="w-full aspect-[1.58/1] rounded-2xl p-7 bg-gradient-to-br from-[#1E1C18] via-[#0F0E0C] to-[#080809] border border-[#C9A24A]/50 shadow-[0_36px_80px_rgba(0,0,0,0.82)] flex flex-col justify-between relative overflow-hidden select-none will-change-transform"
                >
                  {/* Scroll-Scrubbed Diagonal Specular Brass Sheen */}
                  <motion.div
                    aria-hidden="true"
                    style={{ x: sheenX }}
                    className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#DFBC6A]/18 to-transparent pointer-events-none"
                  />

                  <div
                    aria-hidden="true"
                    className="absolute inset-3 rounded-xl border border-[#C9A24A]/18 pointer-events-none"
                  />

                  <div className="relative z-10 flex items-start justify-between">
                    <div>
                      <div className="font-editorial-serif text-lg font-semibold tracking-[0.14em] text-[#DFBC6A]">
                        TU TURNO
                      </div>
                      <div className="font-editorial-mono text-[0.56rem] uppercase tracking-[0.26em] text-[#A19B90]">
                        Black Pass · Socio
                      </div>
                    </div>

                    <div className="w-10 h-7 rounded-md bg-gradient-to-br from-[#DFBC6A]/85 to-[#8E6F2B]/85 border border-[#F5F2EB]/25" />
                  </div>

                  <div className="relative z-10">
                    <div className="font-editorial-mono text-[0.6rem] uppercase tracking-[0.22em] text-[#A19B90] mb-1">
                      Rango Oro · Portal Cliente
                    </div>
                    <div className="flex items-end justify-between gap-4 pt-2 border-t border-[#F5F2EB]/10">
                      <span className="font-editorial-mono text-xs tracking-[0.22em] text-[#F5F2EB]">
                        ••••  ••••  2026
                      </span>
                      <span className="font-editorial-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#C9A24A]">
                        Activo 24/7
                      </span>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
