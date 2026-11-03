import { ServicesRepository } from "../models/services.model.js";
import { PackagesRepository } from "../models/packages.model.js";
import { BarbersRepository } from "../models/barbers.model.js";
import { ProductsRepository } from "../models/products.model.js";
import { executeQuery, isDatabaseConnected } from "../config/db.js";
import { mockStore } from "../config/mockStore.js";
import { ApiResponse } from "../utils/apiResponse.js";

function toTitleCase(value = "") {
  return String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export class PublicController {
  /**
   * GET /api/public/landing
   * Endpoint público de solo lectura para la vitrina principal (Landing Page).
   * Sincroniza servicios, paquetes, barberos, productos y métricas operativas reales
   * protegiendo estrictamente datos sensibles (sin correos, documentos ni teléfonos).
   */
  static async getLandingCatalog(req, res, next) {
    try {
      const [rawServices, rawPackages, rawBarbers, rawProducts] = await Promise.all([
        ServicesRepository.findAll({ status: "1" }),
        PackagesRepository.findAll({ status: "1" }),
        BarbersRepository.findAll({ status: "1" }),
        ProductsRepository.findAll({ status: "1" })
      ]);

      // Sanitizar y deduplicar servicios idénticos manteniendo cualquier servicio nuevo del administrador
      const seenServiceKeys = new Set();
      const services = (rawServices || [])
        .filter((s) => {
          const cleanName = String(s.nombre || "").trim();
          if (!cleanName || cleanName.toLowerCase() === "test sin imagen") return false;
          const dedupeKey = `${cleanName.toLowerCase()}|${Number(s.precio || 0)}|${Number(s.duracion_minutos || 0)}`;
          if (seenServiceKeys.has(dedupeKey)) return false;
          seenServiceKeys.add(dedupeKey);
          return true;
        })
        .map((s) => ({
          id_servicio: Number(s.id_servicio),
          nombre: String(s.nombre || "").trim(),
          id_categoria_servicio: Number(s.id_categoria_servicio),
          categoria: s.categoria || "Servicios",
          precio: Number(s.precio || 0),
          duracion_minutos: Number(s.duracion_minutos || 30),
          imagen_url: s.imagen_url || null
        }));

      const packages = (rawPackages || []).map((pkg) => ({
        id_paquete: Number(pkg.id_paquete),
        nombre: toTitleCase(String(pkg.nombre || "").replace(/,\s*/g, ", ")),
        descuento_porcentaje: Number(pkg.descuento_porcentaje || 0),
        precio_base: Number(pkg.precio_base || 0),
        precio_final: Number(pkg.precio_final || 0),
        servicios: (pkg.servicios || []).map((ps) => ({
          id_servicio: Number(ps.id_servicio),
          nombre: ps.nombre,
          duracion_minutos: Number(ps.duracion_minutos || 30)
        }))
      }));

      // Sanitizar estrictamente PII de barberos (jamás exponer documento, correo ni teléfono en vitrina pública)
      const barbers = (rawBarbers || []).map((b) => {
        const citasHoy = Math.max(0, Number(b.citas_hoy || 0));
        const turnosHoy = Number(b.turnos_hoy ?? 20) || 20;
        const cuposLibresHoy =
          b.cupos_libres_hoy !== undefined
            ? Math.max(0, Number(b.cupos_libres_hoy))
            : Math.max(0, turnosHoy - citasHoy);

        return {
          id_barbero: Number(b.id_barbero),
          nombre: toTitleCase(b.nombre),
          apellido: toTitleCase(b.apellido),
          nombre_completo: `${toTitleCase(b.nombre)} ${toTitleCase(b.apellido)}`.trim(),
          especialidad: b.especialidad || "Barbería Clásica & Contemporánea",
          imagen_url: b.imagen_url || null,
          citas_hoy: citasHoy,
          turnos_hoy: turnosHoy,
          cupos_libres_hoy: cuposLibresHoy,
          ocupacion_pct: Number(b.ocupacion_pct || 0),
          calificacion: Number(b.calificacion || b.rating || 5)
        };
      });

      const products = (rawProducts || []).map((p) => ({
        id_producto: Number(p.id_producto),
        nombre: String(p.nombre || "").trim(),
        id_categoria_producto: Number(p.id_categoria_producto),
        categoria: p.categoria || "Grooming",
        precio: Number(p.precio || 0),
        stock: Number(p.stock || 0),
        disponible: Number(p.stock || 0) > 0,
        imagen_url: p.imagen_url || null
      }));

      let appointmentsCount = 0;
      let clientsCount = 0;

      if (isDatabaseConnected()) {
        const [citasRows, clientesRows] = await Promise.all([
          executeQuery(
            `SELECT COUNT(*) AS total FROM cita WHERE estado NOT IN ('Cancelada', 'Cancelada por Cliente')`
          ),
          executeQuery(`SELECT COUNT(*) AS total FROM cliente WHERE estado = 1`)
        ]);
        appointmentsCount = Number(citasRows?.[0]?.total || 0);
        clientsCount = Number(clientesRows?.[0]?.total || 0);
      } else {
        appointmentsCount = (mockStore.citas || []).filter(
          (c) => !["Cancelada", "Cancelada por Cliente"].includes(c.estado)
        ).length;
        clientsCount = (mockStore.clientes || []).filter((cl) => cl.estado === 1).length;
      }

      return ApiResponse.success(
        res,
        {
          services,
          packages,
          barbers,
          products,
          stats: {
            activeServices: services.length,
            activeBarbers: barbers.length,
            activeProducts: products.length,
            registeredAppointments: appointmentsCount,
            activeClients: clientsCount
          }
        },
        "Catálogo público de vitrina sincronizado exitosamente"
      );
    } catch (error) {
      next(error);
    }
  }
}
