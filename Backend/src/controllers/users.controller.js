import { UsersService } from "../services/users.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class UsersController {
  static async getAll(req, res, next) {
    try {
      const filters = {
        search: req.query.search,
        status: req.query.status || "all",
        role: req.query.role || "all",
        sortField: req.query.sortField || "nombre",
        sortDir: req.query.sortDir || "asc"
      };
      const users = await UsersService.getAllUsers(filters);
      return ApiResponse.success(res, users, "Usuarios obtenidos exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async getById(req, res, next) {
    try {
      const user = await UsersService.getUserById(req.params.id);
      return ApiResponse.success(res, user, "Usuario obtenido exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async create(req, res, next) {
    try {
      const newUser = await UsersService.createUser(req.body);
      return ApiResponse.created(res, newUser, "Usuario creado exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async update(req, res, next) {
    try {
      const updatedUser = await UsersService.updateUser(req.params.id, req.body);
      return ApiResponse.success(res, updatedUser, "Usuario actualizado exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async toggleStatus(req, res, next) {
    try {
      const result = await UsersService.toggleStatus(req.params.id, req.body.estado);
      return ApiResponse.success(res, result, "Estado del usuario modificado");
    } catch (error) {
      next(error);
    }
  }

  static async delete(req, res, next) {
    try {
      const cascade = req.query.cascade === "true" || req.body?.cascade === true;
      const preserveHistory =
        req.query.preserve_history === "true" ||
        req.query.preserveHistory === "true" ||
        req.query.archive === "true" ||
        req.body?.preserveHistory === true ||
        req.body?.archive === true;
      const currentUserId = req.user?.id_usuario;

      const result = await UsersService.deleteUser(req.params.id, {
        cascade,
        preserveHistory,
        currentUserId
      });

      let message = "Usuario eliminado exitosamente";
      if (preserveHistory) {
        message = "Cuenta de usuario retirada del sistema. El historial contable, ventas y citas han sido preservados exitosamente.";
      } else if (cascade) {
        message = "Usuario y todos sus registros históricos asociados han sido eliminados en cascada exitosamente.";
      }

      return ApiResponse.success(res, result, message);
    } catch (error) {
      next(error);
    }
  }
  static async resendInvitation(req, res, next) {
    try {
      const result = await UsersService.resendInvitation(req.params.id);
      return ApiResponse.success(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }
}
