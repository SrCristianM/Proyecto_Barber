import crypto from "crypto";
import { UsersRepository } from "../models/users.model.js";
import { hashPassword } from "../utils/password.js";
import { ApiError } from "../errors/apiError.js";
import { EmailService } from "./email.service.js";
import { env } from "../config/env.js";

export class UsersService {
  static async getAllUsers(filters) {
    return await UsersRepository.findAll(filters);
  }

  static async getUserById(id) {
    const user = await UsersRepository.findById(id);
    if (!user) {
      throw ApiError.notFound("Usuario no encontrado");
    }
    return user;
  }

  static async createUser(userData) {
    const existing = await UsersRepository.findByEmail(userData.correo);
    if (existing) {
      throw ApiError.conflict("Ya existe un usuario con este correo electrónico.");
    }

    if (userData.documento) {
      const existingDoc = await UsersRepository.findByDocumento(userData.documento);
      if (existingDoc) {
        throw ApiError.conflict("Ya existe un usuario registrado con este documento de identidad.");
      }
    }

    // Flujo de Invitación por Correo:
    // Generar token criptográfico único con expiración de 48 horas
    const invitationToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 48 * 3600 * 1000);

    // Contraseña temporal inaccesible por privacidad
    const randomSecret = crypto.randomBytes(24).toString("hex") + "Barber2026*";
    const hashedPassword = await hashPassword(randomSecret);

    const newId = await UsersRepository.create({
      ...userData,
      contrasena: hashedPassword,
      token_invitacion: invitationToken,
      fecha_expiracion_invitacion: expiresAt,
      cuenta_activada: 0,
      estado: 1
    });

    const createdUser = await UsersRepository.findById(newId);

    // Despacho del correo de invitación
    const activationUrl = `${env.FRONTEND_URL}/activar-cuenta/${invitationToken}`;
    const emailResult = await EmailService.sendAccountInvitationEmail({
      to: createdUser.correo,
      name: `${createdUser.nombre} ${createdUser.apellido}`,
      roleName: createdUser.rol,
      token: invitationToken,
      expiresHours: 48,
      activationUrl
    });

    return {
      ...createdUser,
      token_invitacion: invitationToken,
      activationUrl,
      previewUrl: emailResult?.previewUrl || null
    };
  }

  static async resendInvitation(id) {
    const user = await UsersRepository.findById(id);
    if (!user) {
      throw ApiError.notFound("Usuario no encontrado");
    }

    if (user.cuenta_activada === 1 && !user.token_invitacion) {
      throw ApiError.badRequest("Esta cuenta ya ha sido activada y tiene una contraseña establecida.");
    }

    const invitationToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 48 * 3600 * 1000);

    await UsersRepository.updateInvitation(id, invitationToken, expiresAt);

    const activationUrl = `${env.FRONTEND_URL}/activar-cuenta/${invitationToken}`;
    const emailResult = await EmailService.sendAccountInvitationEmail({
      to: user.correo,
      name: `${user.nombre} ${user.apellido}`,
      roleName: user.rol,
      token: invitationToken,
      expiresHours: 48,
      activationUrl
    });

    return {
      id_usuario: Number(id),
      correo: user.correo,
      token_invitacion: invitationToken,
      activationUrl,
      previewUrl: emailResult?.previewUrl || null,
      message: `Invitación reenviada exitosamente a ${user.correo}`
    };
  }

  static async updateUser(id, userData) {
    const user = await UsersRepository.findById(id);
    if (!user) {
      throw ApiError.notFound("Usuario no encontrado");
    }

    if (userData.correo && userData.correo.toLowerCase() !== user.correo.toLowerCase()) {
      const existing = await UsersRepository.findByEmail(userData.correo);
      if (existing) {
        throw ApiError.conflict("El correo electrónico ya está en uso por otro usuario.");
      }
    }

    if (userData.documento && userData.documento !== user.documento) {
      const existingDoc = await UsersRepository.findByDocumento(userData.documento);
      if (existingDoc && existingDoc.id_usuario !== Number(id)) {
        throw ApiError.conflict("El documento de identidad ya está en uso por otro usuario.");
      }
    }

    const dataToUpdate = { ...userData };
    if (userData.contrasena) {
      dataToUpdate.contrasena = await hashPassword(userData.contrasena);
    }

    await UsersRepository.update(id, dataToUpdate);
    return await UsersRepository.findById(id);
  }

  static async toggleStatus(id, explicitStatus) {
    const user = await UsersRepository.findById(id);
    if (!user) {
      throw ApiError.notFound("Usuario no encontrado");
    }
    const newStatus = await UsersRepository.toggleStatus(id, explicitStatus);
    return { id_usuario: Number(id), estado: newStatus };
  }

  static async deleteUser(id, { cascade = false, preserveHistory = false, currentUserId = null } = {}) {
    const user = await UsersRepository.findById(id);
    if (!user) {
      throw ApiError.notFound("Usuario no encontrado");
    }

    if (currentUserId && Number(currentUserId) === Number(id)) {
      throw ApiError.badRequest("No puedes eliminar tu propia cuenta de usuario en sesión activa.");
    }

    // Proteger al único administrador activo
    if (Number(user.id_rol) === 1) {
      const allUsers = await UsersRepository.findAll();
      const activeAdmins = allUsers.filter((u) => Number(u.id_rol) === 1 && Number(u.estado) === 1 && !u.eliminado);
      if (activeAdmins.length <= 1 && user.estado === 1) {
        throw ApiError.badRequest("No es posible eliminar al único Administrador activo del sistema.");
      }
    }

    // Modo 1: Retiro de cuenta preservando historial (Archivar cuenta y proteger contabilidad)
    if (preserveHistory) {
      await UsersRepository.archive(id);
      return { id_usuario: Number(id), deleted: false, archived: true, preserveHistory: true };
    }

    // Modo 2: Eliminación en cascada forzada (Borrado total para pruebas/basura)
    if (cascade) {
      await UsersRepository.forceDeleteCascade(id);
      return { id_usuario: Number(id), deleted: true, cascade: true };
    }

    // Modo 3: Eliminación estándar -> Si tiene historial, advertir con 409 Conflict
    const references = await UsersRepository.getUserReferences(id);
    if (references && references.length > 0) {
      throw ApiError.conflict(
        `No se puede eliminar permanentemente a "${user.nombre} ${user.apellido}" porque cuenta con registros históricos asociados (${references.join(", ")}). Para revocar su acceso sin corromper la contabilidad ni las estadísticas, te sugerimos Desactivar o Retirar la cuenta preservando el historial.`,
        "USER_HAS_REFERENCES",
        {
          id_usuario: Number(id),
          nombre: `${user.nombre} ${user.apellido}`,
          references,
          canDeactivate: user.estado === 1
        }
      );
    }

    await UsersRepository.delete(id);
    return { id_usuario: Number(id), deleted: true, cascade: false };
  }
}
