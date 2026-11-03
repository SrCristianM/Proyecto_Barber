/**
 * Tipos de documento de identidad y tipos de persona estandarizados.
 */
export const DOCUMENT_TYPES = [
  { value: "CC", label: "Cédula de Ciudadanía (CC)" },
  { value: "TI", label: "Tarjeta de Identidad (TI)" },
  { value: "CE", label: "Cédula de Extranjería (CE)" },
  { value: "NIT", label: "NIT (Tributario)" },
  { value: "PAS", label: "Pasaporte" },
  { value: "PEP", label: "Permiso Especial (PEP/PPT)" },
  { value: "DNI", label: "DNI / Otro" }
];

export const SUPPLIER_DOCUMENT_TYPES = [
  { value: "NIT", label: "NIT (Número Tributario)" },
  { value: "CC", label: "Cédula de Ciudadanía (CC)" },
  { value: "CE", label: "Cédula de Extranjería (CE)" },
  { value: "RUT", label: "RUT" },
  { value: "PAS", label: "Pasaporte" },
  { value: "DNI", label: "DNI / Otro" }
];

export const PERSON_TYPES = [
  { value: "Persona Jurídica", label: "Persona Jurídica (Empresa / Sociedad)" },
  { value: "Persona Natural", label: "Persona Natural (Individuo)" }
];

/**
 * Reglas de validación, formato y caracteres permitidos por tipo de documento.
 * - mode: 'numeric' (solo números) | 'alphanumeric' (letras y números) | 'alpha' (solo letras)
 */
export const DOCUMENT_TYPE_RULES = {
  CC: {
    code: "CC",
    label: "Cédula de Ciudadanía",
    mode: "numeric",
    badge: "Solo números",
    placeholder: "Ej. 1020304050",
    inputMode: "numeric",
    minLength: 6,
    maxLength: 10,
    allowedRegex: /^[0-9]*$/,
    keyRegex: /^[0-9]$/,
    errorMessage: "La Cédula de Ciudadanía solo debe contener números (entre 6 y 10 dígitos)."
  },
  TI: {
    code: "TI",
    label: "Tarjeta de Identidad",
    mode: "numeric",
    badge: "Solo números",
    placeholder: "Ej. 1002345678",
    inputMode: "numeric",
    minLength: 8,
    maxLength: 11,
    allowedRegex: /^[0-9]*$/,
    keyRegex: /^[0-9]$/,
    errorMessage: "La Tarjeta de Identidad solo debe contener números (entre 8 y 11 dígitos)."
  },
  NIT: {
    code: "NIT",
    label: "NIT",
    mode: "numeric",
    badge: "Solo números",
    placeholder: "Ej. 900123456",
    inputMode: "numeric",
    minLength: 8,
    maxLength: 15,
    allowedRegex: /^[0-9]*$/,
    keyRegex: /^[0-9]$/,
    errorMessage: "El NIT solo debe contener números (entre 8 y 15 dígitos)."
  },
  CE: {
    code: "CE",
    label: "Cédula de Extranjería",
    mode: "alphanumeric",
    badge: "Letras y números",
    placeholder: "Ej. CE123456",
    inputMode: "text",
    minLength: 5,
    maxLength: 15,
    allowedRegex: /^[a-zA-Z0-9]*$/,
    keyRegex: /^[a-zA-Z0-9]$/,
    errorMessage: "La Cédula de Extranjería solo debe contener letras y números (5-15 caracteres)."
  },
  PAS: {
    code: "PAS",
    label: "Pasaporte",
    mode: "alphanumeric",
    badge: "Letras y números",
    placeholder: "Ej. PA123456",
    inputMode: "text",
    minLength: 5,
    maxLength: 16,
    allowedRegex: /^[a-zA-Z0-9]*$/,
    keyRegex: /^[a-zA-Z0-9]$/,
    errorMessage: "El Pasaporte solo debe contener letras y números (5-16 caracteres)."
  },
  PEP: {
    code: "PEP",
    label: "Permiso Especial (PEP/PPT)",
    mode: "alphanumeric",
    badge: "Letras y números",
    placeholder: "Ej. PEP1234567",
    inputMode: "text",
    minLength: 5,
    maxLength: 16,
    allowedRegex: /^[a-zA-Z0-9]*$/,
    keyRegex: /^[a-zA-Z0-9]$/,
    errorMessage: "El PEP/PPT solo debe contener letras y números (5-16 caracteres)."
  },
  DNI: {
    code: "DNI",
    label: "DNI / Otro",
    mode: "alphanumeric",
    badge: "Letras y números",
    placeholder: "Ej. AB12345678",
    inputMode: "text",
    minLength: 5,
    maxLength: 20,
    allowedRegex: /^[a-zA-Z0-9]*$/,
    keyRegex: /^[a-zA-Z0-9]$/,
    errorMessage: "El documento debe contener únicamente letras y números (5-20 caracteres)."
  }
};

/**
 * Obtiene la regla correspondiente para un tipo de documento.
 */
export function getDocumentRule(tipo) {
  const normalized = (tipo || "CC").trim().toUpperCase();
  return DOCUMENT_TYPE_RULES[normalized] || DOCUMENT_TYPE_RULES.CC;
}

/**
 * Limpia y sanitiza el valor según el tipo de documento.
 */
export function sanitizeDocumentValue(val, tipo) {
  if (val === null || val === undefined) return "";
  const rule = getDocumentRule(tipo);
  let cleaned = String(val);

  if (rule.mode === "numeric") {
    cleaned = cleaned.replace(/\D/g, "");
  } else if (rule.mode === "alpha") {
    cleaned = cleaned.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, "");
  } else {
    // Alphanumeric
    cleaned = cleaned.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  }

  return cleaned.slice(0, rule.maxLength);
}

/**
 * Valida si un evento de teclado (onKeyDown) debe ser permitido según el tipo de documento.
 */
export function isAllowedDocumentKey(e, tipo) {
  const allowedControlKeys = [
    "Backspace",
    "Delete",
    "Tab",
    "Escape",
    "Enter",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End"
  ];

  if (allowedControlKeys.includes(e.key) || e.ctrlKey || e.metaKey || e.altKey) {
    return true;
  }

  const rule = getDocumentRule(tipo);
  return rule.keyRegex.test(e.key);
}
