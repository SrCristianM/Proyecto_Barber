import { AppointmentsService } from "../services/appointments.service.js";
import { WhatsAppRemindersService } from "../services/whatsappReminders.service.js";
import { AppointmentsRepository } from "../models/appointments.model.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { ROLES } from "../config/constants.js";
import { logger } from "../utils/logger.js";

export class AppointmentsController {
  static async getAll(req, res, next) {
    try {
      const filters = {
        barber: req.query.barber || "all",
        client: req.query.client || "all",
        date: req.query.date || "",
        startDate: req.query.startDate || "",
        endDate: req.query.endDate || "",
        status: req.query.status || "all"
      };

      // Si es un barbero autenticado, restringir a sus propias citas
      if (req.user && Number(req.user.id_rol) === ROLES.BARBERO && !req.query.override) {
        // Encontrar barbero por id_usuario
        const barbers = await (await import("../models/barbers.model.js")).BarbersRepository.findAll();
        const b = barbers.find((barb) => barb.id_usuario === req.user.id_usuario);
        if (b) filters.barber = b.id_barbero;
      }

      // Si es un cliente autenticado en portal cliente
      if (req.user && Number(req.user.id_rol) === ROLES.CLIENTE) {
        const clients = await (await import("../models/clients.model.js")).ClientsRepository.findAll();
        const cl = clients.find((c) => c.id_usuario === req.user.id_usuario);
        if (cl) filters.client = cl.id_cliente;
      }

      const appointments = await AppointmentsService.getAllAppointments(filters);
      return ApiResponse.success(res, appointments, "Citas obtenidas exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const appointment = await AppointmentsService.getAppointmentById(req.params.id);
      return ApiResponse.success(res, appointment, "Cita obtenida exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async create(req, res, next) {
    try {
      const appointmentData = { ...req.body };

      // Si es un cliente autenticado agendando su propia cita
      if (req.user && Number(req.user.id_rol) === ROLES.CLIENTE && !appointmentData.id_cliente) {
        const client = await (await import("../models/clients.model.js")).ClientsRepository.findByUserId(req.user.id_usuario);
        if (client) appointmentData.id_cliente = client.id_cliente;
      }

      const newAppointment = await AppointmentsService.createAppointment(appointmentData);
      return ApiResponse.created(res, newAppointment, "Cita agendada exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updated = await AppointmentsService.updateAppointment(req.params.id, req.body);
      return ApiResponse.success(res, updated, "Cita actualizada exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(req, res, next) {
    try {
      const result = await AppointmentsService.updateAppointmentStatus(req.params.id, req.body.estado);
      return ApiResponse.success(res, result, "Estado de la cita modificado");
    } catch (error) {
      next(error);
    }
  }

  static async cancel(req, res, next) {
    try {
      const isClient = req.user?.id_rol === 4;
      const canceladoPor = isClient ? "cliente" : (req.body?.cancelado_por || null);
      const result = await AppointmentsService.cancelAppointment(req.params.id, canceladoPor);
      return ApiResponse.success(res, result, "Cita cancelada exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const result = await AppointmentsService.deleteAppointment(req.params.id);
      return ApiResponse.success(res, result, "Cita eliminada exitosamente");
    } catch (error) {
      next(error);
    }
  }

  // ==========================================
  // ENDPOINTS DE RECORDATORIOS AUTÓNOMOS WHATSAPP
  // ==========================================

  /**
   * Dispara el envío de recordatorio por WhatsApp para una cita específica.
   */
  static async sendWhatsAppReminder(req, res, next) {
    try {
      const result = await WhatsAppRemindersService.sendReminderForAppointment(req.params.id);
      return ApiResponse.success(res, result, "Recordatorio de WhatsApp emitido exitosamente");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Ejecuta manualmente el escaneo autónomo de citas próximas.
   */
  static async triggerAutonomousReminders(req, res, next) {
    try {
      const hoursWindow = Number(req.body?.hoursWindow || 24);
      const result = await WhatsAppRemindersService.checkAndSendAutomatedReminders(hoursWindow);
      if (result.lastError && result.dispatched === 0) {
        return res.status(400).json({
          status: "fail",
          success: false,
          message: result.lastError,
          data: result
        });
      }
      return ApiResponse.success(res, result, "Escaneo autónomo de recordatorios ejecutado");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Verificación del webhook de Meta WhatsApp Cloud API (GET).
   */
  static verifyWhatsAppWebhook(req, res) {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || "tuturnobarber_meta_webhook_secret_2026";

    if (mode === "subscribe" && token === verifyToken) {
      return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
  }

  /**
   * Webhook público para recibir respuestas de los 3 botones interactivos de WhatsApp
   * (CONFIRMAR, CANCELAR, REAGENDAR).
   */
  static async handleWhatsAppWebhook(req, res, next) {
    try {
      const payload = req.body || {};
      
      // Soporte tanto para payload normal { action, id_cita, token, nueva_fecha, nueva_hora }
      // como para el formato nativo de WhatsApp Cloud API (interactive reply / text)
      let action = payload.action;
      let token = payload.token;
      let id_cita = payload.id_cita;
      let senderPhone = payload.senderPhone || payload.phone;

      if (!action && payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0]) {
        const msg = payload.entry[0].changes[0].value.messages[0];
        senderPhone = msg.from;
        if (msg.interactive?.button_reply?.id) {
          const rawId = String(msg.interactive.button_reply.id).trim();
          const parts = rawId.split("_");
          action = parts[0];
          if (parts[1] && !isNaN(Number(parts[1]))) {
            id_cita = Number(parts[1]);
          }
          if (parts[2]) {
            token = parts[2];
          }
        } else if (msg.interactive?.button_reply?.title) {
          const t = msg.interactive.button_reply.title.toUpperCase();
          if (t.includes("CONFIRM")) action = "CONFIRMAR";
          else if (t.includes("CANCEL")) action = "CANCELAR";
          else if (t.includes("REAGEND") || t.includes("REPROG")) action = "REAGENDAR";
        } else if (msg.text?.body) {
          const body = msg.text.body.trim().toUpperCase();
          if (body.includes("CONFIRM") || body === "1" || body === "SI" || body === "SÍ") action = "CONFIRMAR";
          else if (body.includes("CANCEL") || body === "2" || body === "NO") action = "CANCELAR";
          else if (body.includes("REAGEND") || body.includes("REPROG") || body === "3") action = "REAGENDAR";
        }
      }

      // Si no es un mensaje con acción identificable (ej. notificación de entrega o lectura de Meta)
      if (!action && !id_cita && !token && !senderPhone) {
        return res.status(200).send("EVENT_RECEIVED");
      }

      // Si no se identificó una acción concreta pero vino un mensaje de texto de saludo o desconocido
      if (!action && senderPhone) {
        return res.status(200).send("EVENT_RECEIVED");
      }

      const result = await WhatsAppRemindersService.processIncomingAction({
        action,
        id_cita,
        token,
        senderPhone,
        nueva_fecha: payload.nueva_fecha,
        nueva_hora: payload.nueva_hora
      });

      return ApiResponse.success(res, result, "Acción procesada autónomamente por el sistema");
    } catch (error) {
      logger.error(`[Webhook Process Error]: ${error.message}`);
      // Siempre responder 200 a Meta para evitar reintentos continuos si el error fue por cita no encontrada
      return res.status(200).json({ status: "fail", message: error.message });
    }
  }

  /**
   * Resuelve los datos de una cita usando su token de reagendamiento seguro.
   */
  static async getRescheduleInfo(req, res, next) {
    try {
      const appointment = await AppointmentsRepository.findByToken(req.params.token);
      if (!appointment) {
        return res.status(404).json({
          status: "fail",
          message: "Enlace de reagendamiento inválido o expirado."
        });
      }
      return ApiResponse.success(res, appointment, "Datos de cita para reagendar obtenidos");
    } catch (error) {
      next(error);
    }
  }

  /**
   * Aplica la nueva fecha y hora seleccionada por el cliente desde el enlace de reagendar.
   */
  static async applyReschedule(req, res, next) {
    try {
      const { fecha, hora, nueva_fecha, nueva_hora } = req.body;
      const targetFecha = nueva_fecha || fecha;
      const targetHora = nueva_hora || hora;
      if (!targetFecha || !targetHora) {
        return res.status(400).json({
          status: "fail",
          message: "Se requiere la nueva fecha y hora para reagendar."
        });
      }

      const result = await WhatsAppRemindersService.processIncomingAction({
        token: req.params.token,
        action: "REAGENDAR",
        nueva_fecha: targetFecha,
        nueva_hora: targetHora
      });

      return ApiResponse.success(res, result, "Cita reprogramada exitosamente por el cliente");
    } catch (error) {
      next(error);
    }
  }
}
