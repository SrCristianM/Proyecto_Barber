import { useState, useEffect } from "react";
import { Calendar as CalendarIcon, Clock, CheckSquare, Square, Copy } from "lucide-react";
import Modal from "../../shared/components/Modal";
import FormFieldError from "../../shared/components/FormFieldError";
import SearchableSelect from "../../shared/components/SearchableSelect";
import { daysOfWeek, barbers as defaultBarbers } from "../hooks/useSchedules";
import { validateScheduleForm } from "../validations/scheduleValidation";

export default function ScheduleFormModal({
  mode,
  formData,
  setFormData,
  barbers = defaultBarbers,
  onSubmit,
  onClose,
  toggleDay
}) {
  const isCreate = mode === "create";
  const [errors, setErrors] = useState({});

  const barberList = barbers && barbers.length > 0 ? barbers : defaultBarbers;

  // Inicializar y sincronizar estado individual por cada día de la semana
  const initConfigs = (data) => {
    const initial = {};
    const defaultStart = data.hora_inicio ? String(data.hora_inicio).substring(0, 5) : "08:00";
    const defaultEnd = data.hora_fin ? String(data.hora_fin).substring(0, 5) : "18:00";
    const activeDays = (Array.isArray(data.dias_semana) && data.dias_semana.length > 0)
      ? data.dias_semana
      : (data.dia_semana ? [data.dia_semana] : []);

    daysOfWeek.forEach((day) => {
      const existingInForm = Array.isArray(data.horarios_dias)
        ? data.horarios_dias.find((h) => h.dia_semana?.toLowerCase() === day.toLowerCase())
        : null;

      initial[day] = {
        activo: existingInForm ? true : activeDays.some((ad) => ad?.toLowerCase() === day.toLowerCase()),
        hora_inicio: existingInForm ? existingInForm.hora_inicio.substring(0, 5) : defaultStart,
        hora_fin: existingInForm ? existingInForm.hora_fin.substring(0, 5) : defaultEnd
      };
    });
    return initial;
  };

  const [dayConfigs, setDayConfigs] = useState(() => initConfigs(formData));

  useEffect(() => {
    setDayConfigs(initConfigs(formData));
  }, [formData.id_barbero, formData.dia_semana, JSON.stringify(formData.dias_semana), JSON.stringify(formData.horarios_dias)]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleToggleDayActive = (day) => {
    setDayConfigs((prev) => {
      const next = {
        ...prev,
        [day]: {
          ...prev[day],
          activo: !prev[day].activo
        }
      };
      return next;
    });
    if (errors.dias_semana) {
      setErrors((prev) => ({ ...prev, dias_semana: null }));
    }
  };

  const handleDayTimeChange = (day, field, value) => {
    setDayConfigs((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  const handleSelectDaysPreset = (preset) => {
    setDayConfigs((prev) => {
      const next = { ...prev };
      daysOfWeek.forEach((d) => {
        const clean = d.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        if (preset === "all") {
          next[d] = { ...next[d], activo: true };
        } else if (preset === "weekdays") {
          next[d] = { ...next[d], activo: ["lunes", "martes", "miercoles", "jueves", "viernes"].includes(clean) };
        } else if (preset === "mon-sat") {
          next[d] = { ...next[d], activo: clean !== "domingo" };
        } else if (preset === "clear") {
          next[d] = { ...next[d], activo: false };
        }
      });
      return next;
    });
    if (errors.dias_semana) {
      setErrors((prev) => ({ ...prev, dias_semana: null }));
    }
  };

  const handleReplicateFirstHours = () => {
    const firstActiveDay = daysOfWeek.find((d) => dayConfigs[d]?.activo);
    if (!firstActiveDay) return;
    const { hora_inicio, hora_fin } = dayConfigs[firstActiveDay];
    setDayConfigs((prev) => {
      const next = { ...prev };
      daysOfWeek.forEach((d) => {
        if (next[d].activo) {
          next[d] = { ...next[d], hora_inicio, hora_fin };
        }
      });
      return next;
    });
  };

  const barberOptions = barberList.map((b) => ({
    value: b.id_barbero,
    label: `${b.nombre} ${b.apellido || ""}`.trim()
  }));

  const handleSubmit = (e) => {
    e.preventDefault();

    // Construir lista de horarios por día activo
    const activeDaysList = [];
    const horariosDiasList = [];

    daysOfWeek.forEach((day) => {
      const cfg = dayConfigs[day];
      if (cfg && cfg.activo) {
        activeDaysList.push(day);
        horariosDiasList.push({
          dia_semana: day,
          hora_inicio: cfg.hora_inicio,
          hora_fin: cfg.hora_fin
        });
      }
    });

    const firstHour = horariosDiasList[0] || { hora_inicio: "08:00", hora_fin: "18:00" };

    const submissionData = {
      ...formData,
      dias_semana: activeDaysList,
      horarios_dias: horariosDiasList,
      hora_inicio: firstHour.hora_inicio,
      hora_fin: firstHour.hora_fin
    };

    const result = validateScheduleForm(submissionData);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setFormData(submissionData);
    onSubmit(submissionData);
  };

  const activeDaysCount = Object.values(dayConfigs).filter((c) => c.activo).length;

  return (
    <Modal
      title={isCreate ? "Asignar Horario Semanal Individual" : "Editar Horario Semanal"}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Selección de Barbero */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Barbero Asignado <span className="text-destructive">*</span>
          </label>
          <SearchableSelect
            value={formData.id_barbero || ""}
            onChange={(val) => handleChange("id_barbero", Number(val))}
            options={barberOptions}
            placeholder="Seleccionar barbero..."
            searchPlaceholder="Buscar barbero..."
            disabled={!isCreate}
            error={errors.id_barbero}
          />
          <FormFieldError error={errors.id_barbero} />
        </div>

        {/* Sección: Tabla Desplazable de Asignación por Día */}
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="block text-sm font-medium text-foreground">
                Días y Horarios Individuales <span className="text-destructive">*</span>
              </label>
              <p className="text-[11px] text-muted-foreground">
                Selecciona los días con el checkbox y asigna las horas de apertura y cierre para cada uno.
              </p>
            </div>

            {/* Accesos rápidos de selección */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleSelectDaysPreset("weekdays")}
                className="px-2 py-1 rounded-lg bg-secondary/50 hover:bg-secondary text-[10px] font-semibold text-foreground border border-border transition-colors cursor-pointer"
              >
                Lunes a Viernes
              </button>
              <button
                type="button"
                onClick={() => handleSelectDaysPreset("mon-sat")}
                className="px-2 py-1 rounded-lg bg-secondary/50 hover:bg-secondary text-[10px] font-semibold text-foreground border border-border transition-colors cursor-pointer"
              >
                L - Sábado
              </button>
              <button
                type="button"
                onClick={() => handleSelectDaysPreset("all")}
                className="px-2 py-1 rounded-lg bg-secondary/50 hover:bg-secondary text-[10px] font-semibold text-foreground border border-border transition-colors cursor-pointer"
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => handleSelectDaysPreset("clear")}
                className="px-2 py-1 rounded-lg hover:bg-destructive/10 text-[10px] font-semibold text-destructive transition-colors cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          </div>

          {/* Tabla desplazable de días */}
          <div className="border border-border rounded-2xl overflow-hidden bg-card shadow-xs">
            <div className="bg-muted/40 px-3.5 py-2 border-b border-border flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              <span>Día ({activeDaysCount} seleccionados)</span>
              <div className="flex items-center gap-14 sm:gap-16 pr-3">
                <span>Apertura</span>
                <span>Cierre</span>
              </div>
            </div>

            <div className="max-h-80 sm:max-h-96 overflow-y-auto divide-y divide-border/60">
              {daysOfWeek.map((day) => {
                const config = dayConfigs[day] || { activo: false, hora_inicio: "08:00", hora_fin: "18:00" };
                return (
                  <div
                    key={day}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      config.activo ? "bg-primary/5" : "opacity-60 hover:opacity-80"
                    }`}
                  >
                    {/* Checkbox y Día a la izquierda */}
                    <label className="flex items-center gap-2.5 cursor-pointer select-none min-w-[120px]">
                      <input
                        type="checkbox"
                        checked={config.activo}
                        onChange={() => handleToggleDayActive(day)}
                        className="rounded text-primary border-input focus:ring-primary h-4 w-4 cursor-pointer"
                      />
                      <span className={`text-xs sm:text-sm font-semibold ${config.activo ? "text-primary" : "text-foreground"}`}>
                        {day}
                      </span>
                    </label>

                    {/* Horas a la derecha */}
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        disabled={!config.activo}
                        value={config.hora_inicio}
                        onChange={(e) => handleDayTimeChange(day, "hora_inicio", e.target.value)}
                        className="px-2.5 py-1.5 bg-input-background border border-input rounded-xl text-xs font-medium text-foreground focus:ring-2 focus:ring-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      />
                      <span className="text-muted-foreground text-xs font-bold px-0.5">a</span>
                      <input
                        type="time"
                        disabled={!config.activo}
                        value={config.hora_fin}
                        onChange={(e) => handleDayTimeChange(day, "hora_fin", e.target.value)}
                        className="px-2.5 py-1.5 bg-input-background border border-input rounded-xl text-xs font-medium text-foreground focus:ring-2 focus:ring-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pie de tabla con acción rápida para sincronizar horas */}
            {activeDaysCount > 1 && (
              <div className="bg-muted/20 px-3.5 py-2 border-t border-border flex items-center justify-between text-xs">
                <span className="text-[11px] text-muted-foreground">¿Mismo horario para todos los días activos?</span>
                <button
                  type="button"
                  onClick={handleReplicateFirstHours}
                  className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copiar primera hora a los demás</span>
                </button>
              </div>
            )}
          </div>
          <FormFieldError error={errors.dias_semana} />
        </div>

        {/* Rango de Fechas: Disponibilidad y Vigencia del Horario */}
        <div className="p-3.5 bg-secondary/20 border border-border/80 rounded-2xl space-y-2.5">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-primary" />
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
              Vigencia y Disponibilidad del Horario
            </h4>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Define el período de vigencia de este turno. Si es indefinido, puedes dejar los campos vacíos.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Fecha de inicio del horario
              </label>
              <input
                type="date"
                name="fecha_inicio"
                id="fecha_inicio"
                value={formData.fecha_inicio || ""}
                onChange={(e) => handleChange("fecha_inicio", e.target.value)}
                className="w-full px-3 py-2 bg-input-background border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-foreground text-xs"
              />
              <FormFieldError error={errors.fecha_inicio} />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Fecha de fin del horario
              </label>
              <input
                type="date"
                name="fecha_fin"
                id="fecha_fin"
                value={formData.fecha_fin || ""}
                onChange={(e) => handleChange("fecha_fin", e.target.value)}
                className={`w-full px-3 py-2 bg-input-background border rounded-xl focus:outline-none text-foreground text-xs ${
                  errors.fecha_fin
                    ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                    : "border-input focus:ring-2 focus:ring-primary"
                }`}
              />
              <FormFieldError error={errors.fecha_fin} />
            </div>
          </div>
        </div>

        {/* Estado del Horario */}
        <div>
          <SearchableSelect
            label="Estado"
            value={formData.estado !== undefined ? formData.estado : 1}
            onChange={(val) => handleChange("estado", Number(val))}
            options={[
              { value: 1, label: "Activo (Horario operativo disponible)" },
              { value: 0, label: "Inactivo" }
            ]}
            searchable={false}
          />
        </div>

        <div className="flex gap-3 pt-3 border-t border-border">
          <button
            type="submit"
            className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity font-semibold text-sm shadow-xs cursor-pointer"
          >
            {isCreate ? "Asignar Horario Semanal" : "Guardar Cambios"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-background border border-border rounded-xl hover:bg-accent transition-colors text-foreground font-medium text-sm cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
