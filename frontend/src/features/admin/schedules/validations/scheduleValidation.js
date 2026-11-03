import {
  isRequired,
  validateTimeRange,
  validateStringLength,
  validateFutureOrTodayDate
} from "../../../../shared/validations/commonValidators.js";

/**
 * Valida formulario de horarios semanales de barberos con soporte para horarios individuales por día.
 */
export function validateScheduleForm(formData) {
  const errors = {};

  // Barbero asignado
  if (!formData.id_barbero || Number(formData.id_barbero) <= 0) {
    errors.id_barbero = "Debes seleccionar un barbero asignado.";
  }

  // Días de atención
  const hasDays =
    (Array.isArray(formData.horarios_dias) && formData.horarios_dias.length > 0) ||
    (Array.isArray(formData.dias_semana) && formData.dias_semana.length > 0);

  if (!hasDays) {
    errors.dias_semana = "Debes seleccionar al menos un día de atención semanal activando su casilla.";
  }

  // Validación por día individual si viene horarios_dias
  if (Array.isArray(formData.horarios_dias) && formData.horarios_dias.length > 0) {
    for (const h of formData.horarios_dias) {
      if (!h.hora_inicio) {
        errors.dias_semana = `El día ${h.dia_semana} requiere una hora de apertura.`;
        break;
      }
      if (!h.hora_fin) {
        errors.dias_semana = `El día ${h.dia_semana} requiere una hora de cierre.`;
        break;
      }
      const timeErr = validateTimeRange(h.hora_inicio, h.hora_fin);
      if (timeErr) {
        errors.dias_semana = `En ${h.dia_semana}: ${timeErr}`;
        break;
      }
    }
  } else {
    // Horas globales
    if (!formData.hora_inicio) {
      errors.hora_inicio = "La hora de inicio es obligatoria.";
    }
    if (!formData.hora_fin) {
      errors.hora_fin = "La hora de fin es obligatoria.";
    }
    if (formData.hora_inicio && formData.hora_fin) {
      const timeErr = validateTimeRange(formData.hora_inicio, formData.hora_fin);
      if (timeErr) {
        errors.hora_fin = timeErr;
      }
    }
  }

  // Validación de Rango de Vigencia de Horario (fecha_inicio <= fecha_fin)
  if (formData.fecha_inicio && formData.fecha_fin) {
    if (formData.fecha_fin < formData.fecha_inicio) {
      errors.fecha_fin = "La fecha de fin no puede ser anterior a la fecha de inicio del horario.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function validateScheduleNoveltyForm(formData) {
  const errors = {};
  if (!formData.id_barbero) errors.id_barbero = "Selecciona un barbero.";
  if (!formData.tipo) errors.tipo = "Selecciona el tipo de novedad.";
  if (!formData.fecha) {
    errors.fecha = "Ingresa la fecha de la novedad.";
  } else {
    const dateErr = validateFutureOrTodayDate(formData.fecha, "La fecha de la novedad");
    if (dateErr) errors.fecha = dateErr;
  }
  if (formData.descripcion) {
    const descErr = validateStringLength(formData.descripcion, 5, 255, "La descripción");
    if (descErr) errors.descripcion = descErr;
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export const validateNoveltyForm = validateScheduleNoveltyForm;
