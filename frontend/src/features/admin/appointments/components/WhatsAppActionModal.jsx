import { useState } from "react";
import { toast } from "sonner";
import {
  MessageSquare,
  Send,
  CheckCircle2,
  XCircle,
  CalendarClock,
  Phone,
  ShieldCheck,
  ShieldAlert,
  Clock,
  User,
  Scissors,
  Check,
  ExternalLink,
  Bot
} from "lucide-react";
import Modal from "../../shared/components/Modal";
import { sendWhatsAppReminder, simulateWhatsAppAction } from "../services/appointmentsService";
import { notifyDataChange, SYNC_ENTITIES } from "../../../../shared/services/dataSyncService";

export default function WhatsAppActionModal({
  isOpen,
  onClose,
  appointment,
  clientName,
  barberName,
  serviceInfo,
  onStatusUpdated
}) {
  if (!isOpen || !appointment) return null;

  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [simulatedResponse, setSimulatedResponse] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(appointment.fecha || "");
  const [rescheduleHour, setRescheduleHour] = useState(appointment.hora ? appointment.hora.substring(0, 5) : "14:00");
  const [showRescheduleInputs, setShowRescheduleInputs] = useState(false);

  const phone = appointment.cliente_telefono || "Sin registrar";
  const isAuthorized = appointment.autoriza_whatsapp !== 0 && appointment.autoriza_whatsapp !== false;
  const isSent = Boolean(appointment.recordatorio_whatsapp_enviado);

  const handleSendReminder = async () => {
    if (!isAuthorized) {
      toast.error("El cliente no ha autorizado recibir recordatorios por WhatsApp.");
      return;
    }
    setLoadingSend(true);
    try {
      const res = await sendWhatsAppReminder(appointment.id_cita);
      if (res && res.success !== false) {
        toast.success("Recordatorio WhatsApp emitido correctamente", {
          description: `Se envió mensaje interactivo con 3 botones a ${clientName} (${phone})`
        });
        setSimulatedResponse({
          tipo: "ENVIO",
          mensaje: `Recordatorio emitido a ${phone} con opciones [Confirmar], [Cancelar] y [Reagendar].`
        });
        notifyDataChange(SYNC_ENTITIES.APPOINTMENTS);
        if (onStatusUpdated) onStatusUpdated();
      } else {
        toast.error(res?.message || "No se pudo emitir el recordatorio.");
      }
    } catch (err) {
      toast.error(err.message || "Error al enviar recordatorio");
    } finally {
      setLoadingSend(false);
    }
  };

  const handleExecuteSimulation = async (action, extraData = {}) => {
    setLoadingAction(true);
    try {
      const payload = {
        id_cita: appointment.id_cita,
        action,
        ...extraData
      };
      const res = await simulateWhatsAppAction(payload);
      if (res && res.success !== false) {
        const msg = res.data?.mensajeRespuesta || res.mensajeRespuesta || "Acción procesada de forma autónoma.";
        const nuevoEstado = res.data?.nuevoEstado || res.nuevoEstado;
        toast.success(`Acción '${action}' ejecutada con éxito`, {
          description: `Estado actualizado a: ${nuevoEstado}`
        });
        setSimulatedResponse({
          tipo: action,
          estado: nuevoEstado,
          mensaje: msg,
          rescheduleUrl: res.data?.rescheduleUrl || res.rescheduleUrl
        });
        notifyDataChange(SYNC_ENTITIES.APPOINTMENTS);
        if (onStatusUpdated) onStatusUpdated();
      } else {
        toast.error(res?.message || "Error al procesar la respuesta.");
      }
    } catch (err) {
      toast.error(err.message || "Error al simular respuesta del cliente");
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <Modal
      title="Gestión y Recordatorios WhatsApp"
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Encabezado con datos clave de la cita */}
        <div className="p-4 rounded-2xl bg-secondary/30 border border-border/70 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Cita #{appointment.id_cita}
              </span>
              <p className="text-base font-bold text-foreground flex items-center gap-1.5 mt-0.5">
                <User className="w-4 h-4 text-primary" />
                {clientName}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">Estado Actual</span>
              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                {appointment.estado}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border/50 text-xs">
            <div>
              <span className="text-muted-foreground block text-[10px]">Barbero</span>
              <span className="font-semibold text-foreground flex items-center gap-1 truncate">
                <Scissors className="w-3 h-3 text-primary shrink-0" />
                {barberName}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[10px]">Fecha & Hora</span>
              <span className="font-mono font-bold text-foreground flex items-center gap-1 truncate">
                <Clock className="w-3 h-3 text-primary shrink-0" />
                {appointment.fecha} {appointment.hora}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-muted-foreground block text-[10px]">Teléfono WhatsApp</span>
              <span className="font-mono text-foreground flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-500 shrink-0" />
                {phone}
              </span>
            </div>
          </div>

          {/* Badges de consentimiento y recordatorio */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40">
            {isAuthorized ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Autorización WhatsApp Otorgada
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-destructive/10 text-destructive border border-destructive/20">
                <ShieldAlert className="w-3.5 h-3.5" />
                WhatsApp No Autorizado por Cliente
              </span>
            )}

            {isSent ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                <Check className="w-3.5 h-3.5" />
                Recordatorio Enviado ({appointment.fecha_recordatorio_whatsapp || "Listo"})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-muted text-muted-foreground border border-border">
                Recordatorio Aún No Enviado
              </span>
            )}
          </div>
        </div>

        {/* Botón de Envío de Recordatorio Manual / Inmediato */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/25">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              Emitir Recordatorio con Opciones
            </p>
            <p className="text-[11px] text-muted-foreground">
              Envía el mensaje con las 3 opciones interactivas: Confirmar, Cancelar o Reagendar.
            </p>
          </div>
          <button
            onClick={handleSendReminder}
            disabled={loadingSend || !isAuthorized}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loadingSend ? "Enviando..." : isSent ? "Reenviar Mensaje" : "Enviar Recordatorio"}</span>
          </button>
        </div>

        {/* Sección: Simulador Autónomo de Respuestas de Cliente */}
        <div className="p-4 rounded-2xl bg-card border border-border/80 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground">
                  Simulador de Respuestas del Cliente (Pruebas Autónomas)
                </h4>
                <p className="text-[10px] text-muted-foreground">
                  Presiona cualquiera de las 3 opciones para probar la gestión autónoma en tiempo real:
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Opción 1: Confirmar */}
            <button
              onClick={() => handleExecuteSimulation("CONFIRMAR")}
              disabled={loadingAction}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 transition-all text-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span className="text-xs font-bold">1. Confirmar</span>
              <span className="text-[9px] text-muted-foreground leading-tight">Marca 'Confirmada'</span>
            </button>

            {/* Opción 2: Cancelar */}
            <button
              onClick={() => handleExecuteSimulation("CANCELAR")}
              disabled={loadingAction}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 text-destructive transition-all text-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-5 h-5 text-destructive" />
              <span className="text-xs font-bold">2. Cancelar Cita</span>
              <span className="text-[9px] text-muted-foreground leading-tight">Libera el turno de inmediato</span>
            </button>

            {/* Opción 3: Reagendar */}
            <button
              onClick={() => setShowRescheduleInputs(!showRescheduleInputs)}
              disabled={loadingAction}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-400 transition-all text-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <CalendarClock className="w-5 h-5 text-amber-500" />
              <span className="text-xs font-bold">3. Reagendar</span>
              <span className="text-[9px] text-muted-foreground leading-tight">Elegir nuevo turno</span>
            </button>
          </div>

          {/* Formulario desplegable para Reagendar */}
          {showRescheduleInputs && (
            <div className="p-3.5 rounded-xl bg-secondary/40 border border-amber-500/30 space-y-3">
              <span className="text-xs font-bold text-foreground block">
                Selecciona la nueva fecha y hora para reagendar:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">Nueva Fecha</label>
                  <input
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-input-background border border-input text-foreground text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">Nueva Hora</label>
                  <input
                    type="time"
                    value={rescheduleHour}
                    onChange={(e) => setRescheduleHour(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-input-background border border-input text-foreground text-xs font-mono"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleExecuteSimulation("REAGENDAR", {
                      nueva_fecha: rescheduleDate,
                      nueva_hora: rescheduleHour.length === 5 ? `${rescheduleHour}:00` : rescheduleHour
                    })
                  }
                  disabled={loadingAction || !rescheduleDate || !rescheduleHour}
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Confirmar Reprogramación
                </button>
                <button
                  type="button"
                  onClick={() => handleExecuteSimulation("REAGENDAR", {})}
                  disabled={loadingAction}
                  className="px-3 py-2 rounded-xl bg-background border border-border hover:bg-accent text-foreground text-xs font-medium cursor-pointer"
                  title="Genera el enlace de autoservicio para el cliente"
                >
                  Generar Enlace
                </button>
              </div>
            </div>
          )}

          {/* Vista previa de respuesta de simulación (Burbuja WhatsApp) */}
          {simulatedResponse && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5 animate-fadeIn">
              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5" />
                  Respuesta del Asistente Autónomo:
                </span>
                {simulatedResponse.estado && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                    Estado: {simulatedResponse.estado}
                  </span>
                )}
              </div>
              <p className="text-xs text-foreground bg-background/80 p-2.5 rounded-xl border border-border/60">
                {simulatedResponse.mensaje}
              </p>
              {simulatedResponse.rescheduleUrl && (
                <div className="pt-1">
                  <a
                    href={simulatedResponse.rescheduleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
                  >
                    Abrir enlace de reagendamiento <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-background border border-border rounded-xl hover:bg-accent text-foreground text-xs font-medium cursor-pointer transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  );
}
