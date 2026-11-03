import { useState, useRef } from "react";
import { ArrowUpRight, Scissors } from "lucide-react";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  useReducedMotion
} from "motion/react";
import { useSmartBookingNavigate } from "../services/landingPublicService.js";

const FALLBACK_PORTRAIT =
  "https://images.unsplash.com/photo-1618077360395-f3068be8e001?auto=format&fit=crop&w=900&q=85";

function resolveBarberSlotStats(barber = {}) {
  const totalSlots = Math.max(1, Number(barber.turnos_hoy ?? 20) || 20);
  const bookedToday = Math.max(0, Number(barber.citas_hoy ?? 0));
  const freeSlots =
    barber.cupos_libres_hoy !== undefined
      ? Math.max(0, Number(barber.cupos_libres_hoy))
      : Math.max(0, totalSlots - bookedToday);
  return { totalSlots, bookedToday, freeSlots };
}

function formatFreeSlotsLabel(freeSlots) {
  if (freeSlots <= 0) return "Sin cupos libres hoy";
  return `${freeSlots} ${freeSlots === 1 ? "cupo libre" : "cupos libres"} hoy`;
}

export default function BarbersSection({ barbers = [] }) {
  const shouldReduceMotion = useReducedMotion();
  const { goToBooking } = useSmartBookingNavigate();
  const stageRef = useRef(null);
  const [focusedIdx, setFocusedIdx] = useState(0);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"]
  });

  const railScaleY = useTransform(scrollYProgress, [0.05, 0.95], [0, 1]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (shouldReduceMotion || barbers.length <= 1) return;
    const clamped = Math.max(0, Math.min(0.999, latest));
    const idx = Math.floor(clamped * barbers.length);
    setFocusedIdx((prev) => (prev === idx ? prev : idx));
  });

  if (!barbers || barbers.length === 0) return null;

  const safeIdx = Math.min(focusedIdx, Math.max(barbers.length - 1, 0));
  const activeBarber = barbers[safeIdx] || barbers[0];
  const activeFullName =
    activeBarber.nombre_completo ||
    `${activeBarber.nombre || ""} ${activeBarber.apellido || ""}`.trim();
  const activeStats = resolveBarberSlotStats(activeBarber);

  return (
    <section id="barberos" className="relative bg-[#0E0E11] hairline-y">
      {/* Mobile / Reduced-Motion Clean Portrait Roster */}
      <div
        className={`${
          shouldReduceMotion ? "block" : "lg:hidden"
        } py-24 px-5 sm:px-8 max-w-7xl mx-auto`}
      >
        <div className="pb-10 hairline-b mb-10">
          <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
            04 / Maestros de Silla
          </div>
          <h2 className="font-editorial-serif text-4xl sm:text-5xl font-semibold text-[#F5F2EB] leading-[1.02]">
            Manos que dominan{" "}
            <span className="italic font-medium text-[#DFBC6A]">el oficio.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {barbers.map((barber, idx) => {
            const fullName =
              barber.nombre_completo ||
              `${barber.nombre || ""} ${barber.apellido || ""}`.trim();
            const slotStats = resolveBarberSlotStats(barber);
            return (
              <article
                key={barber.id_barbero || idx}
                className="rounded-2xl border border-[#F5F2EB]/10 bg-[#121216] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/4.4] bg-[#09090B]">
                    <img
                      src={barber.imagen_url}
                      alt={fullName}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_PORTRAIT;
                      }}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#09090B]/85 backdrop-blur-md border border-[#C9A24A]/35 font-editorial-mono text-[0.62rem] uppercase tracking-[0.16em] text-[#DFBC6A]">
                        Silla 0{idx + 1}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#09090B]/85 backdrop-blur-md border border-[#F5F2EB]/15 font-editorial-mono text-[0.62rem] text-[#F5F2EB]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            slotStats.freeSlots > 0 ? "bg-emerald-400" : "bg-amber-400"
                          }`}
                        />
                        {formatFreeSlotsLabel(slotStats.freeSlots)}
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 font-editorial-mono text-[0.62rem] uppercase tracking-[0.2em] text-[#C9A24A] mb-1">
                      <span>Maestro de Silla</span>
                      <span className="text-[#D6D1C7]">
                        {slotStats.freeSlots}/{slotStats.totalSlots} libres
                      </span>
                    </div>
                    <h3 className="font-editorial-serif text-2xl font-semibold text-[#F5F2EB] mb-2">
                      {fullName}
                    </h3>
                    <p className="text-xs text-[#A19B90]">{barber.especialidad}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => goToBooking({ barberoId: barber.id_barbero })}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#C9A24A] text-[#09090B] text-xs font-bold uppercase tracking-[0.13em] flex items-center justify-between cursor-pointer"
                  >
                    <span>Agendar con {barber.nombre}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Desktop Pinned Progressive Master Spotlight Stage (>= lg) */}
      {!shouldReduceMotion && (
        <div
          ref={stageRef}
          style={{ height: `${Math.max(barbers.length, 2) * 62}vh` }}
          className="hidden lg:block relative"
        >
          <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center">
            {/* Subtle Oversized Chair Index Watermark */}
            <div
              aria-hidden="true"
              className="absolute right-10 bottom-4 font-editorial-serif text-[15rem] leading-none font-semibold text-[#F5F2EB]/[0.025] select-none pointer-events-none"
            >
              0{safeIdx + 1}
            </div>

            <div className="max-w-7xl w-full mx-auto px-8 grid grid-cols-12 gap-12 items-center relative z-10">
              {/* Left 5 Columns: Focal Studio Portrait Frame */}
              <div className="col-span-5">
                <div className="relative rounded-2xl overflow-hidden border border-[#C9A24A]/35 bg-[#121216] shadow-[0_32px_70px_rgba(0,0,0,0.75)]">
                  <div className="relative aspect-[4/4.6] overflow-hidden bg-[#09090B]">
                    {barbers.map((barberItem, pIdx) => {
                      const isCurrentPortrait = pIdx === safeIdx;
                      const portraitAlt =
                        barberItem.nombre_completo ||
                        `${barberItem.nombre || ""} ${barberItem.apellido || ""}`.trim();
                      return (
                        <img
                          key={barberItem.id_barbero || pIdx}
                          src={barberItem.imagen_url}
                          alt={portraitAlt}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_PORTRAIT;
                          }}
                          className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-500 ease-out ${
                            isCurrentPortrait
                              ? "opacity-100 scale-100 z-[1]"
                              : "opacity-0 scale-105 z-0 pointer-events-none"
                          }`}
                        />
                      );
                    })}

                    <div className="absolute inset-0 z-[2] bg-gradient-to-t from-[#121216] via-[#121216]/15 to-transparent pointer-events-none" />

                    <div className="absolute top-4 left-4 right-4 z-[3] flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-[#09090B]/85 backdrop-blur-md border border-[#C9A24A]/40 font-editorial-mono text-[0.64rem] uppercase tracking-[0.18em] text-[#DFBC6A]">
                        Silla 0{safeIdx + 1}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#09090B]/85 backdrop-blur-md border border-[#F5F2EB]/15 font-editorial-mono text-[0.64rem] text-[#F5F2EB]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            activeStats.freeSlots > 0 ? "bg-emerald-400" : "bg-amber-400"
                          }`}
                        />
                        {formatFreeSlotsLabel(activeStats.freeSlots)}
                      </span>
                    </div>

                    <div className="absolute bottom-5 left-5 right-5 z-[3]">
                      <h3 className="font-editorial-serif text-3xl font-semibold text-[#F5F2EB] leading-tight mb-3">
                        {activeFullName}
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          goToBooking({ barberoId: activeBarber.id_barbero })
                        }
                        className="w-full py-3 px-4 rounded-xl bg-[#C9A24A] hover:bg-[#DFBC6A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span>Reservar turno con {activeBarber.nombre}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 7 Columns: Progressive Scroll-Focused Master Roster */}
              <div className="col-span-7">
                <div className="mb-8">
                  <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-2.5">
                    04 / Maestros de Silla · Enfoque Progresivo
                  </div>
                  <h2 className="font-editorial-serif text-4xl xl:text-5xl font-semibold text-[#F5F2EB] leading-[1.03]">
                    Manos que dominan{" "}
                    <span className="italic font-medium text-[#DFBC6A]">el oficio.</span>
                  </h2>
                </div>

                <div className="relative pl-8">
                  {/* Continuous Brass Scroll Progress Rail */}
                  <div
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[1px] bg-[#F5F2EB]/15 overflow-hidden"
                  >
                    <motion.div
                      style={{ scaleY: railScaleY }}
                      className="w-full h-full bg-[#C9A24A] origin-top"
                    />
                  </div>

                  <div className="divide-y divide-[#F5F2EB]/10">
                    {barbers.map((barber, idx) => {
                      const isFocused = idx === safeIdx;
                      const fullName =
                        barber.nombre_completo ||
                        `${barber.nombre || ""} ${barber.apellido || ""}`.trim();
                      const rowStats = resolveBarberSlotStats(barber);
                      const specialties = String(
                        barber.especialidad || "Corte Clásico"
                      )
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean);

                      return (
                        <div
                          key={barber.id_barbero || idx}
                          className={`py-5 transition-all duration-500 select-none ${
                            isFocused ? "opacity-100 translate-x-1" : "opacity-25"
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-4 mb-1.5">
                            <div className="flex items-baseline gap-3">
                              <span className="font-editorial-mono text-xs text-[#C9A24A]">
                                0{idx + 1}
                              </span>
                              <h3 className="font-editorial-serif text-2xl xl:text-3xl font-semibold text-[#F5F2EB]">
                                {fullName}
                              </h3>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F5F2EB]/[0.05] border border-[#F5F2EB]/12 font-editorial-mono text-[0.62rem] text-[#D6D1C7]">
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    rowStats.freeSlots > 0 ? "bg-emerald-400" : "bg-amber-400"
                                  }`}
                                />
                                {rowStats.freeSlots}/{rowStats.totalSlots} libres
                              </span>
                              <span className="font-editorial-mono text-[0.65rem] uppercase tracking-[0.18em] text-[#DFBC6A]">
                                {isFocused ? "En foco" : `Silla 0${idx + 1}`}
                              </span>
                            </div>
                          </div>

                          <div className="pl-7 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-1.5">
                              {specialties.map((sp) => (
                                <span
                                  key={sp}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#F5F2EB]/[0.05] border border-[#F5F2EB]/10 text-xs text-[#D6D1C7]"
                                >
                                  <Scissors className="w-2.5 h-2.5 text-[#C9A24A]" />
                                  {sp}
                                </span>
                              ))}
                            </div>

                            {isFocused && (
                              <button
                                type="button"
                                onClick={() => goToBooking({ barberoId: barber.id_barbero })}
                                className="inline-flex items-center gap-1 font-editorial-mono text-[0.68rem] uppercase tracking-[0.16em] text-[#C9A24A] hover:text-[#DFBC6A] cursor-pointer"
                              >
                                <span>Agendar directo</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
