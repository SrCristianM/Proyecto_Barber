import { executeQuery, executeTransaction, isDatabaseConnected } from "../config/db.js";
import { mockStore } from "../config/mockStore.js";
import { ROLES } from "../config/constants.js";
import { getColombiaDateString } from "../utils/dateUtils.js";

export class BarbersRepository {
  static async findAll({ search = "", status = "all", specialty = "" } = {}) {
    if (isDatabaseConnected()) {
      const todayColombia = getColombiaDateString();
      let sql = `
        SELECT b.id_barbero, b.id_usuario, b.especialidad, b.imagen_url, b.estado,
               u.nombre, u.apellido, u.documento, u.correo, u.telefono,
               (SELECT COUNT(*) FROM cita c WHERE c.id_barbero = b.id_barbero AND DATE(c.fecha) = ? AND c.estado NOT IN ('Cancelada', 'Cancelada por Cliente')) AS citas_hoy
        FROM barbero b
        JOIN usuario u ON b.id_usuario = u.id_usuario
        WHERE 1=1
      `;
      const params = [todayColombia];

      if (search) {
        sql += ` AND (LOWER(CONCAT(u.nombre, ' ', u.apellido)) LIKE ? OR LOWER(u.correo) LIKE ? OR u.telefono LIKE ? OR (u.documento IS NOT NULL AND u.documento LIKE ?))`;
        const s = `%${search.toLowerCase()}%`;
        params.push(s, s, s, s);
      }

      if (status !== "all") {
        sql += ` AND b.estado = ?`;
        params.push(Number(status));
      }

      if (specialty) {
        sql += ` AND LOWER(b.especialidad) LIKE ?`;
        params.push(`%${specialty.toLowerCase()}%`);
      }

      sql += ` ORDER BY u.nombre ASC`;
      const rows = await executeQuery(sql, params);
      return (rows || []).map((row) => {
        const citasHoy = Number(row.citas_hoy || 0);
        const turnosTotales = 20;
        const cuposLibresHoy = Math.max(0, turnosTotales - citasHoy);
        const ocupacionPct = Math.min(100, Math.round((citasHoy / turnosTotales) * 100));
        return {
          ...row,
          citas_hoy: citasHoy,
          turnos_hoy: turnosTotales,
          cupos_libres_hoy: cuposLibresHoy,
          ocupacion_pct: ocupacionPct,
          ocupacion_texto: `${citasHoy}/${turnosTotales} turnos`
        };
      });
    }

    return mockStore.barberos
      .map((b) => {
        const u = mockStore.usuarios.find((user) => user.id_usuario === b.id_usuario);
        const rawPhoto = (b.imagen_url && typeof b.imagen_url === "string" && !b.imagen_url.includes("unsplash.com"))
          ? b.imagen_url.trim()
          : (u?.imagen_url && typeof u.imagen_url === "string" && !u.imagen_url.includes("unsplash.com") ? u.imagen_url.trim() : null);
        return {
          id_barbero: b.id_barbero,
          id_usuario: b.id_usuario,
          especialidad: b.especialidad,
          imagen_url: rawPhoto || null,
          estado: b.estado,
          nombre: u ? u.nombre : "Sin Nombre",
          apellido: u ? u.apellido : "",
          documento: u ? (u.documento || null) : null,
          telefono: u ? u.telefono : "",
          calificacion: Number(b.calificacion ?? b.rating ?? 0),
          rating: Number(b.rating ?? b.calificacion ?? 0),
          total_calificaciones: Number(b.total_calificaciones ?? b.reviewsCount ?? 0),
          reviewsCount: Number(b.reviewsCount ?? b.total_calificaciones ?? 0),
          citas_hoy: (mockStore.citas || []).filter((c) => Number(c.id_barbero) === Number(b.id_barbero) && (c.fecha || "").substring(0, 10) === getColombiaDateString() && !["Cancelada", "Cancelada por Cliente"].includes(c.estado)).length,
          turnos_hoy: 20,
          get cupos_libres_hoy() { return Math.max(0, this.turnos_hoy - this.citas_hoy); },
          get ocupacion_pct() { return Math.min(100, Math.round((this.citas_hoy / this.turnos_hoy) * 100)); },
          get ocupacion_texto() { return `${this.citas_hoy}/${this.turnos_hoy} turnos`; }
        };
      })
      .filter((b) => {
        const fullName = `${b.nombre} ${b.apellido}`.toLowerCase();
        const s = (search || "").toLowerCase().trim();
        const matchesSearch =
          s === "" ||
          fullName.includes(s) ||
          b.correo.toLowerCase().includes(s) ||
          b.telefono.includes(s) ||
          (b.documento && b.documento.includes(s));

        const matchesStatus =
          status === "all" ||
          (status === "1" && b.estado === 1) ||
          (status === "0" && b.estado === 0);

        const matchesSpecialty =
          !specialty || (b.especialidad || "").toLowerCase().includes(specialty.toLowerCase());

        return matchesSearch && matchesStatus && matchesSpecialty;
      });
  }

  static async findById(id) {
    const barberId = Number(id);

    if (isDatabaseConnected()) {
      const sql = `
        SELECT b.id_barbero, b.id_usuario, b.especialidad, b.imagen_url, b.estado,
               u.nombre, u.apellido, u.documento, u.correo, u.telefono
        FROM barbero b
        JOIN usuario u ON b.id_usuario = u.id_usuario
        WHERE b.id_barbero = ?
        LIMIT 1
      `;
      const rows = await executeQuery(sql, [barberId]);
      return rows && rows.length > 0 ? rows[0] : null;
    }

    const b = mockStore.barberos.find((barber) => barber.id_barbero === barberId);
    if (!b) return null;
    const u = mockStore.usuarios.find((user) => user.id_usuario === b.id_usuario);
    const rawPhoto = (b.imagen_url && typeof b.imagen_url === "string" && !b.imagen_url.includes("unsplash.com"))
      ? b.imagen_url.trim()
      : (u?.imagen_url && typeof u.imagen_url === "string" && !u.imagen_url.includes("unsplash.com") ? u.imagen_url.trim() : null);
    return {
      id_barbero: b.id_barbero,
      id_usuario: b.id_usuario,
      especialidad: b.especialidad,
      imagen_url: rawPhoto || null,
      estado: b.estado,
      nombre: u ? u.nombre : "",
      apellido: u ? u.apellido : "",
      documento: u ? (u.documento || null) : null,
      correo: u ? u.correo : "",
      telefono: u ? u.telefono : "",
      calificacion: Number(b.calificacion ?? b.rating ?? 0),
      rating: Number(b.rating ?? b.calificacion ?? 0),
      total_calificaciones: Number(b.total_calificaciones ?? b.reviewsCount ?? 0),
      reviewsCount: Number(b.reviewsCount ?? b.total_calificaciones ?? 0)
    };
  }

  static async create(barberData, hashedPassword) {
    return await executeTransaction(async (conn) => {
      if (isDatabaseConnected() && conn) {
        // 1. Crear usuario con rol Barbero (3)
        const [userResult] = await conn.execute(
          `INSERT INTO usuario (nombre, apellido, documento, correo, contrasena, telefono, id_rol, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            barberData.nombre,
            barberData.apellido,
            barberData.documento || null,
            barberData.correo,
            hashedPassword,
            barberData.telefono || null,
            ROLES.BARBERO,
            1
          ]
        );
        const userId = userResult.insertId;

        // 2. Crear barbero vinculado
        const [barberResult] = await conn.execute(
          `INSERT INTO barbero (id_usuario, especialidad, imagen_url, estado) VALUES (?, ?, ?, ?)`,
          [userId, barberData.especialidad || "Corte Clásico", barberData.imagen_url || null, 1]
        );

        return barberResult.insertId;
      }

      // Fallback
      const nextUserId = Math.max(...mockStore.usuarios.map((u) => u.id_usuario || 0), 0) + 1;
      const newUser = {
        id_usuario: nextUserId,
        nombre: barberData.nombre,
        apellido: barberData.apellido,
        documento: barberData.documento || null,
        correo: barberData.correo,
        contrasena: hashedPassword,
        telefono: barberData.telefono || null,
        id_rol: ROLES.BARBERO,
        estado: 1,
        fecha_registro: new Date().toISOString().replace("T", " ").substring(0, 19)
      };
      mockStore.usuarios.push(newUser);

      const nextBarberId = Math.max(...mockStore.barberos.map((b) => b.id_barbero || 0), 0) + 1;
      const newBarber = {
        id_barbero: nextBarberId,
        id_usuario: nextUserId,
        especialidad: barberData.especialidad || "Corte Clásico",
        imagen_url: barberData.imagen_url || "",
        estado: 1
      };
      mockStore.barberos.push(newBarber);
      mockStore.saveToFile();

      return nextBarberId;
    });
  }

  static async update(id, barberData) {
    const barberId = Number(id);

    return await executeTransaction(async (conn) => {
      const barber = await this.findById(barberId);
      if (!barber) return false;

      const cleanPhoto = barberData.imagen_url !== undefined
        ? (barberData.imagen_url && typeof barberData.imagen_url === "string" && !barberData.imagen_url.includes("unsplash.com") ? barberData.imagen_url.trim() || null : null)
        : barber.imagen_url;

      if (isDatabaseConnected() && conn) {
        // Actualizar usuario
        await conn.execute(
          `UPDATE usuario SET nombre = ?, apellido = ?, documento = ?, correo = ?, telefono = ?, imagen_url = ? WHERE id_usuario = ?`,
          [
            barberData.nombre !== undefined ? barberData.nombre : barber.nombre,
            barberData.apellido !== undefined ? barberData.apellido : barber.apellido,
            barberData.documento !== undefined ? barberData.documento : (barber.documento || null),
            barberData.correo !== undefined ? barberData.correo : barber.correo,
            barberData.telefono !== undefined ? barberData.telefono : barber.telefono,
            cleanPhoto,
            barber.id_usuario
          ]
        );

        // Actualizar barbero
        await conn.execute(
          `UPDATE barbero SET especialidad = ?, imagen_url = ?, estado = ? WHERE id_barbero = ?`,
          [
            barberData.especialidad !== undefined ? barberData.especialidad : barber.especialidad,
            cleanPhoto,
            barberData.estado !== undefined ? barberData.estado : barber.estado,
            barberId
          ]
        );
        return true;
      }

      // Fallback
      const bObj = mockStore.barberos.find((b) => b.id_barbero === barberId);
      const uObj = mockStore.usuarios.find((u) => u.id_usuario === barber.id_usuario);
      if (bObj && uObj) {
        if (barberData.nombre) uObj.nombre = barberData.nombre;
        if (barberData.apellido) uObj.apellido = barberData.apellido;
        if (barberData.documento !== undefined) uObj.documento = barberData.documento;
        if (barberData.correo) uObj.correo = barberData.correo;
        if (barberData.telefono !== undefined) uObj.telefono = barberData.telefono;
        if (barberData.especialidad !== undefined) bObj.especialidad = barberData.especialidad;
        if (barberData.imagen_url !== undefined) {
          bObj.imagen_url = cleanPhoto;
          uObj.imagen_url = cleanPhoto;
          uObj.avatar_url = cleanPhoto;
        }
        if (barberData.estado !== undefined) bObj.estado = barberData.estado;
        mockStore.saveToFile();
      }
      return true;
    });
  }

  static async toggleStatus(id) {
    const barberId = Number(id);
    const barber = await this.findById(barberId);
    if (!barber) return null;

    const newStatus = barber.estado === 1 ? 0 : 1;

    if (isDatabaseConnected()) {
      await executeQuery(`UPDATE barbero SET estado = ? WHERE id_barbero = ?`, [newStatus, barberId]);
      await executeQuery(`UPDATE usuario SET estado = ? WHERE id_usuario = ?`, [newStatus, barber.id_usuario]);
      return newStatus;
    }

    const b = mockStore.barberos.find((barb) => barb.id_barbero === barberId);
    if (b) b.estado = newStatus;
    const u = mockStore.usuarios.find((user) => user.id_usuario === barber.id_usuario);
    if (u) u.estado = newStatus;
    mockStore.saveToFile();

    return newStatus;
  }

  static async hasSchedules(id) {
    const barberId = Number(id);
    if (isDatabaseConnected()) {
      const rows = await executeQuery("SELECT COUNT(*) as count FROM horario WHERE id_barbero = ?", [barberId]);
      return Number(rows?.[0]?.count || 0) > 0;
    }
    return mockStore.horarios.some((h) => Number(h.id_barbero) === barberId);
  }

  static async delete(id) {
    const barberId = Number(id);
    const barber = await this.findById(barberId);
    if (!barber) return false;

    if (isDatabaseConnected()) {
      try {
        await executeQuery(`DELETE FROM barbero WHERE id_barbero = ?`, [barberId]);
        if (barber.id_usuario) {
          await executeQuery(`DELETE FROM usuario WHERE id_usuario = ?`, [barber.id_usuario]);
        }
      } catch (err) {
        await executeQuery(`DELETE FROM barbero WHERE id_barbero = ?`, [barberId]);
      }
      return true;
    }

    mockStore.barberos = mockStore.barberos.filter((b) => b.id_barbero !== barberId);
    if (barber.id_usuario) {
      mockStore.usuarios = mockStore.usuarios.filter((u) => u.id_usuario !== barber.id_usuario);
    }
    mockStore.saveToFile();
    return true;
  }
}

export { BarbersRepository as BarbersModel };
export default BarbersRepository;
