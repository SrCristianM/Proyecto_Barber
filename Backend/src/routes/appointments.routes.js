import { Router } from "express";
import { AppointmentsController } from "../controllers/appointments.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorizePermission } from "../middlewares/rbac.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createAppointmentValidation,
  updateAppointmentValidation,
  updateStatusValidation
} from "../validators/appointments.validator.js";

const router = Router();

// ==========================================
// RUTAS PÚBLICAS DE RECORDATORIO Y REAGENDAMIENTO AUTÓNOMO
// ==========================================
// Webhook para recibir acciones autónomas desde WhatsApp (Confirmar, Cancelar, Reagendar)
router.get("/whatsapp/webhook", AppointmentsController.verifyWhatsAppWebhook);
router.post("/whatsapp/webhook", AppointmentsController.handleWhatsAppWebhook);

// Consulta y aplicación de reagendamiento mediante token seguro para el cliente
router.get("/reagendar/:token", AppointmentsController.getRescheduleInfo);
router.post("/reagendar/:token", AppointmentsController.applyReschedule);

// ==========================================
// RUTAS ADMINISTRATIVAS Y DE ATENCIÓN (REQUIEREN AUTH)
// ==========================================
router.get("/", authenticate, authorizePermission("citas", "ver"), AppointmentsController.getAll);
router.get("/:id", authenticate, authorizePermission("citas", "ver"), AppointmentsController.getById);

// Creación de citas
router.post(
  "/",
  authenticate,
  authorizePermission("citas", "crear"),
  validate(createAppointmentValidation),
  AppointmentsController.create
);

// Modificación y cambio de estado
router.put(
  "/:id",
  authenticate,
  authorizePermission("citas", "editar"),
  validate(updateAppointmentValidation),
  AppointmentsController.update
);

router.patch(
  "/:id/status",
  authenticate,
  authorizePermission("citas", "editar"),
  validate(updateStatusValidation),
  AppointmentsController.updateStatus
);

router.patch(
  "/:id/cancel",
  authenticate,
  authorizePermission("citas", "cancelar"),
  AppointmentsController.cancel
);

router.delete(
  "/:id",
  authenticate,
  authorizePermission("citas", "cancelar"),
  AppointmentsController.delete
);

// Disparador manual y escaneo de recordatorios WhatsApp
router.post(
  "/:id/whatsapp-reminder",
  authenticate,
  authorizePermission("citas", "editar"),
  AppointmentsController.sendWhatsAppReminder
);

router.post(
  "/whatsapp/autonomous-scan",
  authenticate,
  authorizePermission("citas", "ver"),
  AppointmentsController.triggerAutonomousReminders
);

export default router;
