import { useState, useEffect, useMemo } from "react";
import { ArrowRight, Clock, Scissors, User, Sparkles } from "lucide-react";
import { formatCOP, useSmartBookingNavigate } from "../services/landingPublicService.js";

export default function QuickBookingBar({ services = [], barbers = [] }) {
  const { goToBooking } = useSmartBookingNavigate();

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedBarberId, setSelectedBarberId] = useState("");

  useEffect(() => {
    if (services.length > 0 && !selectedServiceId) {
      setSelectedServiceId(String(services[0].id_servicio));
    }
  }, [services, selectedServiceId]);

  const activeService = useMemo(() => {
    return (
      services.find((s) => String(s.id_servicio) === String(selectedServiceId)) ||
      services[0] ||
      null
    );
  }, [services, selectedServiceId]);

  const handleBookNow = (e) => {
    e.preventDefault();
    goToBooking({
      servicioId: activeService?.id_servicio || undefined,
      barberoId: selectedBarberId || undefined
    });
  };

  return (
    <form
      onSubmit={handleBookNow}
      aria-label="Reserva rápida de turno"
      className="w-full rounded-2xl border border-[#F5F2EB]/12 bg-[#111114]/90 backdrop-blur-xl p-3 sm:p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        {/* Servicio real sincronizado */}
        <div className="md:col-span-5 rounded-xl bg-[#0B0B0E] border border-[#F5F2EB]/8 px-3.5 py-2.5 flex flex-col justify-center focus-within:border-[#C9A24A]/70 transition-colors">
          <label
            htmlFor="landing-quick-service"
            className="flex items-center gap-1.5 font-editorial-mono text-[0.62rem] uppercase tracking-[0.18em] text-[#A19B90] mb-1"
          >
            <Scissors className="w-3 h-3 text-[#C9A24A]" />
            <span>Servicio</span>
          </label>
          <select
            id="landing-quick-service"
            value={selectedServiceId}
            onChange={(e) => setSelectedServiceId(e.target.value)}
            style={{
              backgroundColor: "transparent",
              border: "none",
              boxShadow: "none",
              padding: "0 1.75rem 0 0",
              borderRadius: 0
            }}
            className="w-full text-sm font-medium text-[#F5F2EB] focus:ring-0 cursor-pointer truncate"
          >
            {services.map((service) => (
              <option
                key={service.id_servicio}
                value={service.id_servicio}
                className="bg-[#121215] text-[#F5F2EB]"
              >
                {service.nombre} — {formatCOP(service.precio)}
              </option>
            ))}
          </select>
        </div>

        {/* Barbero real sincronizado */}
        <div className="md:col-span-4 rounded-xl bg-[#0B0B0E] border border-[#F5F2EB]/8 px-3.5 py-2.5 flex flex-col justify-center focus-within:border-[#C9A24A]/70 transition-colors">
          <label
            htmlFor="landing-quick-barber"
            className="flex items-center gap-1.5 font-editorial-mono text-[0.62rem] uppercase tracking-[0.18em] text-[#A19B90] mb-1"
          >
            <User className="w-3 h-3 text-[#C9A24A]" />
            <span>Maestro Barbero</span>
          </label>
          <select
            id="landing-quick-barber"
            value={selectedBarberId}
            onChange={(e) => setSelectedBarberId(e.target.value)}
            style={{
              backgroundColor: "transparent",
              border: "none",
              boxShadow: "none",
              padding: "0 1.75rem 0 0",
              borderRadius: 0
            }}
            className="w-full text-sm font-medium text-[#F5F2EB] focus:ring-0 cursor-pointer truncate"
          >
            <option value="" className="bg-[#121215] text-[#F5F2EB]">
              Primer turno disponible
            </option>
            {barbers.map((barber) => (
              <option
                key={barber.id_barbero}
                value={barber.id_barbero}
                className="bg-[#121215] text-[#F5F2EB]"
              >
                {barber.nombre_completo || `${barber.nombre} ${barber.apellido}`}
              </option>
            ))}
          </select>
        </div>

        {/* Resumen dinámico + CTA */}
        <div className="md:col-span-3 flex items-stretch">
          <button
            type="submit"
            className="w-full min-h-[54px] rounded-xl bg-[#C9A24A] hover:bg-[#DFBC6A] active:scale-[0.985] text-[#09090B] px-4 py-2.5 flex items-center justify-between gap-2 transition-all cursor-pointer group"
          >
            <div className="text-left">
              <div className="text-xs font-bold uppercase tracking-[0.1em] leading-tight">
                Agendar turno
              </div>
              {activeService && (
                <div className="flex items-center gap-1.5 font-editorial-mono text-[0.66rem] text-[#09090B]/80 mt-0.5">
                  <Clock className="w-3 h-3" />
                  <span>{activeService.duracion_minutos} min</span>
                  <span>·</span>
                  <span>{formatCOP(activeService.precio)}</span>
                </div>
              )}
            </div>
            <span className="w-8 h-8 rounded-lg bg-[#09090B]/12 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:translate-x-0.5">
              <ArrowRight className="w-4 h-4 text-[#09090B]" />
            </span>
          </button>
        </div>
      </div>

      <div className="mt-2.5 px-1 flex flex-wrap items-center justify-between gap-2 text-[0.68rem] text-[#A19B90]">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-[#C9A24A]" />
          Confirmación digital inmediata y recordatorios automáticos por WhatsApp.
        </span>
        <span className="font-editorial-mono text-[0.64rem] uppercase tracking-[0.14em] text-[#C9A24A]/85">
          Sin filas · Sin recargos
        </span>
      </div>
    </form>
  );
}
