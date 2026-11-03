import { useRef } from "react";
import { Star } from "lucide-react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";

const CHRONICLES = [
  {
    quote:
      "Reservar desde el celular toma treinta segundos y cuando llegas tu silla ya está lista. La atención al detalle en el degradado y la toalla al vapor están a otro nivel.",
    author: "Sebastián Valdés",
    service: "Corte + Barba · Cliente verificado",
    meta: "14 visitas registradas"
  },
  {
    quote:
      "Por fin una barbería que respeta la hora agendada. El diagnóstico antes de cortar hizo toda la diferencia en cómo crece mi corte a las tres semanas.",
    author: "Andrés Felipe Mora",
    service: "Corte Clásico · Cliente verificado",
    meta: "9 visitas registradas"
  },
  {
    quote:
      "El ritual de afeitado tradicional y los recordatorios por WhatsApp para confirmar o reprogramar sin llamadas hacen que no cambie este lugar por nada.",
    author: "Juan Camilo Restrepo",
    service: "Afeitado Premium · Cliente verificado",
    meta: "11 visitas registradas"
  }
];

function FocalChronicleRow({ item, index, shouldReduceMotion }) {
  const rowRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ["start 88%", "end 16%"]
  });

  // Illuminates as the quote crosses the reading focal band of the screen
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.36, 0.64, 1],
    shouldReduceMotion ? [1, 1, 1, 1] : [0.18, 1, 1, 0.22]
  );
  const x = useTransform(
    scrollYProgress,
    [0, 0.36, 0.64, 1],
    shouldReduceMotion ? [0, 0, 0, 0] : [18, 0, 0, -10]
  );

  return (
    <motion.blockquote
      ref={rowRef}
      style={{ opacity, x }}
      className="py-10 sm:py-12 border-t border-[#F5F2EB]/10 will-change-[opacity,transform]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-baseline">
        <div className="lg:col-span-3 flex items-center justify-between lg:flex-col lg:items-start gap-2">
          <span className="font-editorial-mono text-xs text-[#C9A24A]">
            CRÓNICA 0{index + 1}
          </span>
          <div className="flex items-center gap-1" aria-label="5 de 5 estrellas">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-3 h-3 fill-[#C9A24A] text-[#C9A24A]" />
            ))}
          </div>
        </div>

        <div className="lg:col-span-9">
          <p className="font-editorial-serif text-2xl sm:text-3xl lg:text-[2.35rem] font-medium text-[#F5F2EB] leading-[1.2] mb-5">
            “{item.quote}”
          </p>
          <footer className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-sm font-semibold text-[#F5F2EB]">{item.author}</span>
              <span className="mx-2 text-[#6E6960]">·</span>
              <span className="font-editorial-mono text-[0.65rem] uppercase tracking-[0.16em] text-[#A19B90]">
                {item.service}
              </span>
            </div>
            <span className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.18em] text-[#DFBC6A]">
              {item.meta}
            </span>
          </footer>
        </div>
      </div>
    </motion.blockquote>
  );
}

export default function ReviewsSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="py-24 sm:py-32 bg-[#0E0E11] hairline-b">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
              06 / Crónicas de Sala
            </div>
            <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.03]">
              Voces en <span className="italic font-medium text-[#DFBC6A]">foco.</span>
            </h2>
          </div>
          <p className="text-sm text-[#A19B90] max-w-sm leading-relaxed">
            Experiencias reales de clientes que gestionan sus citas y servicios desde nuestra
            plataforma.
          </p>
        </div>

        <div className="border-b border-[#F5F2EB]/10">
          {CHRONICLES.map((item, idx) => (
            <FocalChronicleRow
              key={item.author}
              item={item}
              index={idx}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
