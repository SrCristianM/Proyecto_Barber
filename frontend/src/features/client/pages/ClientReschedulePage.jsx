import { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import {
  Calendar,
  Clock,
  Scissors,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Phone,
  Sun,
  Moon
} from "lucide-react";
import { getRescheduleInfo, applyReschedule } from "../../admin/appointments/services/appointmentsService";
import { getLocalDateString, addDays } from "../../../shared/utils/dateUtils";

const AVAILABLE_SLOTS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00"
];

export default function ClientReschedulePage() {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const token = params.token || searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [appointment, setAppointment] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [rescheduleResult, setRescheduleResult] = useState(null);

  // Estados de nueva fecha y hora
  const minDate = getLocalDateString();
  const [nuevaFecha, setNuevaFecha] = useState(() => addDays(minDate, 1));
  const [nuevaHora, setNuevaHora] = useState("");
  const [periodFilter, setPeriodFilter] = useState("all"); // 'all' | 'morning' | 'afternoon'

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setErrorMsg("No se proporcionó un token válido para reagendar la cita.");
      return;
    }

    const fetchInfo = async () => {
      setLoading(true);
      try {
        const res = await getRescheduleInfo(token);
        if (res && res.success && res.appointment) {
          setAppointment(res.appointment);
          setErrorMsg(null);
        } else {
          setErrorMsg(res?.message || "No se encontró información de la cita para este enlace.");
        }
      } catch (err) {
        setErrorMsg(err.message || "Error al cargar la cita.");
      } finally {
        setLoading(false);
      }
    };

    fetchInfo();
  }, [token]);

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!nuevaFecha) {
      toast.error("Por favor selecciona una nueva fecha.");
      return;
    }
    if (!nuevaHora) {
      toast.error("Por favor selecciona un horario de atención.");
      return;
    }

    setSubmitting(true);
    try {
      const horaPayload = nuevaHora.length === 5 ? `${nuevaHora}:00` : nuevaHora;
      const res = await applyReschedule(token, {
        nueva_fecha: nuevaFecha,
        nueva_hora: horaPayload
      });

      if (res && res.success !== false) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#DFB755", "#E8C466", "#DDAE41", "#10B981"]
        });
        toast.success("¡Tu cita fue reprogramada con éxito!");
        setIsSuccess(true);
        setRescheduleResult({
          fecha: nuevaFecha,
          hora: nuevaHora,
          barbero: appointment?.barbero_nombre,
          servicios: appointment?.servicios?.map((s) => s.servicio_nombre).join(", ") || "Servicio de Barbería"
        });
      } else {
        toast.error(res?.message || "No se pudo reprogramar la cita en este horario.");
      }
    } catch (err) {
      toast.error(err.message || "Error al procesar el cambio de horario");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSlots = AVAILABLE_SLOTS.filter((time) => {
    const hour = parseInt(time.split(":")[0], 10);
    if (periodFilter === "morning") return hour < 12;
    if (periodFilter === "afternoon") return hour >= 12;
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-6 md:p-10">
      {/* Barra de cabecera */}
      <div className="max-w-2xl mx-auto w-full flex items-center justify-between pb-6 border-b border-border">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#DFB755] to-[#DDAE41] flex items-center justify-center text-zinc-950 font-black shadow-md">
            💈
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-foreground">Tu Turno Barber</h1>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
              Autogestión de Citas
            </p>
          </div>
        </Link>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
          ● Enlace WhatsApp
        </span>
      </div>

      {/* Contenido principal */}
      <div className="max-w-2xl mx-auto w-full py-8">
        {loading ? (
          <div className="p-12 text-center space-y-3 bg-card border border-border rounded-3xl shadow-sm">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-muted-foreground">Cargando los datos de tu cita...</p>
          </div>
        ) : errorMsg ? (
          <div className="p-8 rounded-3xl bg-destructive/10 border border-destructive/20 text-center space-y-4">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto" />
            <h2 className="text-lg font-bold text-destructive">Enlace no disponible</h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">{errorMsg}</p>
            <div className="pt-2">
              <Link
                to="/portal"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-xs"
              >
                Ir a mi portal de citas
              </Link>
            </div>
          </div>
        ) : isSuccess ? (
          /* Pantalla de Éxito al Reagendar */
          <div className="p-8 sm:p-10 rounded-3xl bg-card border border-border/80 text-center space-y-6 shadow-xl animate-fadeIn">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                ¡Reprogramación Confirmada!
              </span>
              <h2 className="text-2xl font-black text-foreground">Tu nuevo turno está listo</h2>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Hemos actualizado tu cita en tiempo real. Tu barbero y el equipo de recepción ya tienen registrado tu nuevo horario.
              </p>
            </div>

            {/* Resumen de la nueva cita */}
            <div className="p-5 rounded-2xl bg-secondary/30 border border-border/70 text-left space-y-3">
              <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                <span className="text-xs text-muted-foreground">Profesional</span>
                <span className="text-xs font-bold text-foreground">{rescheduleResult?.barbero}</span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                <span className="text-xs text-muted-foreground">Nueva Fecha</span>
                <span className="text-xs font-bold text-foreground flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-primary" />
                  {rescheduleResult?.fecha}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                <span className="text-xs text-muted-foreground">Nuevo Horario</span>
                <span className="text-xs font-mono font-bold text-foreground flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  {rescheduleResult?.hora}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Servicios</span>
                <span className="text-xs font-semibold text-foreground truncate max-w-[200px]">
                  {rescheduleResult?.servicios}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/portal/mis-citas"
                className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-xs transition-opacity hover:opacity-90 shadow-xs flex items-center justify-center gap-1.5"
              >
                <span>Ver en Mis Citas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/"
                className="flex-1 py-3 rounded-xl bg-secondary border border-border hover:bg-accent text-foreground font-semibold text-xs transition-colors flex items-center justify-center"
              >
                Volver al Inicio
              </Link>
            </div>
          </div>
        ) : (
          /* Formulario de Reagendamiento */
          <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="border-b border-border pb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                Gestión Autónoma
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-foreground">
                Reagendar Cita #{appointment.id_cita}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Hola <strong className="text-foreground">{appointment.cliente_nombre}</strong>, selecciona el nuevo día y horario que mejor te convenga:
              </p>
            </div>

            {/* Datos actuales */}
            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Barbero Asignado</span>
                <span className="font-bold text-foreground flex items-center gap-1.5 mt-0.5">
                  <Scissors className="w-3.5 h-3.5 text-primary" />
                  {appointment.barbero_nombre}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-bold block">Horario Anterior</span>
                <span className="font-mono text-muted-foreground flex items-center gap-1.5 mt-0.5 line-through">
                  <Clock className="w-3.5 h-3.5" />
                  {appointment.fecha} a las {appointment.hora}
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmReschedule} className="space-y-5">
              {/* Selector de Fecha */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                  1. Elige la nueva fecha
                </label>
                <div className="relative">
                  <input
                    type="date"
                    min={minDate}
                    value={nuevaFecha}
                    onChange={(e) => setNuevaFecha(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-input-background border border-input text-foreground text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
                    required
                  />
                </div>
              </div>

              {/* Selector de Horario */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    2. Selecciona tu turno
                  </label>
                  <div className="flex items-center gap-1 bg-secondary/50 p-0.5 rounded-lg border border-border/60">
                    <button
                      type="button"
                      onClick={() => setPeriodFilter("all")}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all ${
                        periodFilter === "all" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodFilter("morning")}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${
                        periodFilter === "morning" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                      }`}
                    >
                      <Sun className="w-3 h-3" /> Mañana
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodFilter("afternoon")}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 ${
                        periodFilter === "afternoon" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                      }`}
                    >
                      <Moon className="w-3 h-3" /> Tarde
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {filteredSlots.map((slot) => {
                    const isSelected = nuevaHora === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setNuevaHora(slot)}
                        className={`py-2.5 px-1.5 rounded-xl text-xs font-bold font-mono transition-all border cursor-pointer ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                            : "bg-card border-border hover:border-primary/50 text-foreground hover:bg-accent/40"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Botón de Confirmación */}
              <div className="pt-4 border-t border-border">
                <button
                  type="submit"
                  disabled={submitting || !nuevaFecha || !nuevaHora}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#E8C466] to-[#DDAE41] hover:from-[#F0CF78] hover:to-[#E8C466] text-black font-extrabold text-sm shadow-lg shadow-[#DDAE41]/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submitting ? "Actualizando cita..." : "Confirmar Nueva Fecha y Hora"}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Pie de página */}
      <div className="max-w-2xl mx-auto w-full text-center text-xs text-muted-foreground pt-6 border-t border-border">
        <span>© {new Date().getFullYear()} Tu Turno Barber Shop — Sistema Autónomo de Gestión de Citas</span>
      </div>
    </div>
  );
}
