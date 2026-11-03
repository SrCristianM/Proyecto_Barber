import { SpecialtiesRepository } from "../models/specialties.model.js";
import { executeQuery, isDatabaseConnected } from "../config/db.js";
import { mockStore } from "../config/mockStore.js";
import { ApiError } from "../errors/apiError.js";

export class SpecialtiesService {
  static async getAllSpecialties(filters) {
    return await SpecialtiesRepository.findAll(filters);
  }

  static async getSpecialtyById(id) {
    const esp = await SpecialtiesRepository.findById(id);
    if (!esp) {
      throw ApiError.notFound("Especialidad no encontrada");
    }
    return esp;
  }

  static async createSpecialty(data) {
    if (!data.nombre || !data.nombre.trim()) {
      throw ApiError.badRequest("El nombre de la especialidad es obligatorio.");
    }

    const existing = await SpecialtiesRepository.findByName(data.nombre);
    if (existing) {
      throw ApiError.conflict("Ya existe una especialidad registrada con este nombre.");
    }

    const newId = await SpecialtiesRepository.create(data);
    return await SpecialtiesRepository.findById(newId);
  }

  static async updateSpecialty(id, data) {
    const existing = await SpecialtiesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound("Especialidad no encontrada");
    }

    if (data.nombre && data.nombre.trim().toLowerCase() !== existing.nombre.toLowerCase()) {
      const nameConflict = await SpecialtiesRepository.findByName(data.nombre);
      if (nameConflict && nameConflict.id_especialidad !== Number(id)) {
        throw ApiError.conflict("Ya existe otra especialidad con este nombre.");
      }
    }

    await SpecialtiesRepository.update(id, data);
    return await SpecialtiesRepository.findById(id);
  }

  static async deleteSpecialty(id) {
    const existing = await SpecialtiesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound("Especialidad no encontrada");
    }

    // Verificar si algún barbero tiene esta especialidad asignada
    let inUse = false;
    if (isDatabaseConnected()) {
      const rows = await executeQuery(
        "SELECT count(*) as count FROM barbero WHERE LOWER(especialidad) LIKE ?",
        [`%${existing.nombre.toLowerCase().trim()}%`]
      );
      inUse = (rows && rows[0]?.count > 0);
    } else {
      inUse = (mockStore.barberos || []).some(
        (b) => b.especialidad && b.especialidad.toLowerCase().includes(existing.nombre.toLowerCase().trim())
      );
    }

    if (inUse) {
      throw ApiError.badRequest(
        `No es posible eliminar la especialidad "${existing.nombre}" porque actualmente se encuentra asignada a uno o más barberos. Puedes inactivarla en su lugar.`
      );
    }

    await SpecialtiesRepository.delete(id);
    return true;
  }

  static async toggleStatus(id) {
    const existing = await SpecialtiesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound("Especialidad no encontrada");
    }
    const newStatus = await SpecialtiesRepository.toggleStatus(id);
    return { id_especialidad: Number(id), estado: newStatus };
  }
}
