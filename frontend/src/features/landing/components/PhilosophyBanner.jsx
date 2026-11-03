import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";

const PILLARS = [
  {
    roman: "I",
    tag: "Diagnóstico & Visagismo",
    title: "Cada rostro dicta su propia geometría.",
    body: "Antes de tocar la máquina o la tijera, estudiamos tus facciones, remolinos y densidad capilar para diseñar un corte que crezca con estructura impecable."
  },
  {
    roman: "II",
    tag: "Higiene Grado Clínico",
    title: "Acero japonés y navajas de un solo uso.",
    body: "Esterilización UV y desinfección hospitalaria entre cada turno. Toallas calientes infusionadas al vapor para abrir el poro sin irritación."
  },
  {
    roman: "III",
    tag: "Tiempo Respetado",
    title: "Tu silla te espera a la hora exacta.",
    body: "Nuestro sistema sincroniza la duración real de cada servicio con el calendario de tu barbero. Cero salas de espera saturadas."
  }
];

function PillarStepCard({ pillar, index, scrollYProgress }) {
  const start = 0.14 + index * 0.25;
  const peak = start + 0.12;
  const end = start + 0.26;

  const opacity = useTransform(
    scrollYProgress,
    [start - 0.08, start, peak, end],
    index === PILLARS.length - 1 ? [0.22, 1, 1, 1] : [0.22, 1, 1, 0.32]
  );
  const x = useTransform(scrollYProgress, [start - 0.08, start], [16, 0]);

  return (
    <motion.article
      style={{ opacity, x }}
      className="py-5 border-t border-[#F5F2EB]/15 first:border-t-0"
    >
      <div className="flex items-center gap-3 mb-1.5">
        <span className="font-editorial-mono text-xs text-[#C9A24A]">0{index + 1}</span>
        <span className="font-editorial-mono text-[0.65rem] uppercase tracking-[0.2em] text-[#DFBC6A]">
          {pillar.tag}
        </span>
      </div>
      <h3 className="font-editorial-serif text-xl xl:text-2xl font-semibold text-[#F5F2EB] leading-snug mb-1.5">
        {pillar.title}
      </h3>
      <p className="text-xs xl:text-sm text-[#D6D1C7]/85 leading-relaxed">{pillar.body}</p>
    </motion.article>
  );
}

export default function PhilosophyBanner() {
  const stageRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"]
  });

  // Scroll-scrubbed opening window: expands from framed atelier plate to full-bleed stage
  const clipPath = useTransform(
    scrollYProgress,
    [0, 0.36],
    [
      "inset(11% 14% 11% 14% round 24px)",
      "inset(0% 0% 0% 0% round 0px)"
    ]
  );
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.12, 1]);
  const railScaleY = useTransform(scrollYProgress, [0.1, 0.92], [0, 1]);

  if (shouldReduceMotion) {
    return (
      <section id="nosotros" className="py-24 bg-[#0E0E11] hairline-y">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
              02 / El Estándar Tu Turno
            </div>
            <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.04] mb-6">
              Más que un corte, una disciplina <span className="italic text-[#DFBC6A]">artesanal.</span>
            </h2>
            <img
              src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85"
              alt="Maestro barbero ejecutando ritual clásico"
              className="w-full aspect-[4/3] object-cover rounded-2xl border border-[#F5F2EB]/12"
            />
          </div>
          <div className="lg:col-span-7 divide-y divide-[#F5F2EB]/10">
            {PILLARS.map((pillar, idx) => (
              <div key={pillar.roman} className="py-6">
                <div className="font-editorial-mono text-xs uppercase tracking-[0.2em] text-[#C9A24A] mb-2">
                  0{idx + 1} · {pillar.tag}
                </div>
                <h3 className="font-editorial-serif text-2xl font-semibold text-[#F5F2EB] mb-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-[#A19B90] leading-relaxed">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="nosotros" className="relative bg-[#0E0E11]">
      {/* Mobile / Tablet Clean Editorial View (< lg) */}
      <div className="lg:hidden py-24 px-5 sm:px-8 max-w-3xl mx-auto">
        <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
          02 / El Estándar Tu Turno
        </div>
        <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.04] mb-8">
          Más que un corte, una disciplina <span className="italic text-[#DFBC6A]">artesanal.</span>
        </h2>

        <div className="rounded-2xl overflow-hidden border border-[#F5F2EB]/12 mb-8 aspect-[16/10]">
          <img
            src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85"
            alt="Ritual clásico en Tu Turno Barbería"
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="divide-y divide-[#F5F2EB]/10 border-t border-b border-[#F5F2EB]/10">
          {PILLARS.map((pillar, idx) => (
            <motion.div
              key={pillar.roman}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="py-6"
            >
              <div className="font-editorial-mono text-xs uppercase tracking-[0.18em] text-[#C9A24A] mb-1.5">
                0{idx + 1} · {pillar.tag}
              </div>
              <h3 className="font-editorial-serif text-2xl font-semibold text-[#F5F2EB] mb-2">
                {pillar.title}
              </h3>
              <p className="text-sm text-[#A19B90] leading-relaxed">{pillar.body}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Desktop Pinned Scroll-Scrubbed Opening Window Stage (>= lg) */}
      <div ref={stageRef} className="hidden lg:block relative h-[225vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
          {/* Expanding Architectural Frame */}
          <motion.div
            style={{ clipPath }}
            className="absolute inset-0 overflow-hidden will-change-[clip-path]"
          >
            <motion.img
              style={{ scale: imageScale }}
              src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1920&q=85"
              alt="Maestro barbero trabajando con precisión"
              loading="lazy"
              className="w-full h-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/92 via-[#09090B]/74 to-[#09090B]/86" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/65" />
          </motion.div>

          {/* Foreground Editorial Chapters Synchronized with Scroll */}
          <div className="relative z-10 max-w-7xl w-full mx-auto px-8 grid grid-cols-12 gap-12 items-center">
            <div className="col-span-6">
              <div className="font-editorial-mono text-xs uppercase tracking-[0.24em] text-[#C9A24A] mb-4">
                02 / El Estándar Tu Turno
              </div>
              <h2 className="font-editorial-serif text-5xl xl:text-6xl font-semibold text-[#F5F2EB] leading-[1.02] mb-6">
                Donde la tradición conoce la{" "}
                <span className="italic font-medium text-[#DFBC6A]">exactitud moderna.</span>
              </h2>
              <p className="text-base text-[#D6D1C7]/85 max-w-md leading-relaxed">
                Desliza para recorrer los tres principios innegociables que rigen cada servicio
                dentro de nuestra casa.
              </p>
            </div>

            <div className="col-span-6 relative pl-8">
              {/* Vertical Scroll Progress Rail */}
              <div
                aria-hidden="true"
                className="absolute left-0 top-4 bottom-4 w-[1px] bg-[#F5F2EB]/15 overflow-hidden"
              >
                <motion.div
                  style={{ scaleY: railScaleY }}
                  className="w-full h-full bg-[#C9A24A] origin-top"
                />
              </div>

              <div>
                {PILLARS.map((pillar, idx) => (
                  <PillarStepCard
                    key={pillar.roman}
                    pillar={pillar}
                    index={idx}
                    scrollYProgress={scrollYProgress}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
