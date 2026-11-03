import { AuthService } from "../services/auth.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class AuthController {

  static async getGoogleAccounts(req, res, next) {
    try {
      // Las cuentas de Google son personales por dispositivo. No se exponen usuarios globales.
      return ApiResponse.success(res, [], "Las cuentas son personales por dispositivo");
    } catch (error) {
      next(error);
    }
  }


  static async verifyGoogleEmail(req, res, next) {
    try {
      const { email } = req.body;
      const result = await AuthService.verifyGoogleAccount(email);
      return ApiResponse.success(res, result, "Cuenta de Google verificada con éxito");
    } catch (error) {
      next(error);
    }
  }

  static async googleLogin(req, res, next) {
    try {
      const { email, name, avatarUrl, contrasena, isExistingDeviceAccount } = req.body;
      const result = await AuthService.googleLogin({ email, name, avatarUrl, contrasena, isExistingDeviceAccount });
      return ApiResponse.success(res, result, "Inicio de sesión con Google exitoso");
    } catch (error) {
      next(error);
    }
  }

  static async login(req, res, next) {
    try {
      const { correo, contrasena } = req.body;
      const ip = req.ip || req.connection.remoteAddress;
      const result = await AuthService.login(correo, contrasena, ip);
      return ApiResponse.success(res, result, "Inicio de sesión exitoso");
    } catch (error) {
      next(error);
    }
  }

  static async register(req, res, next) {
    try {
      const ip = req.ip || req.connection.remoteAddress;
      const result = await AuthService.register(req.body, ip);
      return ApiResponse.created(res, result, "Cuenta creada exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const user = await AuthService.getProfile(req.user.id_usuario);
      return ApiResponse.success(res, user, "Perfil de usuario obtenido");
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const user = await AuthService.updateProfile(req.user.id_usuario, req.body);
      return ApiResponse.success(res, user, "Perfil actualizado exitosamente");
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(req, res, next) {
    try {
      const { actualContrasena, nuevaContrasena } = req.body;
      await AuthService.changePassword(req.user.id_usuario, actualContrasena, nuevaContrasena);
      return ApiResponse.success(res, null, "Contraseña actualizada correctamente");
    } catch (error) {
      next(error);
    }
  }

  static async forgotPassword(req, res, next) {
    try {
      const { correo } = req.body;
      const result = await AuthService.forgotPassword(correo);
      return ApiResponse.success(
        res,
        result,
        "Se han enviado las instrucciones de recuperación a tu correo electrónico."
      );
    } catch (error) {
      next(error);
    }
  }

  static async resetPassword(req, res, next) {
    try {
      const { correo, codigo, nueva_contrasena } = req.body;
      const result = await AuthService.resetPassword(correo, codigo, nueva_contrasena);
      return ApiResponse.success(
        res,
        result,
        "Contraseña restablecida exitosamente."
      );
    } catch (error) {
      next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      const ip = req.ip || req.connection.remoteAddress;
      const userId = req.user ? req.user.id_usuario : null;
      await AuthService.logout(userId, ip);
      return ApiResponse.success(res, null, "Sesión cerrada exitosamente");
    } catch (error) {
      next(error);
    }
  }
  static async getInvitationInfo(req, res, next) {
    try {
      const { token } = req.params;
      const info = await AuthService.getInvitation(token);
      return ApiResponse.success(res, info, "Invitación válida");
    } catch (error) {
      next(error);
    }
  }

  static async activateAccount(req, res, next) {
    try {
      const { token } = req.params;
      const { contrasena } = req.body;
      const result = await AuthService.activateAccount(token, contrasena);
      return ApiResponse.success(res, result, "Cuenta activada exitosamente");
    } catch (error) {
      next(error);
    }
  }
}
