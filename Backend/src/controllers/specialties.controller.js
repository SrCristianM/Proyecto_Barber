import { SpecialtiesService } from "../services/specialties.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class SpecialtiesController {
  static async getAll(req, res, next) {
    try {
      const { search, status } = req.query;
      const data = await SpecialtiesService.getAllSpecialties({ search, status });
      return ApiResponse.success(res, data, "Especialidades obtenidas exitosamente");
    } catch (err) {
      next(err);
    }
  }

  static async getById(req, res, next) {
    try {
      const { id } = req.params;
      const data = await SpecialtiesService.getSpecialtyById(id);
      return ApiResponse.success(res, data, "Especialidad obtenida exitosamente");
    } catch (err) {
      next(err);
    }
  }

  static async create(req, res, next) {
    try {
      const data = await SpecialtiesService.createSpecialty(req.body);
      return ApiResponse.created(res, data, "Especialidad creada con éxito");
    } catch (err) {
      next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { id } = req.params;
      const data = await SpecialtiesService.updateSpecialty(id, req.body);
      return ApiResponse.success(res, data, "Especialidad actualizada con éxito");
    } catch (err) {
      next(err);
    }
  }

  static async delete(req, res, next) {
    try {
      const { id } = req.params;
      await SpecialtiesService.deleteSpecialty(id);
      return ApiResponse.success(res, null, "Especialidad eliminada correctamente");
    } catch (err) {
      next(err);
    }
  }

  static async toggleStatus(req, res, next) {
    try {
      const { id } = req.params;
      const data = await SpecialtiesService.toggleStatus(id);
      return ApiResponse.success(res, data, "Estado de especialidad modificado");
    } catch (err) {
      next(err);
    }
  }
}
