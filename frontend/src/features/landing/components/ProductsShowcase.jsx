import { ArrowUpRight, PackageCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { formatCOP, useSmartBookingNavigate } from "../services/landingPublicService.js";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];

export default function ProductsShowcase({ products = [] }) {
  const shouldReduceMotion = useReducedMotion();
  const { goToProductsStore } = useSmartBookingNavigate();

  if (!products || products.length === 0) return null;

  return (
    <section id="productos" className="py-24 sm:py-32 bg-[#09090B]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-14 hairline-b mb-14">
          <div>
            <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
              05 / Boutique &amp; Apotecario
            </div>
            <h2 className="font-editorial-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F5F2EB] leading-[1.02]">
              Fórmulas para{" "}
              <span className="italic font-medium text-[#DFBC6A]">llevar a casa.</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={goToProductsStore}
            className="self-start md:self-end group inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#F5F2EB]/18 hover:border-[#C9A24A] text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F2EB] hover:text-[#C9A24A] transition-colors cursor-pointer"
          >
            <span>Abrir catálogo completo</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        {/* Product Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {products.slice(0, 6).map((prod, idx) => {
            const inStock = Number(prod.stock || 0) > 0;
            return (
              <motion.article
                key={prod.id_producto || idx}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.6,
                  delay: Math.min(idx * 0.08, 0.25),
                  ease: EDITORIAL_EASE
                }}
                className="group flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/4.2] rounded-2xl overflow-hidden border border-[#F5F2EB]/10 bg-[#121215] mb-5">
                    <img
                      src={prod.imagen_url}
                      alt={prod.nombre}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=85";
                      }}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-transparent to-transparent" />

                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#F5F2EB]/14 font-editorial-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#DFBC6A]">
                        {prod.categoria}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#F5F2EB]/14 font-editorial-mono text-[0.6rem] text-[#F5F2EB]/90">
                        <PackageCheck className="w-3 h-3 text-[#C9A24A]" />
                        {inStock ? `${prod.stock} disp.` : "Por encargo"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h3 className="font-editorial-serif text-2xl font-semibold text-[#F5F2EB] group-hover:text-[#DFBC6A] transition-colors leading-snug">
                      {prod.nombre}
                    </h3>
                    <span className="font-editorial-mono text-base font-semibold text-[#C9A24A] shrink-0">
                      {formatCOP(prod.precio)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-[#F5F2EB]/10 flex items-center justify-between">
                  <span className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.16em] text-[#A19B90]">
                    {inStock ? "Entrega inmediata en barbería" : "Consultar disponibilidad"}
                  </span>
                  <button
                    type="button"
                    onClick={goToProductsStore}
                    className="inline-flex items-center gap-1 font-editorial-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#F5F2EB] group-hover:text-[#C9A24A] transition-colors cursor-pointer"
                  >
                    <span>Reservar</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
