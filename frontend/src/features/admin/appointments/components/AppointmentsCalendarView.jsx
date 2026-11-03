import { Plus, Clock, User, AlertCircle } from "lucide-react";

export default function AppointmentsCalendarView({
  timeSlots,
  barbers,
  selectedDate,
  getAppointmentForSlot,
  getClientName,
  getServiceInfo,
  onSlotClick,
  onAppointmentClick
}) {
  const getStatusClass = (estado) => {
    switch (estado) {
      case "Programada":
        return "bg-primary/15 border-primary text-primary shadow-xs hover:bg-primary/25";
      case "Confirmada":
        return "bg-emerald-600/20 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-semibold shadow-xs hover:bg-emerald-600/30 ring-1 ring-emerald-500/30";
      case "En Proceso":
        return "bg-blue-500/15 border-blue-500 text-blue-500 shadow-xs hover:bg-blue-500/25";
      case "Completada":
        return "bg-emerald-500/15 border-emerald-500 text-emerald-500 shadow-xs hover:bg-emerald-500/25";
      case "Cancelada":
        return "bg-rose-500/15 border-rose-500 text-rose-500 opacity-75 line-through hover:opacity-100";
      case "Cancelada por Cliente":
        return "bg-orange-500/15 border-orange-500 text-orange-500 opacity-80 line-through hover:opacity-100";
      case "Reprogramada":
        return "bg-amber-500/15 border-amber-500 text-amber-500 shadow-xs hover:bg-amber-500/25";
      default:
        return "bg-muted border-border text-muted-foreground";
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 shadow-xs">
      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          {/* Header de barberos */}
          <div
            className="grid gap-3 mb-4 pb-3 border-b border-border/80"
            style={{ gridTemplateColumns: `85px repeat(${barbers.length}, 1fr)` }}
          >
            <div className="flex items-center text-xs font-bold text-muted-foreground uppercase tracking-wider pl-1">
              Hora
            </div>
            {barbers.map((barber) => (
              <div
                key={barber.id_barbero}
                className="text-center p-2.5 rounded-xl bg-secondary/30 border border-border/50 transition-all"
              >
                <div className="w-9 h-9 bg-primary/10 border border-primary/30 rounded-xl flex items-center justify-center mx-auto mb-1.5 shadow-2xs">
                  <span className="text-xs font-bold text-primary">
                    {barber.nombre.charAt(0)}
                  </span>
                </div>
                <p className="text-xs font-bold text-foreground leading-tight truncate">{barber.nombre}</p>
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-success inline-block"></span>
                  Disponible
                </span>
              </div>
            ))}
          </div>

          {/* Filas de slots */}
          <div className="space-y-2">
            {timeSlots.map((time) => (
              <div
                key={time}
                id={`slot-row-${time.replace(":", "-")}`}
                className="grid gap-3 items-start"
                style={{ gridTemplateColumns: `85px repeat(${barbers.length}, 1fr)` }}
              >
                {/* Hora */}
                <div className="flex items-center h-18 pl-1">
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-secondary/50 border border-border/50 text-xs font-mono font-bold text-foreground">
                    <Clock className="h-3 w-3 text-primary" />
                    <span>{time}</span>
                  </div>
                </div>

                {barbers.map((barber) => {
                  const appointment = getAppointmentForSlot(barber.id_barbero, time);
                  const svcInfo = appointment ? getServiceInfo(appointment.id_servicio) : null;

                  return appointment ? (
                    /* Slot ocupado — clickable para editar si hay permiso */
                    <div
                      key={barber.id_barbero}
                      id={`calendar-app-${appointment.id_cita}`}
                      data-highlight-id={`app-${appointment.id_cita}`}
                      data-appointment-id={appointment.id_cita}
                      onClick={() => onAppointmentClick && onAppointmentClick(appointment)}
                      className={`h-18 rounded-xl border-2 transition-all p-2.5 flex flex-col justify-between ${
                        onAppointmentClick ? "cursor-pointer" : "cursor-default"
                      } ${getStatusClass(appointment.estado)}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold leading-tight truncate">
                          {getClientName ? getClientName(appointment.id_cliente, appointment) : `#${appointment.id_cliente}`}
                        </p>
                        {svcInfo && (
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-background/80 font-bold border border-current shrink-0">
                            ⏱️ {svcInfo.duracion_minutos || 30}m
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[10px] opacity-90 mt-1">
                        <span className="truncate max-w-[105px]">
                          {svcInfo?.nombre || "Servicio"}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {appointment.recordatorio_whatsapp_enviado ? (
                            <span
                              title={`Recordatorio WhatsApp enviado${appointment.fecha_recordatorio_whatsapp ? ` el ${appointment.fecha_recordatorio_whatsapp}` : ""}`}
                              className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-500 text-white text-[8px] font-bold"
                            >
                              ✓
                            </span>
                          ) : null}
                          <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.2 rounded-sm bg-background/60">
                            {appointment.estado}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Slot vacío — clickable para crear si hay permiso */
                    <button
                      key={barber.id_barbero}
                      onClick={() => onSlotClick && onSlotClick(barber, time)}
                      disabled={!onSlotClick}
                      className={`h-18 rounded-xl border-2 border-dashed border-border/80 bg-background transition-all group flex items-center justify-center shadow-2xs ${
                        onSlotClick
                          ? "hover:border-primary hover:bg-primary/5 cursor-pointer"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                      title={onSlotClick ? `Agendar cita a las ${time} con ${barber.nombre}` : "Sin permisos para agendar"}
                    >
                      {onSlotClick && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Plus className="h-3.5 w-3.5 text-primary" />
                          <span className="text-[10px] text-primary font-bold">Libre</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Leyenda */}
      <div className="mt-5 pt-4 border-t border-border flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3.5 flex-wrap">
          {[
            { label: "Programada", cls: "bg-primary/20 border-primary text-primary" },
            { label: "Confirmada (WhatsApp)", cls: "bg-emerald-600/30 border-emerald-500 text-emerald-500" },
            { label: "Reprogramada", cls: "bg-amber-500/20 border-amber-500 text-amber-500" },
            { label: "Completada", cls: "bg-emerald-500/20 border-emerald-500 text-emerald-500" },
            { label: "Cancelada", cls: "bg-rose-500/20 border-rose-500 text-rose-500" },
            { label: "Cancelada por Cliente", cls: "bg-orange-500/20 border-orange-500 text-orange-400" },
            { label: "Disponible", cls: "bg-background border-border border-dashed text-muted-foreground" }
          ].map(({ label, cls }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className={`w-3.5 h-3.5 border-2 rounded-md ${cls}`} />
              <span className="text-xs text-muted-foreground font-medium">{label}</span>
            </div>
          ))}
        </div>

        <div className="text-[11px] text-muted-foreground flex items-center gap-1">
          <span>Haz clic en cualquier celda para agendar o gestionar</span>
        </div>
      </div>
    </div>
  );
}

