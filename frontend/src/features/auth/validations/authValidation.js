import {
  validateEmail,
  validatePassword,
  validatePasswordMatch,
  validateOnlyLetters,
  validatePhone,
  validateStringLength
} from "../../../shared/validations/commonValidators";
import { getDocumentRule } from "../../../shared/constants/documentTypes";

/**
 * Valida formulario de inicio de sesión.
 */
export function validateLoginForm(formData) {
  const errors = {};

  const emailErr = validateEmail(formData.correo, true);
  if (emailErr) errors.correo = emailErr;

  if (!formData.contrasena || formData.contrasena.trim() === "") {
    errors.contrasena = "La contraseña es obligatoria para iniciar sesión.";
  } else if (formData.contrasena.length < 8) {
    errors.contrasena = "La contraseña debe tener al menos 8 caracteres.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Valida formulario de registro de usuario/cliente.
 */
export function validateRegisterForm(formData) {
  const errors = {};

  // Nombre (Obligatorio, solo letras, máx 80)
  const nombreErr = validateOnlyLetters(formData.nombre, "El nombre", true);
  const nombreLenErr = validateStringLength(formData.nombre, 2, 80, "El nombre");
  if (nombreErr) errors.nombre = nombreErr;
  else if (nombreLenErr) errors.nombre = nombreLenErr;

  // Apellido (Obligatorio, solo letras, máx 80)
  const apellidoErr = validateOnlyLetters(formData.apellido, "El apellido", true);
  const apellidoLenErr = validateStringLength(formData.apellido, 2, 80, "El apellido");
  if (apellidoErr) errors.apellido = apellidoErr;
  else if (apellidoLenErr) errors.apellido = apellidoLenErr;

  // Correo (Obligatorio, formato válido, máx 120)
  const emailErr = validateEmail(formData.correo, true);
  if (emailErr) errors.correo = emailErr;

  // Tipo de Documento (Opcional o por defecto CC, si se proporciona debe ser válido)
  if (formData.tipo_documento && formData.tipo_documento.trim() !== "") {
    const validTypes = ["CC", "TI", "CE", "NIT", "PAS", "PEP", "DNI"];
    if (!validTypes.includes(formData.tipo_documento.trim().toUpperCase())) {
      errors.tipo_documento = "Selecciona un tipo de documento válido.";
    }
  }

  // Documento (Opcional, según reglas del tipo de documento seleccionado)
  if (formData.documento && formData.documento.trim() !== "") {
    const docClean = formData.documento.trim();
    const docRule = getDocumentRule(formData.tipo_documento);

    if (docRule.mode === "numeric" && !/^[0-9]+$/.test(docClean)) {
      errors.documento = `Para ${docRule.label} (${docRule.code}), solo se permiten números.`;
    } else if (docRule.mode === "alphanumeric" && !/^[a-zA-Z0-9]+$/.test(docClean)) {
      errors.documento = `Para ${docRule.label} (${docRule.code}), solo se permiten letras y números.`;
    } else if (docRule.mode === "alpha" && !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ]+$/.test(docClean)) {
      errors.documento = `Para ${docRule.label} (${docRule.code}), solo se permiten letras.`;
    } else if (docClean.length < docRule.minLength || docClean.length > docRule.maxLength) {
      errors.documento = `${docRule.label} debe tener entre ${docRule.minLength} y ${docRule.maxLength} caracteres.`;
    }
  }

  // Teléfono (Opcional, formato y longitud)
  if (formData.telefono && formData.telefono.trim() !== "") {
    const phoneErr = validatePhone(formData.telefono, false);
    if (phoneErr) errors.telefono = phoneErr;
  }

  // Contraseña (Obligatoria, seguridad)
  const passErr = validatePassword(formData.contrasena, true);
  if (passErr) errors.contrasena = passErr;

  // Confirmar Contraseña (Coincidencia exacta)
  const matchErr = validatePasswordMatch(formData.contrasena, formData.confirmarContrasena);
  if (matchErr) errors.confirmarContrasena = matchErr;

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Valida formulario de recuperación de contraseña (solicitud inicial de código).
 */
export function validateForgotPasswordForm(formData) {
  const errors = {};
  const emailErr = validateEmail(formData.correo, true);
  if (emailErr) errors.correo = emailErr;

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Valida formulario para confirmar restablecimiento de contraseña (código + nueva contraseña).
 */
export function validateResetPasswordForm(formData) {
  const errors = {};

  const codigo = (formData.codigo || "").trim();
  if (!codigo) {
    errors.codigo = "El código de verificación de 6 dígitos es obligatorio.";
  } else if (!/^\d{6}$/.test(codigo)) {
    errors.codigo = "El código debe tener exactamente 6 números.";
  }

  const passErr = validatePassword(formData.nuevaContrasena, true);
  if (passErr) {
    errors.nuevaContrasena = passErr;
  }

  const matchErr = validatePasswordMatch(formData.nuevaContrasena, formData.confirmarContrasena);
  if (matchErr) {
    errors.confirmarContrasena = matchErr;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

