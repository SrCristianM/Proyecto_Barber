import { useState, useRef, useCallback } from "react";
import { MoveHorizontal, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useSmartBookingNavigate } from "../services/landingPublicService.js";

const TECH_SPECS = [
  { label: "Graduación lateral", value: "Skin Fade 0.0 mm → 6.0 mm" },
  { label: "Zona superior", value: "Textura a tijera de entresacar" },
  { label: "Barba & contornos", value: "Perfilado a navaja libre + vapor" },
  { label: "Acabado final", value: "Pomada arcilla mate fijación media" }
];

export default function BeforeAfterSection() {
  const [sliderPos, setSliderPos] = useState(52);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { goToBooking } = useSmartBookingNavigate();

  const updateFromClientX = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(6, Math.min(94, (x / rect.width) * 100));
    setSliderPos(percent);
  }, []);

  const handlePointerDown = (e) => {
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSliderPos((p) => Math.max(6, p - 4));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSliderPos((p) => Math.min(94, p + 4));
    }
  };

  return (
    <section className="py-24 sm:py-32 bg-[#09090B] hairline-b">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left 5 Columns: Technical Dossier */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
            Estudio Morfológico
          </div>
          <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.04] mb-5">
            El detalle que separa un corte de una{" "}
            <span className="italic font-medium text-[#DFBC6A]">firma personal.</span>
          </h2>
          <p className="text-sm sm:text-base text-[#A19B90] leading-relaxed mb-8">
            Arrastra el divisor sobre la placa fotográfica para inspeccionar cómo la proporción,
            la limpieza de contornos y el pulido capilar redefinen el rostro.
          </p>

          <dl className="divide-y divide-[#F5F2EB]/10 border-t border-b border-[#F5F2EB]/10 mb-8">
            {TECH_SPECS.map((spec) => (
              <div key={spec.label} className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="font-editorial-mono text-[0.68rem] uppercase tracking-[0.15em] text-[#A19B90]">
                  {spec.label}
                </dt>
                <dd className="text-xs sm:text-sm font-medium text-[#F5F2EB] text-right">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>

          <button
            type="button"
            onClick={() => goToBooking()}
            className="group inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#C9A24A] hover:text-[#DFBC6A] transition-colors cursor-pointer"
          >
            <span>Solicitar diagnóstico en tu próxima cita</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </motion.div>

        {/* Right 7 Columns: GPU Clip-Path Comparison Plate */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7"
        >
          <div
            ref={containerRef}
            role="slider"
            tabIndex={0}
            aria-label="Comparador visual de antes y después del servicio"
            aria-valuemin={6}
            aria-valuemax={94}
            aria-valuenow={Math.round(sliderPos)}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative aspect-[16/11] rounded-2xl overflow-hidden border border-[#F5F2EB]/14 bg-[#111114] select-none touch-none cursor-ew-resize focus:outline-none focus:ring-2 focus:ring-[#C9A24A]"
          >
            {/* Base Layer: DESPUÉS (Resultado terminado) */}
            <img
              src="https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1400&q=85"
              alt="Resultado final después del ritual de corte y barba"
              draggable="false"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            <span className="absolute top-4 right-4 z-10 px-3 py-1 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#C9A24A]/45 font-editorial-mono text-[0.64rem] uppercase tracking-[0.18em] text-[#DFBC6A]">
              Después · Acabado
            </span>

            {/* Clipped Layer: ANTES (Estado previo en tono monocromo editorial) */}
            <div
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              className="absolute inset-0 pointer-events-none will-change-[clip-path]"
            >
              <img
                src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1400&q=85"
                alt="Estado inicial antes del corte"
                draggable="false"
                loading="lazy"
                className="w-full h-full object-cover grayscale contrast-95 brightness-75"
              />
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#F5F2EB]/18 font-editorial-mono text-[0.64rem] uppercase tracking-[0.18em] text-[#F5F2EB]/80">
                Antes · Diagnóstico
              </span>
            </div>

            {/* Precision Vertical Hairline & Tactile Handle */}
            <div
              style={{ left: `${sliderPos}%` }}
              className="absolute top-0 bottom-0 w-[1.5px] bg-[#C9A24A] -translate-x-1/2 pointer-events-none z-20"
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#09090B]/95 border border-[#C9A24A] shadow-[0_8px_24px_rgba(0,0,0,0.65)] flex items-center justify-center text-[#DFBC6A]">
                <MoveHorizontal className="w-4 h-4" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
