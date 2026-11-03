import crypto from "crypto";
import fs from "fs";
import path from "path";
import { AppointmentsRepository } from "../models/appointments.model.js";
import { NotificationsService } from "./notifications.service.js";
import { ROLES } from "../config/constants.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.js";

export function getWhatsAppConfig() {
  let token = process.env.WHATSAPP_ACCESS_TOKEN;
  let phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  // Recarga dinámica desde el archivo .env en caliente si se modifica sin reiniciar
  try {
    const candidates = [
      path.resolve(process.cwd(), ".env"),
      path.resolve(process.cwd(), "Backend", ".env")
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, "utf-8");
        const tokenMatch = raw.match(/^\s*WHATSAPP_ACCESS_TOKEN\s*=\s*(.+)$/m);
        const phoneMatch = raw.match(/^\s*WHATSAPP_PHONE_NUMBER_ID\s*=\s*(.+)$/m);
        if (tokenMatch && tokenMatch[1].trim()) {
          token = tokenMatch[1].trim();
          process.env.WHATSAPP_ACCESS_TOKEN = token;
        }
        if (phoneMatch && phoneMatch[1].trim()) {
          phoneId = phoneMatch[1].trim();
          process.env.WHATSAPP_PHONE_NUMBER_ID = phoneId;
        }
        break;
      }
    }
  } catch (_) {}

  return { token, phoneId };
}

function formatTime(timeStr) {
  if (!timeStr) return "";
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return timeStr;
  let h = parseInt(match[1], 10);
  const m = match[2];
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12.toString().padStart(2, "0")}:${m} ${period}`;
}

export function formatRecipientPhone(rawPhone) {
  if (!rawPhone) return "";
  let digits = String(rawPhone).replace(/[^0-9]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  const defaultCountryCode = process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || "57";
  // Si tiene 10 dígitos y empieza por 3 (móvil colombiano estándar), anteponer el código de país
  if (digits.length === 10 && digits.startsWith("3")) {
    digits = `${defaultCountryCode}${digits}`;
  }
  return digits;
}

export class WhatsAppRemindersService {
  /**
   * Genera el payload de mensaje interactivo de WhatsApp con 3 opciones.
   */
  static buildReminderContent(apt, token) {
    const horaFmt = formatTime(apt.hora);
    const fechaFmt = String(apt.fecha || "").substring(0, 10);
    const clientName = apt.cliente_nombre || "Cliente";
    const barberName = apt.barbero_nombre || "Barbero Profesional";
    const servicios = (apt.detalles || apt.servicios || []).map((d) => d.servicio_nombre).join(", ") || "Servicio de Barbería";

    const text = `💈 *TU TURNO BARBER SHOP* 💈\n\nHola *${clientName}*, te recordamos tu cita programada:\n\n📅 *Fecha:* ${fechaFmt}\n⏰ *Hora:* ${horaFmt}\n✂️ *Barbero:* ${barberName}\n💼 *Servicios:* ${servicios}\n\nPor favor selecciona una de las siguientes opciones para gestionar tu turno:`;

    const options = [
      { id: `CONFIRMAR_${apt.id_cita}_${token}`, title: "✅ Confirmar", action: "confirm" },
      { id: `CANCELAR_${apt.id_cita}_${token}`, title: "❌ Cancelar", action: "cancel" },
      { id: `REAGENDAR_${apt.id_cita}_${token}`, title: "📅 Reagendar", action: "reschedule" }
    ];

    const rescheduleUrl = `${env.CLIENT_URL || "http://localhost:5173"}/citas/reagendar?token=${token}`;

    return {
      text,
      options,
      token,
      rescheduleUrl,
      recipient: apt.cliente_telefono
    };
  }

  /**
   * Envía un recordatorio interactivo por WhatsApp a una cita puntual.
   */
  static async sendReminderForAppointment(appointmentId) {
    const apt = await AppointmentsRepository.findById(appointmentId);
    if (!apt) {
      throw new Error(`Cita con ID ${appointmentId} no encontrada.`);
    }

    if (!apt.cliente_telefono) {
      throw new Error(`El cliente ${apt.cliente_nombre || ""} no tiene un número telefónico registrado.`);
    }

    // Verificar autorización previa del cliente
    if (!apt.autoriza_whatsapp || Number(apt.autoriza_whatsapp) !== 1) {
      logger.warn(`[WhatsApp] Cliente ID ${apt.id_cliente} no autorizó envíos por WhatsApp (estado: ${apt.autoriza_whatsapp}).`);
      throw new Error("El cliente no ha autorizado recibir notificaciones por WhatsApp.");
    }

    const token = apt.token_reagendar || crypto.randomBytes(16).toString("hex");
    const payload = this.buildReminderContent(apt, token);

    // Si existen credenciales reales de WhatsApp Meta Cloud API configuradas, despachar por HTTP
    const { token: metaToken, phoneId } = getWhatsAppConfig();
    if (metaToken && phoneId) {
      const recipientPhone = formatRecipientPhone(apt.cliente_telefono);
      try {
        const metaRes = await fetch(`https://graph.facebook.com/v19.0/${phoneId}/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${metaToken}`
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipientPhone,
            type: "interactive",
            interactive: {
              type: "button",
              body: { text: payload.text },
              action: {
                buttons: payload.options.map((opt) => ({
                  type: "reply",
                  reply: { id: opt.id, title: String(opt.title || "").slice(0, 20) }
                }))
              }
            }
          })
        });

        const metaData = await metaRes.json().catch(() => ({}));
        if (!metaRes.ok) {
          const errMsg = metaData?.error?.message || `HTTP ${metaRes.status}`;
          logger.error(`[WhatsApp Cloud API Error] Status ${metaRes.status} al enviar a ${recipientPhone}: ${JSON.stringify(metaData)}`);
          if (metaRes.status === 401 || metaData?.error?.code === 190) {
            throw new Error("El token de WhatsApp de Meta Developers ha expirado. Por favor genera un nuevo token en Meta for Developers.");
          }
          throw new Error(`Meta Cloud API rechazó el envío: ${errMsg}`);
        }

        logger.info(`[WhatsApp] Mensaje emitido vía Cloud API a ${recipientPhone} (ID: ${metaData?.messages?.[0]?.id || "OK"})`);
      } catch (apiErr) {
        logger.error(`[WhatsApp Dispatch Failed] ${apiErr.message}`);
        throw apiErr;
      }
    } else {
      // Simulación de canal local / desarrollo
      logger.info(`[WhatsApp Auto-Dispatch] Recordatorio simulado para cita #${apt.id_cita} (${apt.cliente_nombre}) -> Tel: ${apt.cliente_telefono}`);
    }

    // Registrar en BD que el recordatorio fue emitido (solo tras confirmación)
    await AppointmentsRepository.markReminderSent(apt.id_cita, token);

    // Notificación en el sistema para recepción y administrador
    try {
      NotificationsService.createCustomNotification({
        type: "appointment",
        title: "Recordatorio WhatsApp emitido",
        description: `Se envió recordatorio con 3 botones interactivos a ${apt.cliente_nombre} (${formatTime(apt.hora)})`,
        id_rol: ROLES.ADMIN,
        route: "/admin/citas"
      });
      NotificationsService.createCustomNotification({
        type: "appointment",
        title: "Recordatorio WhatsApp emitido",
        description: `Se envió recordatorio con 3 botones interactivos a ${apt.cliente_nombre} (${formatTime(apt.hora)})`,
        id_rol: ROLES.RECEPCIONISTA,
        route: "/admin/citas"
      });
    } catch (_) {}

    return {
      success: true,
      id_cita: apt.id_cita,
      token,
      payload
    };
  }

  /**
   * Tarea programada autónoma: escanea citas próximas (próximas 24 horas)
   * que no hayan recibido recordatorio y cuyos clientes hayan dado autorización.
   */
  static async checkAndSendAutomatedReminders(hoursWindow = 24) {
    try {
      const upcoming = await AppointmentsRepository.findUpcomingForReminder(hoursWindow);
      if (!upcoming || upcoming.length === 0) return { dispatched: 0 };

      logger.info(`[WhatsApp Autonomous] Se encontraron ${upcoming.length} citas pendientes de recordatorio.`);
      let dispatched = 0;
      let lastError = null;

      for (const apt of upcoming) {
        try {
          await this.sendReminderForAppointment(apt.id_cita);
          dispatched++;
        } catch (itemErr) {
          lastError = itemErr.message;
          logger.warn(`[WhatsApp Autonomous] No se pudo enviar recordatorio para cita #${apt.id_cita}: ${itemErr.message}`);
        }
      }

      return { dispatched, total: upcoming.length, lastError };
    } catch (err) {
      logger.error(`[WhatsApp Autonomous Scheduler Error]: ${err.message}`);
      return { error: err.message };
    }
  }

  /**
   * Procesamiento autónomo de Webhook (o simulador interactivo).
   * Maneja las 3 opciones recibidas desde WhatsApp:
   * 1. CONFIRMAR: Cambia estado a 'Confirmada'
   * 2. CANCELAR: Cambia estado a 'Cancelada por Cliente' y libera el horario inmediatamente
   * 3. REAGENDAR: Cambia estado a 'Reprogramada' (o asigna nueva fecha/hora)
   */
  static async processIncomingAction({ id_cita, token, senderPhone, action, nueva_fecha, nueva_hora }) {
    let appointment = null;
    if (id_cita) {
      appointment = await AppointmentsRepository.findById(id_cita);
    } else if (token) {
      appointment = await AppointmentsRepository.findByToken(token);
    } else if (senderPhone) {
      appointment = await AppointmentsRepository.findLatestActiveByPhone(senderPhone);
    }

    if (!appointment) {
      throw new Error("Cita no encontrada o token inválido.");
    }

    const normalizedAction = (action || "").toUpperCase().trim();
    const aptId = appointment.id_cita;
    const clientName = appointment.cliente_nombre || "Cliente";
    const barberName = appointment.barbero_nombre || "Barbero";
    const horaFmt = formatTime(appointment.hora);
    const fechaFmt = String(appointment.fecha || "").substring(0, 10);
    const servicios = (appointment.detalles || appointment.servicios || []).map((d) => d.servicio_nombre).join(", ") || "Servicio de Barbería";

    let result = {
      id_cita: aptId,
      action: normalizedAction,
      estadoAnterior: appointment.estado,
      nuevoEstado: appointment.estado,
      mensajeRespuesta: ""
    };

    switch (normalizedAction) {
      case "CONFIRMAR": {
        await AppointmentsRepository.updateStatus(aptId, "Confirmada");
        result.nuevoEstado = "Confirmada";
        result.mensajeRespuesta = `💈 *TU TURNO BARBER SHOP* 💈\n\n✅ *¡Cita Confirmada con Éxito!*\n\nHola *${clientName}*, hemos registrado tu confirmación para el día *${fechaFmt}* a las *${horaFmt}* con tu barbero *${barberName}*.\n\n💼 *Servicios:* ${servicios}\n\n¡Te esperamos con la mejor atención! 💈✂️`;

        // 1. Notificación Administrador
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Cita confirmada por WhatsApp",
          description: `El cliente ${clientName} confirmó su asistencia para el ${fechaFmt} a las ${horaFmt} con ${barberName}.`,
          id_rol: ROLES.ADMIN,
          route: `/dashboard/appointments?highlightId=${aptId}`
        });

        // 2. Notificación Recepcionista
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Cita confirmada por WhatsApp",
          description: `El cliente ${clientName} confirmó su asistencia para el ${fechaFmt} a las ${horaFmt} con ${barberName}.`,
          id_rol: ROLES.RECEPCIONISTA,
          route: `/dashboard/appointments?highlightId=${aptId}`
        });

        // 3. Notificación Barbero
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "¡Turno confirmado por cliente!",
          description: `${clientName} ha confirmado su cita para el ${fechaFmt} a las ${horaFmt} (${servicios}).`,
          id_rol: ROLES.BARBERO,
          id_usuario: appointment.barbero_id_usuario || null,
          route: "/barbero/agenda"
        });

        // 4. Notificación Cliente
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Has confirmado tu cita",
          description: `Tu turno para el ${fechaFmt} a las ${horaFmt} con ${barberName} quedó confirmado.`,
          id_rol: ROLES.CLIENTE,
          id_usuario: appointment.cliente_id_usuario || null,
          route: "/portal/mis-citas"
        });
        break;
      }

      case "CANCELAR": {
        await AppointmentsRepository.updateStatus(aptId, "Cancelada por Cliente");
        result.nuevoEstado = "Cancelada por Cliente";
        result.mensajeRespuesta = `💈 *TU TURNO BARBER SHOP* 💈\n\n❌ *Cita Cancelada*\n\nHola *${clientName}*, tu cita del día *${fechaFmt}* a las *${horaFmt}* con *${barberName}* ha sido cancelada correctamente.\n\nEl horario ha sido liberado en la agenda. Cuando desees agendar un nuevo turno, estamos a tu disposición. ¡Hasta pronto! 👋`;

        // 1. Notificación Administrador
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Cita cancelada por el cliente",
          description: `El cliente ${clientName} canceló su cita del ${fechaFmt} a las ${horaFmt} vía WhatsApp. El horario fue liberado automáticamente en la agenda.`,
          id_rol: ROLES.ADMIN,
          route: `/dashboard/appointments?highlightId=${aptId}`
        });

        // 2. Notificación Recepcionista
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Cita cancelada por el cliente",
          description: `El cliente ${clientName} canceló su cita del ${fechaFmt} a las ${horaFmt} vía WhatsApp. El horario fue liberado automáticamente en la agenda.`,
          id_rol: ROLES.RECEPCIONISTA,
          route: `/dashboard/appointments?highlightId=${aptId}`
        });

        // 3. Notificación Barbero
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Cita cancelada por el cliente",
          description: `El cliente ${clientName} canceló su cita del ${fechaFmt} a las ${horaFmt} vía WhatsApp. Horario liberado en tu agenda.`,
          id_rol: ROLES.BARBERO,
          id_usuario: appointment.barbero_id_usuario || null,
          route: "/barbero/agenda"
        });

        // 4. Notificación Cliente
        NotificationsService.createCustomNotification({
          type: "appointment",
          title: "Cita cancelada por ti",
          description: `Tu turno del ${fechaFmt} a las ${horaFmt} con ${barberName} fue cancelado exitosamente vía WhatsApp.`,
          id_rol: ROLES.CLIENTE,
          id_usuario: appointment.cliente_id_usuario || null,
          route: "/portal/mis-citas"
        });
        break;
      }

      case "REAGENDAR": {
        if (nueva_fecha && nueva_hora) {
          // Verificar si el barbero tiene conflicto en la nueva hora
          const conflict = await AppointmentsRepository.findConflict(
            appointment.id_barbero,
            nueva_fecha,
            nueva_hora,
            aptId
          );
          if (conflict) {
            throw new Error(`El horario ${nueva_fecha} a las ${formatTime(nueva_hora)} ya se encuentra ocupado por otro turno.`);
          }

          await AppointmentsRepository.update(aptId, {
            fecha: nueva_fecha,
            hora: nueva_hora,
            estado: "Reprogramada"
          });
          result.nuevoEstado = "Reprogramada";
          result.nuevaFecha = nueva_fecha;
          result.nuevaHora = nueva_hora;
          result.mensajeRespuesta = `💈 *TU TURNO BARBER SHOP* 💈\n\n✅ *¡Cita Reprogramada con Éxito!*\n\nHola *${clientName}*, tu nueva fecha confirmada es el *${nueva_fecha}* a las *${formatTime(nueva_hora)}* con tu barbero *${barberName}*.\n\n¡Te esperamos puntualmente! 💈`;

          // Notificaciones para todas las vistas
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Cita reprogramada (WhatsApp)",
            description: `${clientName} reagendó su cita para el ${nueva_fecha} a las ${formatTime(nueva_hora)} con ${barberName}.`,
            id_rol: ROLES.ADMIN,
            route: `/dashboard/appointments?highlightId=${aptId}`
          });
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Cita reprogramada (WhatsApp)",
            description: `${clientName} reagendó su cita para el ${nueva_fecha} a las ${formatTime(nueva_hora)} con ${barberName}.`,
            id_rol: ROLES.RECEPCIONISTA,
            route: `/dashboard/appointments?highlightId=${aptId}`
          });
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Cita reprogramada en tu agenda",
            description: `${clientName} reprogramó su cita para el ${nueva_fecha} a las ${formatTime(nueva_hora)}.`,
            id_rol: ROLES.BARBERO,
            id_usuario: appointment.barbero_id_usuario || null,
            route: "/barbero/agenda"
          });
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Cita reprogramada con éxito",
            description: `Tu nueva cita es el ${nueva_fecha} a las ${formatTime(nueva_hora)} con ${barberName}.`,
            id_rol: ROLES.CLIENTE,
            id_usuario: appointment.cliente_id_usuario || null,
            route: "/portal/mis-citas"
          });
        } else {
          // Enlace directo de autogestión
          const reschToken = appointment.token_reagendar || crypto.randomBytes(16).toString("hex");
          await AppointmentsRepository.markReminderSent(aptId, reschToken);
          const rescheduleUrl = `${env.CLIENT_URL || "http://localhost:5173"}/citas/reagendar?token=${reschToken}`;
          result.rescheduleUrl = rescheduleUrl;
          result.mensajeRespuesta = `💈 *TU TURNO BARBER SHOP* 💈\n\n📅 *Reagendar Cita*\n\nHola *${clientName}*, para elegir tu nueva fecha y hora disponible con ${barberName}, ingresa a este enlace seguro:\n\n👉 ${rescheduleUrl}\n\n¡Tus datos y servicios ya están cargados para que elijas tu nuevo turno con un solo toque!`;

          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Solicitud de reagendamiento (WhatsApp)",
            description: `${clientName} solicitó reagendar su turno del ${fechaFmt} a las ${horaFmt}.`,
            id_rol: ROLES.ADMIN,
            route: `/dashboard/appointments?highlightId=${aptId}`
          });
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Solicitud de reagendamiento (WhatsApp)",
            description: `${clientName} solicitó reagendar su turno del ${fechaFmt} a las ${horaFmt}.`,
            id_rol: ROLES.RECEPCIONISTA,
            route: `/dashboard/appointments?highlightId=${aptId}`
          });
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Cliente solicitó reagendar",
            description: `${clientName} abrió la solicitud para reagendar su cita del ${fechaFmt} a las ${horaFmt}.`,
            id_rol: ROLES.BARBERO,
            id_usuario: appointment.barbero_id_usuario || null,
            route: "/barbero/agenda"
          });
          NotificationsService.createCustomNotification({
            type: "appointment",
            title: "Enlace de reagendamiento enviado",
            description: "Revisa tu WhatsApp para seleccionar tu nueva fecha y hora disponible.",
            id_rol: ROLES.CLIENTE,
            id_usuario: appointment.cliente_id_usuario || null,
            route: "/portal/mis-citas"
          });
        }
        break;
      }

      default:
        throw new Error(`Acción desconocida '${action}'. Opciones válidas: CONFIRMAR, CANCELAR, REAGENDAR.`);
    }

    // Notificar al cliente vía WhatsApp con la confirmación de la acción ejecutada
    const { token: metaToken, phoneId } = getWhatsAppConfig();
    if (metaToken && phoneId && appointment.cliente_telefono && result.mensajeRespuesta) {
      const recipientPhone = formatRecipientPhone(appointment.cliente_telefono);
      try {
        const replyRes = await fetch(`https://graph.facebook.com/v19.0/${phoneId}/messages`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${metaToken}`
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipientPhone,
            type: "text",
            text: { body: result.mensajeRespuesta }
          })
        });
        const replyData = await replyRes.json().catch(() => ({}));
        if (!replyRes.ok) {
          logger.warn(`[WhatsApp Reply Failed] Error status ${replyRes.status}: ${JSON.stringify(replyData)}`);
        } else {
          logger.info(`[WhatsApp Reply Sent] Confirmación enviada a ${recipientPhone} (ID: ${replyData?.messages?.[0]?.id || "OK"})`);
        }
      } catch (replyErr) {
        logger.warn(`[WhatsApp] No se pudo enviar confirmación de vuelta al cliente: ${replyErr.message}`);
      }
    }

    return result;
  }

  /**
   * Inicia el proceso en segundo plano (demonio) para verificación periódica.
   */
  static startAutonomousDaemon(intervalMinutes = 15) {
    logger.info(`🤖 [WhatsApp Autonomous Agent] Iniciando servicio autónomo de recordatorios cada ${intervalMinutes} min.`);
    // Ejecutar verificación inicial después de 10 segundos del arranque
    setTimeout(() => {
      this.checkAndSendAutomatedReminders(24).catch((e) => logger.warn(`Error inicial daemon: ${e.message}`));
    }, 10000);

    // Cron recurrente
    setInterval(() => {
      this.checkAndSendAutomatedReminders(24).catch((e) => logger.warn(`Error ciclo daemon: ${e.message}`));
    }, intervalMinutes * 60 * 1000);
  }
}
