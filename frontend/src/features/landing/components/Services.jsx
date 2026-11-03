import { useState, useMemo, useRef } from "react";
import { ArrowUpRight, Clock, Layers } from "lucide-react";
import {
  motion,
  useScroll,
  useMotionValueEvent,
  useReducedMotion
} from "motion/react";
import { formatCOP, useSmartBookingNavigate } from "../services/landingPublicService.js";

export default function Services({ services = [], packages = [] }) {
  const shouldReduceMotion = useReducedMotion();
  const { goToBooking } = useSmartBookingNavigate();
  const ledgerRef = useRef(null);
  const pointerLockUntilRef = useRef(0);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(services.map((s) => s.categoria).filter(Boolean))
    );
    const base = ["Todos", ...unique];
    if (packages.length > 0) base.push("Paquetes");
    return base;
  }, [services, packages]);

  const [activeCategory, setActiveCategory] = useState("Todos");
  const [focusedIndex, setFocusedIndex] = useState(0);

  const visibleItems = useMemo(() => {
    if (activeCategory === "Paquetes") {
      return packages.map((pkg, idx) => ({
        isPackage: true,
        id: pkg.id_paquete,
        nombre: pkg.nombre,
        categoria: `Ahorra ${pkg.descuento_porcentaje}%`,
        precio: pkg.precio_final || pkg.precio_base,
        precioOriginal: pkg.precio_base,
        duracion_minutos:
          (pkg.servicios || []).reduce(
            (acc, s) => acc + Number(s.duracion_minutos || 30),
            0
          ) || 60,
        descripcion:
          (pkg.servicios || []).map((s) => s.nombre).join(" + ") ||
          "Combinación exclusiva de servicios de autor con tarifa preferencial.",
        imagen_url:
          services[idx % Math.max(services.length, 1)]?.imagen_url ||
          "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85"
      }));
    }

    const filtered =
      activeCategory === "Todos"
        ? services
        : services.filter((s) => s.categoria === activeCategory);

    return filtered.map((s) => ({
      isPackage: false,
      id: s.id_servicio,
      nombre: s.nombre,
      categoria: s.categoria,
      precio: s.precio,
      duracion_minutos: s.duracion_minutos,
      descripcion: s.descripcion,
      imagen_url: s.imagen_url
    }));
  }, [activeCategory, services, packages]);

  // Progressive scroll spotlight across the service rows
  const { scrollYProgress } = useScroll({
    target: ledgerRef,
    offset: ["start 68%", "end 38%"]
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (shouldReduceMotion || visibleItems.length <= 1) return;
    if (Date.now() < pointerLockUntilRef.current) return;
    const clamped = Math.max(0, Math.min(0.999, latest));
    const nextIdx = Math.floor(clamped * visibleItems.length);
    setFocusedIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const handleManualFocus = (idx) => {
    pointerLockUntilRef.current = Date.now() + 900;
    setFocusedIndex(idx);
  };

  const safeIndex = Math.min(focusedIndex, Math.max(visibleItems.length - 1, 0));
  const activePreview = visibleItems[safeIndex] || visibleItems[0] || null;

  return (
    <section id="servicios" className="relative py-24 sm:py-32 bg-[#09090B]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Chapter Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 hairline-b">
          <div>
            <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
              01 / Carta Sartorial
            </div>
            <h2 className="font-editorial-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F5F2EB] leading-[1.02]">
              Rituales de corte{" "}
              <span className="italic font-medium text-[#DFBC6A]">&amp; navaja.</span>
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#A19B90] max-w-md leading-relaxed">
            Al desplazarte por la carta, cada ritual cobra foco en la placa lateral con su tarifa
            y tiempo exacto sincronizados con nuestra agenda.
          </p>
        </div>

        {/* Category Filter Strip */}
        <div
          role="tablist"
          aria-label="Categorías de servicios"
          className="flex items-center gap-2 overflow-x-auto py-6 no-scrollbar"
        >
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setFocusedIndex(0);
                }}
                className={`px-4 py-2 rounded-full text-xs font-medium tracking-[0.12em] uppercase whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#F5F2EB] text-[#09090B] font-semibold"
                    : "border border-[#F5F2EB]/12 text-[#A19B90] hover:border-[#C9A24A]/60 hover:text-[#F5F2EB]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Asymmetric Split: Sticky Live Preview Plate + Progressive Scroll-Focused Menu Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-4 items-start">
          {/* Left Sticky Plate */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            {activePreview && (
              <div className="rounded-2xl overflow-hidden border border-[#F5F2EB]/12 bg-[#111114]">
                <div className="relative aspect-[4/4.3] overflow-hidden bg-[#0D0D10]">
                  {visibleItems.map((srvItem, imgIdx) => {
                    const isCurrentImg = imgIdx === safeIndex;
                    return (
                      <img
                        key={`${srvItem.isPackage ? "pkg" : "srv"}-${srvItem.id}`}
                        src={srvItem.imagen_url}
                        alt={srvItem.nombre}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1000&q=85";
                        }}
                        className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-out ${
                          isCurrentImg
                            ? "opacity-100 scale-100 z-[1]"
                            : "opacity-0 scale-105 z-0 pointer-events-none"
                        }`}
                      />
                    );
                  })}
                  <div className="absolute inset-0 z-[2] bg-gradient-to-t from-[#111114] via-[#111114]/20 to-transparent pointer-events-none" />

                  <div className="absolute top-4 left-4 right-4 z-[3] flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#F5F2EB]/15 font-editorial-mono text-[0.64rem] uppercase tracking-[0.16em] text-[#DFBC6A]">
                      {String(safeIndex + 1).padStart(2, "0")} · {activePreview.categoria}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-[#F5F2EB]/15 font-editorial-mono text-[0.64rem] text-[#F5F2EB]">
                      <Clock className="w-3 h-3 text-[#C9A24A]" />
                      {activePreview.duracion_minutos} min
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h3 className="font-editorial-serif text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
                      {activePreview.nombre}
                    </h3>
                    <span className="font-editorial-mono text-lg font-semibold text-[#C9A24A] shrink-0">
                      {formatCOP(activePreview.precio)}
                    </span>
                  </div>
                  <p className="text-sm text-[#A19B90] leading-relaxed mb-5">
                    {activePreview.descripcion}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      goToBooking(
                        activePreview.isPackage
                          ? { paqueteId: activePreview.id }
                          : { servicioId: activePreview.id }
                      )
                    }
                    className="w-full py-3 px-4 rounded-xl bg-[#C9A24A] hover:bg-[#DFBC6A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Reservar {activePreview.nombre}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Progressive Scroll-Spotlight Menu Ledger */}
          <div
            ref={ledgerRef}
            className="lg:col-span-7 relative pl-5 sm:pl-7 divide-y divide-[#F5F2EB]/10 border-t border-b border-[#F5F2EB]/10"
          >
            {/* Architectural Vertical Rail */}
            <div
              aria-hidden="true"
              className="absolute left-0 top-0 bottom-0 w-[1px] bg-[#F5F2EB]/12"
            />

            {visibleItems.map((item, idx) => {
              const isFocused = safeIndex === idx;
              return (
                <div
                  key={`${item.isPackage ? "pkg" : "srv"}-${item.id}`}
                  onMouseEnter={() => handleManualFocus(idx)}
                  onFocus={() => handleManualFocus(idx)}
                  onClick={() => handleManualFocus(idx)}
                  className={`relative group py-8 sm:py-9 px-3 sm:px-5 transition-all duration-500 ${
                    isFocused
                      ? "opacity-100 bg-[#F5F2EB]/[0.03]"
                      : "opacity-35 hover:opacity-80"
                  }`}
                >
                  {/* Sliding Active Brass Focus Indicator on the Left Rail */}
                  {isFocused && (
                    <motion.span
                      layoutId="services-progressive-rail"
                      transition={{ type: "spring", stiffness: 320, damping: 30 }}
                      className="absolute -left-5 sm:-left-7 top-0 bottom-0 w-[2px] bg-[#C9A24A]"
                    />
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-4">
                    <div className="flex items-baseline gap-3.5 min-w-0">
                      <span
                        className={`font-editorial-mono text-xs transition-colors ${
                          isFocused ? "text-[#C9A24A]" : "text-[#6E6960]"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3
                        className={`font-editorial-serif text-2xl sm:text-[1.85rem] font-semibold transition-colors truncate ${
                          isFocused ? "text-[#F5F2EB]" : "text-[#D6D1C7]"
                        }`}
                      >
                        {item.nombre}
                      </h3>
                      {item.isPackage && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#C9A24A]/15 text-[#DFBC6A] font-editorial-mono text-[0.62rem] uppercase">
                          <Layers className="w-3 h-3" />
                          Pack
                        </span>
                      )}
                    </div>

                    <div className="hidden sm:block flex-1 border-b border-dashed border-[#F5F2EB]/12 mx-2" />

                    <div className="flex items-baseline gap-3 pl-7 sm:pl-0 shrink-0">
                      <span className="font-editorial-mono text-xs text-[#A19B90]">
                        {item.duracion_minutos} min
                      </span>
                      {item.precioOriginal > item.precio && (
                        <span className="font-editorial-mono text-xs text-[#6E6960] line-through">
                          {formatCOP(item.precioOriginal)}
                        </span>
                      )}
                      <span className="font-editorial-mono text-base sm:text-lg font-semibold text-[#F5F2EB]">
                        {formatCOP(item.precio)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pl-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-[#A19B90] leading-relaxed max-w-lg">
                      {item.descripcion}
                    </p>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        goToBooking(
                          item.isPackage ? { paqueteId: item.id } : { servicioId: item.id }
                        );
                      }}
                      className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 font-editorial-mono text-[0.68rem] uppercase tracking-[0.16em] text-[#C9A24A] hover:text-[#DFBC6A] transition-colors cursor-pointer"
                    >
                      <span>Reservar</span>
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
