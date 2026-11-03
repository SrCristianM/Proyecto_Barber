
function normalizeTimeTo24(timeStr) {
  if (!timeStr) return "09:00:00";
  const raw = String(timeStr).trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/i);
  if (!match) return "09:00:00";
  let h = parseInt(match[1], 10);
  const m = match[2];
  const s = match[3] || "00";
  const modifier = match[4] ? match[4].toLowerCase() : null;

  if (modifier) {
    const isPm = modifier.includes("p");
    if (isPm && h < 12) h += 12;
    if (!isPm && h === 12) h = 0;
  }
  return `${h.toString().padStart(2, "0")}:${m}:${s}`;
}

function formatNotificationTime(timeStr) {
  if (!timeStr) return "";
  const raw = String(timeStr).trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/i);
  if (!match) return raw;
  let h = parseInt(match[1], 10);
  const m = match[2];
  const modifier = match[4] ? match[4].toLowerCase() : null;

  if (modifier) {
    const isPm = modifier.includes("p");
    if (isPm && h < 12) h += 12;
    if (!isPm && h === 12) h = 0;
  }

  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12.toString().padStart(2, "0")}:${m} ${period}`;
}

function formatNotificationDate(dateStr) {
  if (!dateStr) return "";
  const str = String(dateStr).trim().substring(0, 10);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return str;
  const [_, y, m, d] = match;
  const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const monthName = months[parseInt(m, 10) - 1] || m;
  return `${d} ${monthName} ${y}`;
}


/**
 * @file notifications.service.js
 * Servicio centralizado de notificaciones generado puramente mediante lógica de negocio
 * analizando entidades existentes (citas, novedades, inventario) sin alterar ni agregar tablas en MySQL.
 */

import { AppointmentsRepository } from "../models/appointments.model.js";
import { SchedulesRepository } from "../models/schedules.model.js";
import { ProductsRepository } from "../models/products.model.js";
import { BarbersRepository } from "../models/barbers.model.js";
import { ClientsRepository } from "../models/clients.model.js";
import { InventoryStationRepository } from "../models/inventoryStation.model.js";
import { SalesRepository } from "../models/sales.model.js";
import { PurchasesRepository } from "../models/purchases.model.js";
import { ROLES } from "../config/constants.js";
import { parseToIsoWithColombiaTz } from "../utils/dateUtils.js";

// Almacén operativo en memoria para estados de lectura y descarte por usuario
const readNotificationIdsByUser = new Map();
const dismissedNotificationIdsByUser = new Map();
const customNotifications = [];

export class NotificationsService {
  /**
   * Obtiene y genera las notificaciones correspondientes para el usuario autenticado.
   */
  static async getNotificationsForUser(user) {
    if (!user) return [];

    const userId = Number(user.id_usuario);
    const roleId = Number(user.id_rol);

    const userReadSet = readNotificationIdsByUser.get(userId) || new Set();
    const userDismissedSet = dismissedNotificationIdsByUser.get(userId) || new Set();

    const notifications = [];

    try {
      // 1. Administrador (1) y Recepcionista (2)
      if (roleId === ROLES.ADMIN || roleId === ROLES.RECEPCIONISTA) {
        // A. Citas recientes y estados
        const allAppointments = await AppointmentsRepository.findAll();
        const recentAppointments = (allAppointments || []).slice(0, 30);

        for (const apt of recentAppointments) {
          const timeStr = normalizeTimeTo24(apt.hora);
          const aptTimestamp = apt.fecha_registro || (apt.fecha ? `${String(apt.fecha).substring(0, 10)}T${timeStr}` : new Date().toISOString());
          const displayTime = formatNotificationTime(apt.hora);
          const displayDate = formatNotificationDate(apt.fecha);

          const safeFecha = String(apt.fecha || "").substring(0, 10);
          const safeHora = encodeURIComponent(String(apt.hora || "").substring(0, 5));

          if (apt.estado === "Cancelada por Cliente") {
            notifications.push({
              id: `apt-canc-cli-${apt.id_cita}`,
              type: "appointment",
              title: "Cita cancelada por el cliente",
              description: `La cita de ${apt.cliente_nombre || "Cliente"} (${displayDate} a las ${displayTime}) fue cancelada por el cliente.`,
              timestamp: aptTimestamp,
              route: `/dashboard/appointments?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else if (apt.estado === "Cancelada") {
            notifications.push({
              id: `apt-canc-${apt.id_cita}`,
              type: "appointment",
              title: "Cita cancelada",
              description: `La cita de ${apt.cliente_nombre || "Cliente"} (${displayDate} a las ${displayTime}) fue cancelada.`,
              timestamp: aptTimestamp,
              route: `/dashboard/appointments?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else if (apt.estado === "Reprogramada") {
            notifications.push({
              id: `apt-reprog-${apt.id_cita}`,
              type: "appointment",
              title: "Cita reprogramada",
              description: `La cita de ${apt.cliente_nombre || "Cliente"} fue reprogramada para el ${displayDate} a las ${displayTime}.`,
              timestamp: aptTimestamp,
              route: `/dashboard/appointments?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else if (apt.estado === "Completada" || apt.estado === "Finalizada") {
            notifications.push({
              id: `apt-comp-${apt.id_cita}`,
              type: "appointment",
              title: "Cita completada",
              description: `Servicio finalizado con éxito: ${apt.cliente_nombre || "Cliente"} con ${apt.barbero_nombre || "Barbero"} (${displayDate}).`,
              timestamp: aptTimestamp,
              route: `/dashboard/appointments?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else {
            notifications.push({
              id: `apt-new-${apt.id_cita}`,
              type: "appointment",
              title: "Cita en agenda",
              description: `Cita programada con ${apt.barbero_nombre || "Barbero"} para ${apt.cliente_nombre || "Cliente"} el ${displayDate} a las ${displayTime}.`,
              timestamp: aptTimestamp,
              route: `/dashboard/appointments?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          }
        }

        // B. Novedades de horario pendientes
        const allNovelties = await SchedulesRepository.findAllNovelties();
        const pendingNovelties = (allNovelties || []).filter((n) => n.estado === "Pendiente");

        for (const nov of pendingNovelties) {
          const novTimestamp = nov.fecha_registro || (nov.fecha ? `${nov.fecha}T08:00:00` : new Date().toISOString());
          notifications.push({
            id: `nov-pend-${nov.id_novedad}`,
            type: "schedule",
            title: "Nueva novedad de horario solicitada",
            description: `El barbero ${nov.barbero_nombre || "Barbero"} solicitó ${nov.tipo} para el ${formatNotificationDate(nov.fecha)}.`,
            timestamp: novTimestamp,
            route: `/dashboard/schedules?tab=novelties&highlightId=nov-${nov.id_novedad}&novedadId=${nov.id_novedad}`
          });
        }

        // C. Productos con stock crítico (<= 5)
        const lowStockProducts = await ProductsRepository.findAll({ lowStock: true });
        for (const prod of lowStockProducts || []) {
          notifications.push({
            id: `stock-crit-${prod.id_producto}`,
            type: "stock",
            title: "Alerta de Stock Crítico",
            description: `El producto "${prod.nombre}" cuenta con solo ${prod.stock} unidad(es) disponible(s).`,
            timestamp: new Date().toISOString(),
            route: `/dashboard/products?highlightId=prd-${prod.id_producto}`
          });
        }

        // D. Insumos en puestos de barberos con alerta (ROJO o AMARILLO)
        try {
          const stationItems = await InventoryStationRepository.getAllStations();
          for (const item of stationItems || []) {
            const qty = item.cantidad_asignada !== undefined ? item.cantidad_asignada : (item.cantidad_actual !== undefined ? item.cantidad_actual : 0);
            const unit = item.unidad_medida || "uds";
            if (item.estado_semaforo === "ROJO") {
              notifications.push({
                id: `station-rojo-${item.id_estacion_insumo}`,
                type: "supplies",
                title: "⚠️ Insumo Agotado en Estación",
                description: `El barbero ${item.barbero_nombre || "Barbero"} reportó agotado "${item.insumo_nombre}" (Cantidad en puesto: ${qty} ${unit}).`,
                timestamp: item.fecha_cambio_estado ? new Date(item.fecha_cambio_estado).toISOString() : new Date().toISOString(),
                route: `/dashboard/abastecimiento?barberId=${item.id_barbero}&highlightId=station-${item.id_estacion_insumo}`
              });
            } else if (item.estado_semaforo === "AMARILLO") {
              notifications.push({
                id: `station-amarillo-${item.id_estacion_insumo}`,
                type: "supplies",
                title: "⚡ Insumo Por Agotarse en Estación",
                description: `Aviso preventivo: "${item.insumo_nombre}" en puesto de ${item.barbero_nombre || "Barbero"} está por agotarse (${qty} ${unit} en puesto).`,
                timestamp: item.fecha_cambio_estado ? new Date(item.fecha_cambio_estado).toISOString() : new Date().toISOString(),
                route: `/dashboard/abastecimiento?barberId=${item.id_barbero}&highlightId=station-${item.id_estacion_insumo}`
              });
            }
          }
        } catch (stErr) {
          console.warn("[NotificationsService] Error al obtener alertas de insumos en estaciones:", stErr.message);
        }

        // E. Ventas recientes
        try {
          const allSales = await SalesRepository.findAll();
          for (const s of (allSales || []).slice(0, 10)) {
            const saleDate = s.fecha ? (s.fecha.includes("T") ? s.fecha : `${s.fecha}T12:00:00`) : new Date().toISOString();
            notifications.push({
              id: `sale-reg-${s.id_venta}`,
              type: "sale",
              title: "Venta registrada",
              description: `Venta #${s.id_venta} por $${Number(s.total || 0).toLocaleString("es-CO")} para ${s.cliente_nombre || "Cliente"}.`,
              timestamp: saleDate,
              route: `/dashboard/sales?highlightId=sal-${s.id_venta}&ventaId=${s.id_venta}`
            });
          }
        } catch (sErr) {
          console.warn("[NotificationsService] Error al obtener ventas recientes:", sErr.message);
        }

        // F. Compras a proveedores recientes
        try {
          const allPurchases = await PurchasesRepository.findAll();
          for (const p of (allPurchases || []).slice(0, 5)) {
            const purchaseDate = p.fecha ? (p.fecha.includes("T") ? p.fecha : `${p.fecha}T12:00:00`) : new Date().toISOString();
            notifications.push({
              id: `purchase-reg-${p.id_compra}`,
              type: "stock",
              title: "Compra registrada",
              description: `Orden de compra #${p.id_compra} a ${p.proveedor_nombre || "Proveedor"} por $${Number(p.total || 0).toLocaleString("es-CO")}.`,
              timestamp: purchaseDate,
              route: `/dashboard/purchases?highlightId=pur-${p.id_compra}&compraId=${p.id_compra}`
            });
          }
        } catch (pErr) {
          console.warn("[NotificationsService] Error al obtener compras recientes:", pErr.message);
        }
      }

      // 2. Barbero (3)
      if (roleId === ROLES.BARBERO) {
        // Encontrar barbero vinculado al usuario
        const allBarbers = await BarbersRepository.findAll();
        let currentBarber = (allBarbers || []).find((b) => Number(b.id_usuario) === userId);
        if (!currentBarber && user.correo) {
          currentBarber = (allBarbers || []).find((b) => b.correo?.toLowerCase() === user.correo?.toLowerCase());
        }

        if (currentBarber) {
          const barberId = currentBarber.id_barbero;

          // Citas asignadas a este barbero
          const barberAppointments = await AppointmentsRepository.findAll({ barber: barberId });
          for (const apt of barberAppointments || []) {
            const timeStr = normalizeTimeTo24(apt.hora);
            const aptTimestamp = apt.fecha_registro || (apt.fecha ? `${String(apt.fecha).substring(0, 10)}T${timeStr}` : new Date().toISOString());
            const displayTime = formatNotificationTime(apt.hora);
            const displayDate = formatNotificationDate(apt.fecha);

            const safeFecha = String(apt.fecha || "").substring(0, 10);
            const safeHora = encodeURIComponent(String(apt.hora || "").substring(0, 5));

            if (apt.estado === "Cancelada por Cliente") {
              notifications.push({
                id: `barber-apt-canc-cli-${apt.id_cita}`,
                type: "appointment",
                title: "Cita cancelada por el cliente",
                description: `El cliente ${apt.cliente_nombre || "Cliente"} canceló su turno del ${displayDate} a las ${displayTime}. Horario liberado en tu agenda.`,
                timestamp: aptTimestamp,
                route: `/barbero/agenda?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
              });
            } else if (apt.estado === "Cancelada") {
              notifications.push({
                id: `barber-apt-canc-${apt.id_cita}`,
                type: "appointment",
                title: "Cita cancelada",
                description: `Tu cita con ${apt.cliente_nombre || "Cliente"} para el ${displayDate} a las ${displayTime} ha sido cancelada.`,
                timestamp: aptTimestamp,
                route: `/barbero/agenda?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
              });
            } else if (apt.estado === "Reprogramada") {
              notifications.push({
                id: `barber-apt-reprog-${apt.id_cita}`,
                type: "appointment",
                title: "Cita reprogramada",
                description: `Tu cita con ${apt.cliente_nombre || "Cliente"} fue reprogramada para el ${displayDate} a las ${displayTime}.`,
                timestamp: aptTimestamp,
                route: `/barbero/agenda?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
              });
            } else if (apt.estado === "Completada" || apt.estado === "Finalizada") {
              notifications.push({
                id: `barber-apt-comp-${apt.id_cita}`,
                type: "appointment",
                title: "Servicio completado",
                description: `Servicio con ${apt.cliente_nombre || "Cliente"} del ${displayDate} finalizado con éxito.`,
                timestamp: aptTimestamp,
                route: `/barbero/agenda?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
              });
            } else {
              notifications.push({
                id: `barber-apt-${apt.id_cita}`,
                type: "appointment",
                title: "Cita en tu agenda",
                description: `Tienes cita programada con ${apt.cliente_nombre || "Cliente"} el ${displayDate} a las ${displayTime}.`,
                timestamp: aptTimestamp,
                route: `/barbero/agenda?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
              });
            }
          }

          // Novedades de este barbero (Aprobadas o Rechazadas)
          const allNovelties = await SchedulesRepository.findAllNovelties({ barber: barberId });
          for (const nov of allNovelties || []) {
            const novTimestamp = nov.fecha_registro || (nov.fecha ? `${nov.fecha}T08:00:00` : new Date().toISOString());
            if (nov.estado === "Aprobado" || nov.estado === "Aprobada") {
              notifications.push({
                id: `barber-nov-aprob-${nov.id_novedad}`,
                type: "schedule",
                title: "Novedad Aprobada",
                description: `Tu solicitud de ${nov.tipo} para el día ${formatNotificationDate(nov.fecha)} fue aprobada por la administración.`,
                timestamp: novTimestamp,
                route: `/barbero/novedades?highlightId=nov-${nov.id_novedad}&novedadId=${nov.id_novedad}`
              });
            } else if (nov.estado === "Rechazado" || nov.estado === "Rechazada") {
              notifications.push({
                id: `barber-nov-rech-${nov.id_novedad}`,
                type: "schedule",
                title: "Novedad Rechazada",
                description: `Tu solicitud de ${nov.tipo} para el día ${formatNotificationDate(nov.fecha)} fue rechazada por la administración.`,
                timestamp: novTimestamp,
                route: `/barbero/novedades?highlightId=nov-${nov.id_novedad}&novedadId=${nov.id_novedad}`
              });
            }
          }

          // Insumos de la estación propia que requieran atención (ROJO, AMARILLO o VERDE recién reabastecido)
          try {
            const barberStationItems = await InventoryStationRepository.getBarberStation(barberId);
            for (const item of barberStationItems || []) {
              const qty = item.cantidad_asignada !== undefined ? item.cantidad_asignada : (item.cantidad_actual !== undefined ? item.cantidad_actual : 0);
              const unit = item.unidad_medida || "uds";
              if (item.estado_semaforo === "ROJO") {
                notifications.push({
                  id: `barber-station-rojo-${item.id_estacion_insumo}`,
                  type: "supplies",
                  title: "⚠️ Insumo Agotado en tu Estación",
                  description: `Tienes marcado como agotado "${item.insumo_nombre}" (${qty} ${unit} en puesto). Solicita reposición al administrador.`,
                  timestamp: item.fecha_cambio_estado ? new Date(item.fecha_cambio_estado).toISOString() : new Date().toISOString(),
                  route: `/barbero/estacion?highlightId=station-${item.id_estacion_insumo}`
                });
              } else if (item.estado_semaforo === "AMARILLO") {
                notifications.push({
                  id: `barber-station-amarillo-${item.id_estacion_insumo}`,
                  type: "supplies",
                  title: "⚡ Insumo Por Agotarse",
                  description: `Aviso en tu puesto: "${item.insumo_nombre}" queda poco (${qty} ${unit} restante).`,
                  timestamp: item.fecha_cambio_estado ? new Date(item.fecha_cambio_estado).toISOString() : new Date().toISOString(),
                  route: `/barbero/estacion?highlightId=station-${item.id_estacion_insumo}`
                });
              } else if (item.estado_semaforo === "VERDE" && item.fecha_ultima_reposicion) {
                const restockDate = new Date(item.fecha_ultima_reposicion);
                if (!isNaN(restockDate.getTime()) && Date.now() - restockDate.getTime() < 48 * 3600 * 1000) {
                  notifications.push({
                    id: `barber-station-ok-${item.id_estacion_insumo}`,
                    type: "supplies",
                    title: "Insumo Reabastecido en tu Estación",
                    description: `Bodega ha reabastecido "${item.insumo_nombre}" (${qty} ${unit} en puesto).`,
                    timestamp: restockDate.toISOString(),
                    route: `/barbero/estacion?highlightId=station-${item.id_estacion_insumo}`
                  });
                }
              }
            }
          } catch (_) {}

          // Notificación de bienvenida si aún no tiene citas
          if (!barberAppointments || barberAppointments.length === 0) {
            notifications.push({
              id: `barber-welcome-${userId}`,
              type: "system",
              title: "¡Bienvenido al Portal Profesional!",
              description: "Tu puesto de trabajo está listo. Revisa tu agenda, tus horarios y el inventario de tu estación.",
              timestamp: currentBarber.fecha_registro || new Date().toISOString(),
              route: "/barbero"
            });
          }
        } else {
          notifications.push({
            id: `barber-welcome-${userId}`,
            type: "system",
            title: "¡Bienvenido al Portal Profesional!",
            description: "Tu cuenta de barbero está activa. Revisa tu agenda de turnos y las novedades del salón.",
            timestamp: new Date().toISOString(),
            route: "/barbero"
          });
        }
      }

      // 3. Cliente (4)
      if (roleId === ROLES.CLIENTE) {
        const allClients = await ClientsRepository.findAll();
        let currentClient = (allClients || []).find((c) => Number(c.id_usuario) === userId);
        if (!currentClient && user.correo) {
          currentClient = (allClients || []).find((c) => c.correo?.toLowerCase() === user.correo?.toLowerCase());
        }

        const clientId = currentClient ? currentClient.id_cliente : (user.id_cliente ? Number(user.id_cliente) : null);
        const clientAppointments = clientId ? await AppointmentsRepository.findAll({ client: clientId }) : [];

        for (const apt of clientAppointments || []) {
          const timeStr = normalizeTimeTo24(apt.hora);
          const aptTimestamp = apt.fecha_registro || (apt.fecha ? `${String(apt.fecha).substring(0, 10)}T${timeStr}` : new Date().toISOString());
          const displayTime = formatNotificationTime(apt.hora);
          const displayDate = formatNotificationDate(apt.fecha);
          const safeFecha = String(apt.fecha || "").substring(0, 10);
          const safeHora = encodeURIComponent(String(apt.hora || "").substring(0, 5));

          if (apt.estado === "Cancelada por Cliente") {
            notifications.push({
              id: `client-apt-canc-cli-${apt.id_cita}`,
              type: "appointment",
              title: "Cita cancelada por ti",
              description: `Cancelaste tu turno para el ${displayDate} a las ${displayTime}.`,
              timestamp: aptTimestamp,
              route: `/portal/mis-citas?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else if (apt.estado === "Cancelada") {
            notifications.push({
              id: `client-apt-canc-${apt.id_cita}`,
              type: "appointment",
              title: "Tu cita fue cancelada",
              description: `Tu turno para el ${displayDate} a las ${displayTime} ha sido cancelado.`,
              timestamp: aptTimestamp,
              route: `/portal/mis-citas?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else if (apt.estado === "Reprogramada") {
            notifications.push({
              id: `client-apt-reprog-${apt.id_cita}`,
              type: "appointment",
              title: "Tu cita fue reprogramada",
              description: `Tu turno con ${apt.barbero_nombre || "tu barbero"} ha sido reprogramado para el ${displayDate} a las ${displayTime}.`,
              timestamp: aptTimestamp,
              route: `/portal/mis-citas?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else if (apt.estado === "Completada" || apt.estado === "Finalizada") {
            notifications.push({
              id: `client-apt-comp-${apt.id_cita}`,
              type: "appointment",
              title: "¡Servicio completado!",
              description: `Tu visita en Tu Turno Barber para tu servicio con ${apt.barbero_nombre || "tu barbero"} (${displayDate}) ha finalizado exitosamente.`,
              timestamp: aptTimestamp,
              route: `/portal/mis-citas?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          } else {
            notifications.push({
              id: `client-apt-conf-${apt.id_cita}`,
              type: "appointment",
              title: "Cita agendada con éxito",
              description: `Tu turno con ${apt.barbero_nombre || "tu barbero"} está confirmado para el ${displayDate} a las ${displayTime}.`,
              timestamp: aptTimestamp,
              route: `/portal/mis-citas?highlightId=${apt.id_cita}&fecha=${safeFecha}&hora=${safeHora}`
            });
          }
        }

        // Alerta si el barbero asignado tiene una novedad aprobada en la fecha de la cita
        try {
          const allNovelties = await SchedulesRepository.findAllNovelties();
          for (const apt of clientAppointments || []) {
            if (apt.estado !== "Cancelada" && apt.estado !== "Finalizada" && apt.estado !== "Completada") {
              const affectedNov = (allNovelties || []).find(
                (nov) => Number(nov.id_barbero) === Number(apt.id_barbero) &&
                         String(nov.fecha).substring(0, 10) === String(apt.fecha).substring(0, 10) &&
                         (nov.estado === "Aprobado" || nov.estado === "Aprobada")
              );
              if (affectedNov) {
                notifications.push({
                  id: `client-nov-alert-${apt.id_cita}-${affectedNov.id_novedad}`,
                  type: "schedule",
                  title: "Alerta de Disponibilidad",
                  description: `Tu barbero reportó una ausencia por ${affectedNov.tipo} el ${formatNotificationDate(affectedNov.fecha)}. Te sugerimos reprogramar tu turno.`,
                  timestamp: affectedNov.fecha_registro || `${apt.fecha}T07:00:00`,
                  route: `/portal/mis-citas?highlightId=${apt.id_cita}&fecha=${String(apt.fecha).substring(0, 10)}`
                });
              }
            }
          }
        } catch (_) {}

        // Compras y facturas del cliente
        if (clientId) {
          try {
            const clientSales = await SalesRepository.findAll({ client: clientId });
            for (const s of (clientSales || []).slice(0, 8)) {
              const saleDate = s.fecha ? (s.fecha.includes("T") ? s.fecha : `${s.fecha}T12:00:00`) : new Date().toISOString();
              notifications.push({
                id: `client-sale-${s.id_venta}`,
                type: "sale",
                title: "Compra registrada",
                description: `Tu compra #${s.id_venta} por $${Number(s.total || 0).toLocaleString("es-CO")} fue procesada con éxito.`,
                timestamp: saleDate,
                route: `/portal/mis-compras?highlightId=sal-${s.id_venta}&ventaId=${s.id_venta}`
              });
            }
          } catch (_) {}
        }

        // Notificación de bienvenida si aún no tiene citas
        if (!clientAppointments || clientAppointments.length === 0) {
          notifications.push({
            id: `client-welcome-${userId}`,
            type: "system",
            title: "¡Bienvenido a Tu Turno Barber!",
            description: "Tu cuenta ha sido creada exitosamente. Explora nuestro catálogo y agenda tu primer turno.",
            timestamp: currentClient?.fecha_registro || new Date().toISOString(),
            route: "/portal/agendar"
          });
        }
      }

      // 4. Notificaciones dinámicas personalizadas emitidas en tiempo de ejecución
      for (const custom of customNotifications) {
        const matchesUser = !custom.id_usuario || Number(custom.id_usuario) === userId;
        const matchesRole = !custom.id_rol || Number(custom.id_rol) === roleId;
        if (matchesUser && matchesRole) {
          notifications.push({ ...custom });
        }
      }
    } catch (err) {
      console.error("[NotificationsService] Error generando notificaciones dinámicas:", err);
    }

    // Filtrar descartadas y mapear estado de lectura con timestamp ISO 8601 estandarizado
    return notifications
      .filter((n) => !userDismissedSet.has(String(n.id)))
      .map((n) => ({
        ...n,
        read: userReadSet.has(String(n.id)) || !!n.read,
        timestamp: parseToIsoWithColombiaTz(n.timestamp)
      }))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  /**
   * Marca una notificación como leída para un usuario específico.
   */
  static markAsRead(notificationId, userId) {
    const uId = Number(userId);
    if (!readNotificationIdsByUser.has(uId)) {
      readNotificationIdsByUser.set(uId, new Set());
    }
    readNotificationIdsByUser.get(uId).add(String(notificationId));

    const custom = customNotifications.find((c) => String(c.id) === String(notificationId));
    if (custom) {
      custom.read = true;
    }

    return { success: true, id: notificationId };
  }

  /**
   * Marca todas las notificaciones activas de un usuario como leídas.
   */
  static async markAllAsRead(user) {
    const notifications = await this.getNotificationsForUser(user);
    const uId = Number(user.id_usuario);
    if (!readNotificationIdsByUser.has(uId)) {
      readNotificationIdsByUser.set(uId, new Set());
    }
    const set = readNotificationIdsByUser.get(uId);
    for (const n of notifications) {
      set.add(String(n.id));
    }
    return { success: true, count: notifications.length };
  }

  /**
   * Descarta una notificación (la elimina de la vista del usuario).
   */
  static deleteNotification(notificationId, userId) {
    const uId = Number(userId);
    if (!dismissedNotificationIdsByUser.has(uId)) {
      dismissedNotificationIdsByUser.set(uId, new Set());
    }
    dismissedNotificationIdsByUser.get(uId).add(String(notificationId));
    return { success: true, id: notificationId };
  }

  /**
   * Limpia todas las notificaciones marcadas como leídas para un usuario.
   */
    /**
   * Limpia y vacía toda la bandeja de notificaciones para un usuario.
   */
  static async clearAll(user) {
    const notifications = await this.getNotificationsForUser(user);
    const uId = Number(user.id_usuario);
    if (!dismissedNotificationIdsByUser.has(uId)) {
      dismissedNotificationIdsByUser.set(uId, new Set());
    }
    const dismissed = dismissedNotificationIdsByUser.get(uId);
    for (const n of notifications) {
      dismissed.add(String(n.id));
    }
    return { success: true, count: notifications.length };
  }

static async clearRead(user) {
    const notifications = await this.getNotificationsForUser(user);
    const uId = Number(user.id_usuario);
    if (!dismissedNotificationIdsByUser.has(uId)) {
      dismissedNotificationIdsByUser.set(uId, new Set());
    }
    const dismissed = dismissedNotificationIdsByUser.get(uId);
    for (const n of notifications) {
      if (n.read) {
        dismissed.add(String(n.id));
      }
    }
    return { success: true };
  }

  /**
   * Permite despachar una notificación personalizada dirigida por rol o usuario.
   */
  static createCustomNotification(data) {
    const newNotif = {
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: data.type || "system",
      title: data.title || "Notificación",
      description: data.description || "",
      timestamp: data.timestamp ? parseToIsoWithColombiaTz(data.timestamp) : new Date().toISOString(),
      route: data.route || null,
      id_usuario: data.id_usuario ? Number(data.id_usuario) : null,
      id_rol: data.id_rol ? Number(data.id_rol) : null,
      read: false
    };
    customNotifications.unshift(newNotif);
    if (customNotifications.length > 200) {
      customNotifications.pop();
    }
    return newNotif;
  }
}
