import { useState, useRef, useEffect } from "react";
import { X, ArrowUpRight } from "lucide-react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
  useReducedMotion
} from "motion/react";
import { useSmartBookingNavigate } from "../services/landingPublicService.js";

const LOOKBOOK_PLATES = [
  {
    id: "look-01",
    code: "LK — 01",
    title: "High Skin Fade & Textura",
    category: "Corte Contemporáneo",
    src: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1000&q=85",
    notes: "Transición limpia desde navaja cero con desconexión texturizada en coronilla."
  },
  {
    id: "look-02",
    code: "LK — 02",
    title: "Esculpido Imperial de Barba",
    category: "Visagismo Facial",
    src: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85",
    notes: "Alineación mandibular progresiva con hidratación profunda en frío."
  },
  {
    id: "look-03",
    code: "LK — 03",
    title: "Crop Texturizado & Contorno",
    category: "Vanguardia",
    src: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1000&q=85",
    notes: "Flequillo estructurado con acabado mate sin brillo residual."
  },
  {
    id: "look-04",
    code: "LK — 04",
    title: "Ritual de Navaja al Vapor",
    category: "Afeitado Tradicional",
    src: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&w=1000&q=85",
    notes: "Doble toalla caliente con aceites esenciales de cedro y perfilado quirúrgico."
  },
  {
    id: "look-05",
    code: "LK — 05",
    title: "Sastrería Clásica a Tijera",
    category: "Ejecutivo",
    src: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1000&q=85",
    notes: "Caída natural trabajada exclusivamente a peine y tijera de filo dulce."
  },
  {
    id: "look-06",
    code: "LK — 06",
    title: "Estación Privada Tu Turno",
    category: "Atmósfera",
    src: "https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=1000&q=85",
    notes: "Iluminación cálida calibrada y sillería clásica de cuero para máximo confort."
  }
];

export default function Gallery() {
  const [selectedLook, setSelectedLook] = useState(null);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const stageRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { goToBooking } = useSmartBookingNavigate();

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 30,
    restDelta: 0.001
  });

  // Horizontal reel travel across the 6 plates
  const trackX = useTransform(smoothProgress, [0, 1], ["4%", "-58%"]);
  const progressBarScaleX = useTransform(scrollYProgress, [0, 1], [0.16, 1]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(0.999, latest));
    const idx = Math.floor(clamped * LOOKBOOK_PLATES.length);
    setFocusedIdx((prev) => (prev === idx ? prev : idx));
  });

  useEffect(() => {
    if (!selectedLook) return;
    const handleKey = (e) => {
      if (e.key === "Escape") setSelectedLook(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedLook]);

  const activePlate = LOOKBOOK_PLATES[focusedIdx] || LOOKBOOK_PLATES[0];

  return (
    <section id="galeria" className="relative bg-[#09090B]">
      {/* Mobile / Reduced-Motion Clean Layout */}
      <div className={`${shouldReduceMotion ? "block" : "lg:hidden"} py-24 px-5 sm:px-8 max-w-7xl mx-auto`}>
        <div className="pb-10 hairline-b mb-10">
          <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
            03 / Portafolio Visual
          </div>
          <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.02]">
            Archivo de <span className="italic font-medium text-[#DFBC6A]">autor.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {LOOKBOOK_PLATES.map((look) => (
            <button
              key={look.id}
              type="button"
              onClick={() => setSelectedLook(look)}
              className="group block w-full text-left cursor-pointer"
            >
              <div className="relative aspect-[4/4.4] rounded-2xl overflow-hidden border border-[#F5F2EB]/12 bg-[#121215]">
                <img
                  src={look.src}
                  alt={look.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="font-editorial-mono text-[0.62rem] uppercase tracking-[0.18em] text-[#C9A24A]">
                    {look.code} · {look.category}
                  </div>
                  <div className="font-editorial-serif text-2xl font-semibold text-[#F5F2EB] mt-0.5">
                    {look.title}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Pinned Horizontal Focus Stage (>= lg) */}
      {!shouldReduceMotion && (
        <div ref={stageRef} className="hidden lg:block relative h-[270vh]">
          <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between py-20">
            {/* Top Bar inside Sticky Stage */}
            <div className="max-w-7xl w-full mx-auto px-8 flex items-end justify-between gap-8 pb-6 hairline-b">
              <div>
                <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-2">
                  03 / Portafolio Visual · Recorrido Focal
                </div>
                <h2 className="font-editorial-serif text-4xl xl:text-5xl font-semibold text-[#F5F2EB] leading-none">
                  Archivo de <span className="italic font-medium text-[#DFBC6A]">autor.</span>
                </h2>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-right">
                  <div className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.2em] text-[#A19B90]">
                    Enfoque activo
                  </div>
                  <div className="font-editorial-mono text-sm text-[#DFBC6A] font-semibold mt-0.5">
                    PLACA 0{focusedIdx + 1} / 0{LOOKBOOK_PLATES.length}
                  </div>
                </div>
                <div className="w-32 h-[2px] bg-[#F5F2EB]/12 overflow-hidden">
                  <motion.div
                    style={{ scaleX: progressBarScaleX }}
                    className="h-full w-full bg-[#C9A24A] origin-left"
                  />
                </div>
              </div>
            </div>

            {/* Center Horizontal Gliding Filmstrip with Progressive Optical Spotlight */}
            <div className="relative w-full overflow-hidden my-auto py-4">
              <motion.div
                style={{ x: trackX }}
                className="flex items-center gap-8 px-12 w-max will-change-transform"
              >
                {LOOKBOOK_PLATES.map((look, idx) => {
                  const isFocused = idx === focusedIdx;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => setSelectedLook(look)}
                      onMouseEnter={() => setFocusedIdx(idx)}
                      className={`group relative w-[360px] xl:w-[400px] shrink-0 text-left transition-all duration-500 ease-out cursor-pointer focus:outline-none ${
                        isFocused
                          ? "opacity-100 scale-100"
                          : "opacity-30 scale-[0.91] hover:opacity-75"
                      }`}
                    >
                      <div
                        className={`relative aspect-[4/4.3] rounded-2xl overflow-hidden bg-[#121215] border transition-colors duration-500 ${
                          isFocused
                            ? "border-[#C9A24A]/65 shadow-[0_28px_64px_rgba(0,0,0,0.8)]"
                            : "border-[#F5F2EB]/10"
                        }`}
                      >
                        <img
                          src={look.src}
                          alt={look.title}
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src =
                              "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85";
                          }}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/92 via-[#09090B]/15 to-transparent" />

                        <div className="absolute top-4 left-4">
                          <span
                            className={`px-2.5 py-1 rounded-full font-editorial-mono text-[0.62rem] uppercase tracking-[0.18em] backdrop-blur-md border ${
                              isFocused
                                ? "bg-[#09090B]/85 border-[#C9A24A]/50 text-[#DFBC6A]"
                                : "bg-[#09090B]/65 border-[#F5F2EB]/15 text-[#A19B90]"
                            }`}
                          >
                            {look.code}
                          </span>
                        </div>

                        <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                          <div>
                            <div className="font-editorial-mono text-[0.62rem] uppercase tracking-[0.18em] text-[#C9A24A]">
                              {look.category}
                            </div>
                            <div className="font-editorial-serif text-2xl font-semibold text-[#F5F2EB] leading-tight mt-0.5">
                              {look.title}
                            </div>
                          </div>

                          <span className="w-9 h-9 rounded-full bg-[#09090B]/85 border border-[#F5F2EB]/20 flex items-center justify-center text-[#F5F2EB] group-hover:border-[#C9A24A] group-hover:text-[#C9A24A] transition-colors shrink-0">
                            <ArrowUpRight className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </div>

            {/* Bottom Focused Technical Note Readout */}
            <div className="max-w-7xl w-full mx-auto px-8 pt-5 hairline-t flex items-center justify-between gap-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePlate.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-baseline gap-4 min-w-0"
                >
                  <span className="font-editorial-mono text-xs uppercase tracking-[0.18em] text-[#C9A24A] shrink-0">
                    {activePlate.code} · Nota Técnica:
                  </span>
                  <p className="text-sm text-[#D6D1C7] truncate">{activePlate.notes}</p>
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setSelectedLook(activePlate)}
                className="shrink-0 font-editorial-mono text-[0.68rem] uppercase tracking-[0.18em] text-[#C9A24A] hover:text-[#DFBC6A] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Inspeccionar placa</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editorial Lightbox Modal */}
      <AnimatePresence>
        {selectedLook && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={selectedLook.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setSelectedLook(null)}
            className="fixed inset-0 z-50 bg-[#09090B]/92 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-2xl overflow-hidden border border-[#F5F2EB]/15 bg-[#111114] grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-7 bg-[#09090B] aspect-[4/4] md:aspect-auto">
                <img
                  src={selectedLook.src}
                  alt={selectedLook.title}
                  className="w-full h-full object-cover max-h-[72vh]"
                />
              </div>

              <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <span className="font-editorial-mono text-xs uppercase tracking-[0.2em] text-[#C9A24A]">
                      {selectedLook.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedLook(null)}
                      aria-label="Cerrar vista ampliada"
                      className="w-9 h-9 rounded-full border border-[#F5F2EB]/15 flex items-center justify-center text-[#A19B90] hover:text-[#F5F2EB] hover:border-[#C9A24A] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="font-editorial-mono text-[0.65rem] uppercase tracking-[0.18em] text-[#A19B90] mb-2">
                    {selectedLook.category}
                  </div>
                  <h3 className="font-editorial-serif text-3xl font-semibold text-[#F5F2EB] leading-tight mb-4">
                    {selectedLook.title}
                  </h3>
                  <p className="text-sm text-[#A19B90] leading-relaxed">{selectedLook.notes}</p>
                </div>

                <div className="pt-8 mt-8 border-t border-[#F5F2EB]/10">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLook(null);
                      goToBooking();
                    }}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#C9A24A] hover:bg-[#DFBC6A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Agendar este estilo</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
