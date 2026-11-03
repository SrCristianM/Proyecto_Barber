import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

const FAQS = [
  {
    q: "¿Cómo funciona la reserva de turnos en línea?",
    a: "Eliges el servicio o paquete, seleccionas a tu maestro barbero preferido y escoges entre los horarios libres en tiempo real. Tu turno queda bloqueado al instante sin llamadas ni esperas."
  },
  {
    q: "¿Puedo cancelar o reprogramar mi cita si surge un imprevisto?",
    a: "Sí. Desde tu Portal de Cliente o mediante el enlace interactivo de recordatorio puedes confirmar, reprogramar o cancelar tu cita fácilmente respetando la anticipación sugerida."
  },
  {
    q: "¿Qué incluye cada servicio de corte o barba?",
    a: "Todos nuestros rituales incluyen diagnóstico morfológico inicial, ejecución con herramientas esterilizadas grado clínico y estilizado final con productos profesionales de nuestra boutique."
  },
  {
    q: "¿Atienden sin cita previa?",
    a: "Recibimos clientes espontáneos según disponibilidad inmediata en sala, pero recomendamos reservar en línea para garantizarte cero tiempo de espera con tu barbero de cabecera."
  },
  {
    q: "¿Qué métodos de pago aceptan en el estudio?",
    a: "Aceptamos efectivo, transferencias inmediatas (Nequi, Daviplata, códigos QR) y tarjetas débito o crédito directamente en recepción al finalizar tu servicio."
  }
];

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="py-24 sm:py-32 bg-[#09090B]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Sticky Header */}
        <div className="lg:col-span-5 lg:sticky lg:top-28">
          <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
            07 / Consultas Frecuentes
          </div>
          <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.04] mb-4">
            Todo claro antes de{" "}
            <span className="italic font-medium text-[#DFBC6A]">tomar asiento.</span>
          </h2>
          <p className="text-sm sm:text-base text-[#A19B90] max-w-sm leading-relaxed">
            Respuestas directas sobre reservas, puntualidad, protocolos de higiene y pagos en
            sala.
          </p>
        </div>

        {/* Right Architectural Hairline Accordion */}
        <div className="lg:col-span-7 divide-y divide-[#F5F2EB]/10 border-t border-b border-[#F5F2EB]/10">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="w-full py-6 flex items-start justify-between gap-6 text-left group cursor-pointer"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-editorial-mono text-xs text-[#C9A24A] shrink-0">
                      0{idx + 1}
                    </span>
                    <span
                      className={`text-base sm:text-lg font-medium transition-colors ${
                        isOpen
                          ? "text-[#DFBC6A]"
                          : "text-[#F5F2EB] group-hover:text-[#DFBC6A]"
                      }`}
                    >
                      {item.q}
                    </span>
                  </div>

                  <span className="mt-1 w-7 h-7 rounded-full border border-[#F5F2EB]/15 flex items-center justify-center text-[#A19B90] group-hover:border-[#C9A24A] group-hover:text-[#C9A24A] transition-colors shrink-0">
                    {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={shouldReduceMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 pl-8 pr-6 text-sm text-[#A19B90] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
