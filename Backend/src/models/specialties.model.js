import { executeQuery, isDatabaseConnected } from "../config/db.js";
import { mockStore } from "../config/mockStore.js";

export class SpecialtiesRepository {
  static async findAll({ search = "", status = "all" } = {}) {
    if (isDatabaseConnected()) {
      let sql = "SELECT * FROM especialidad WHERE 1=1";
      const params = [];

      if (search) {
        sql += " AND (LOWER(nombre) LIKE ? OR LOWER(descripcion) LIKE ?)";
        const term = `%${search.toLowerCase().trim()}%`;
        params.push(term, term);
      }

      if (status !== "all") {
        sql += " AND estado = ?";
        params.push(Number(status));
      }

      sql += " ORDER BY nombre ASC";
      return await executeQuery(sql, params);
    }

    if (!mockStore.especialidades) {
      mockStore.especialidades = [
        { id_especialidad: 1, nombre: "Corte Clásico", descripcion: "Técnicas tradicionales a tijera y máquina con acabados pulidos, limpios y peinados de salón.", estado: 1 },
        { id_especialidad: 2, nombre: "Diseño y Color", descripcion: "Decoloración profesional, matices, tintes de fantasía y líneas o grecas artísticas grabadas.", estado: 1 },
        { id_especialidad: 3, nombre: "Barba Premium", descripcion: "Perfilado milimétrico a navaja, ritual de toalla caliente, hidratación profunda con aceites y bálsamo.", estado: 1 },
        { id_especialidad: 4, nombre: "Corte Moderno", descripcion: "Degradados de tendencia (Low, Mid, High Fade, Taper Fade), Mullet, Buzz Cut y texturizado superior.", estado: 1 },
        { id_especialidad: 5, nombre: "Barbería Completa", descripcion: "Servicio integral con corte de cabello personalizado, lavado premium y perfilado de barba completo.", estado: 1 },
        { id_especialidad: 6, nombre: "Afeitado Tradicional", descripcion: "Afeitado clásico al ras con espuma cremosa caliente, masaje facial calmante y bálsamo anti-irritación.", estado: 1 }
      ];
    }

    return (mockStore.especialidades || []).filter((e) => {
      const s = (search || "").toLowerCase().trim();
      const matchSearch =
        s === "" ||
        (e.nombre || "").toLowerCase().includes(s) ||
        (e.descripcion || "").toLowerCase().includes(s);
      const matchStatus =
        status === "all" ||
        (status === "1" && Number(e.estado) === 1) ||
        (status === "0" && Number(e.estado) === 0);
      return matchSearch && matchStatus;
    });
  }

  static async findById(id) {
    const espId = Number(id);
    if (isDatabaseConnected()) {
      const rows = await executeQuery("SELECT * FROM especialidad WHERE id_especialidad = ? LIMIT 1", [espId]);
      return rows && rows.length > 0 ? rows[0] : null;
    }
    return (mockStore.especialidades || []).find((e) => e.id_especialidad === espId) || null;
  }

  static async findByName(nombre) {
    const clean = (nombre || "").trim().toLowerCase();
    if (isDatabaseConnected()) {
      const rows = await executeQuery("SELECT * FROM especialidad WHERE LOWER(nombre) = ? LIMIT 1", [clean]);
      return rows && rows.length > 0 ? rows[0] : null;
    }
    return (mockStore.especialidades || []).find((e) => (e.nombre || "").toLowerCase().trim() === clean) || null;
  }

  static async create(data) {
    if (isDatabaseConnected()) {
      const sql = "INSERT INTO especialidad (nombre, descripcion, estado) VALUES (?, ?, ?)";
      const res = await executeQuery(sql, [
        data.nombre.trim(),
        data.descripcion ? data.descripcion.trim() : null,
        data.estado !== undefined ? Number(data.estado) : 1
      ]);
      return res.insertId;
    }

    if (!mockStore.especialidades) mockStore.especialidades = [];
    const nextId = Math.max(...mockStore.especialidades.map((e) => e.id_especialidad || 0), 0) + 1;
    const newEsp = {
      id_especialidad: nextId,
      nombre: data.nombre.trim(),
      descripcion: data.descripcion ? data.descripcion.trim() : "",
      estado: data.estado !== undefined ? Number(data.estado) : 1,
      fecha_creacion: new Date().toISOString()
    };
    mockStore.especialidades.push(newEsp);
    mockStore.saveToFile();
    return nextId;
  }

  static async update(id, data) {
    const espId = Number(id);
    if (isDatabaseConnected()) {
      const fields = [];
      const params = [];
      if (data.nombre !== undefined) {
        fields.push("nombre = ?");
        params.push(data.nombre.trim());
      }
      if (data.descripcion !== undefined) {
        fields.push("descripcion = ?");
        params.push(data.descripcion ? data.descripcion.trim() : null);
      }
      if (data.estado !== undefined) {
        fields.push("estado = ?");
        params.push(Number(data.estado));
      }
      if (fields.length > 0) {
        params.push(espId);
        await executeQuery(`UPDATE especialidad SET ${fields.join(", ")} WHERE id_especialidad = ?`, params);
      }
      return true;
    }

    const item = (mockStore.especialidades || []).find((e) => e.id_especialidad === espId);
    if (item) {
      if (data.nombre !== undefined) item.nombre = data.nombre.trim();
      if (data.descripcion !== undefined) item.descripcion = data.descripcion.trim();
      if (data.estado !== undefined) item.estado = Number(data.estado);
      mockStore.saveToFile();
    }
    return true;
  }

  static async delete(id) {
    const espId = Number(id);
    if (isDatabaseConnected()) {
      await executeQuery("DELETE FROM especialidad WHERE id_especialidad = ?", [espId]);
      return true;
    }

    if (mockStore.especialidades) {
      mockStore.especialidades = mockStore.especialidades.filter((e) => e.id_especialidad !== espId);
      mockStore.saveToFile();
    }
    return true;
  }

  static async toggleStatus(id) {
    const esp = await this.findById(id);
    if (!esp) return null;
    const nextStatus = esp.estado === 1 ? 0 : 1;
    await this.update(id, { estado: nextStatus });
    return nextStatus;
  }
}
