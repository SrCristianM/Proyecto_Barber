import { DashboardService } from "../services/dashboard.service.js";
import { SuppliesService } from "../services/supplies.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class DashboardController {
  static async getAdminStats(req, res, next) {
    try {
      const stats = await DashboardService.getAdminStats(req.query);
      return ApiResponse.success(res, stats, "Métricas administrativas obtenidas");
    } catch (error) {
      next(error);
    }
  }

  static async getBarberStats(req, res, next) {
    try {
      const stats = await DashboardService.getBarberStats(req.user.id_usuario);
      return ApiResponse.success(res, stats, "Métricas del barbero obtenidas");
    } catch (error) {
      next(error);
    }
  }

  static async getSuppliesStats(req, res, next) {
    try {
      const { barberId = "all", period = "week", year = "", month = "", date = "" } = req.query;
      const stats = await SuppliesService.getMetrics({ barberId, period, year, month, date });
      return ApiResponse.success(res, stats, "Métricas de insumos consumidos obtenidas");
    } catch (error) {
      next(error);
    }
  }
}
