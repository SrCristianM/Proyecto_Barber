import { useState, useMemo } from "react";
import { Calendar as CalendarIcon, Clock, Scissors, UserCheck, AlertCircle, AlertTriangle } from "lucide-react";
import Modal from "../../shared/components/Modal";
import DateRangePicker from "../../shared/components/DateRangePicker";
import FormFieldError from "../../shared/components/FormFieldError";
import SearchableSelect from "../../shared/components/SearchableSelect";
import MultiSelectSearchable from "../../shared/components/MultiSelectSearchable";
import { ESTADOS_CITA } from "../../../../shared/types/database";
import { validateAppointmentForm } from "../validations/appointmentValidation";
import { usePermissions } from "../../../auth/hooks/usePermissions";
import { getLocalDateString, parseLocalDate } from "../../../../shared/utils/dateUtils";

const QUICK_TIME_SLOTS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00"
];

function normalizeText(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export default function AppointmentFormModal({
  mode,
  formData,
  setFormData,
  onSubmit,
  onClose,
  clients = [],
  barbers = [],
  services = [],
  packages = [],
  appointments = [],
  selectedAppointmentId = null,
  schedules = [],
  novelties = []
}) {
  const isCreate = mode === "create";
  const [errors, setErrors] = useState({});
  const { hasPermission } = usePermissions();
  const canCancelAppointment = hasPermission("citas", "cancelar");

  // Información del día de la semana para la fecha seleccionada
  const dayInfo = useMemo(() => {
    if (!formData.fecha) return { dayName: "", displayDayName: "" };
    const [y, m, d] = formData.fecha.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d, 12, 0, 0);
    const DAYS = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"];
    const DAYS_DISPLAY = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
    const idx = dateObj.getDay();
    return { dayName: DAYS[idx], displayDayName: DAYS_DISPLAY[idx] };
  }, [formData.fecha]);

  // Novedad aprobada en la fecha para este barbero
  const barberNovelty = useMemo(() => {
    if (!formData.id_barbero || !formData.fecha || !novelties.length) return null;
    return novelties.find(
      (n) =>
        Number(n.id_barbero) === Number(formData.id_barbero) &&
        n.fecha === formData.fecha &&
        (n.estado === "Aprobado" || n.estado === "Aprobada")
    ) || null;
  }, [formData.id_barbero, formData.fecha, novelties]);

  // Horario del barbero para este día de la semana
  const barberSchedule = useMemo(() => {
    if (!formData.id_barbero || !dayInfo.dayName || !schedules.length) return null;
    const targetDay = normalizeText(dayInfo.dayName);
    return schedules.find((s) => {
      if (Number(s.id_barbero) !== Number(formData.id_barbero)) return false;
      if (Number(s.estado) === 0) return false;
      if (s.dia_semana && normalizeText(s.dia_semana) === targetDay) return true;
      if (Array.isArray(s.dias_semana) && s.dias_semana.some((sd) => normalizeText(sd) === targetDay)) return true;
      return false;
    }) || null;
  }, [formData.id_barbero, dayInfo.dayName, schedules]);

  const barberHasConfiguredSchedules = useMemo(() => {
    if (!formData.id_barbero || !schedules.length) return false;
    return schedules.some((s) => Number(s.id_barbero) === Number(formData.id_barbero));
  }, [formData.id_barbero, schedules]);

  // Cálculo de horarios ocupados para el barbero y fecha seleccionados
  const occupiedSlots = useMemo(() => {
    if (!formData.id_barbero || !formData.fecha) return new Set();
    const set = new Set();
    (appointments || []).forEach((a) => {
      if (
        Number(a.id_barbero) === Number(formData.id_barbero) &&
        a.fecha === formData.fecha &&
        !["Cancelada", "Cancelada por Cliente"].includes(a.estado) &&
        (!selectedAppointmentId || Number(a.id_cita) !== Number(selectedAppointmentId))
      ) {
        const timeStr = a.hora ? a.hora.substring(0, 5) : "";
        if (timeStr) {
          set.add(timeStr);
          const duration = Number(a.duracion_minutos || a.duracion || 30);
          if (duration > 30) {
            const [h, m] = timeStr.split(":").map(Number);
            let currentM = h * 60 + m + 30;
            const endM = h * 60 + m + duration;
            while (currentM < endM) {
              const nextH = Math.floor(currentM / 60).toString().padStart(2, "0");
              const nextMin = (currentM % 60).toString().padStart(2, "0");
              set.add(`${nextH}:${nextMin}`);
              currentM += 30;
            }
          }
        }
      }
    });
    return set;
  }, [formData.id_barbero, formData.fecha, appointments, selectedAppointmentId]);

  // Lista de slots a mostrar, garantizando orden y la inclusión del horario seleccionado
  const displayTimeSlots = useMemo(() => {
    const slotsSet = new Set(QUICK_TIME_SLOTS);
    if (formData.hora) {
      const h = String(formData.hora).substring(0, 5);
      if (h && /^\d{2}:\d{2}$/.test(h)) {
        slotsSet.add(h);
      }
    }
    return Array.from(slotsSet).sort();
  }, [formData.hora]);

  const serviceOptions = (services || []).map((s) => ({
    value: `svc-${s.id_servicio}`,
    label: `${s.nombre} — $${Number(s.precio).toLocaleString("es-CO")} (${s.duracion_minutos} min)`,
    category: "Servicios Individuales",
    price: Number(s.precio) || 0,
    duration: Number(s.duracion_minutos) || 0,
    nombre: s.nombre
  }));

  const defaultPackages = [
    { id_paquete: 1, nombre: "Paquete Básico (Corte + Afeitado)", descuento_porcentaje: 10, precio: 31500, duracion_minutos: 65 },
    { id_paquete: 2, nombre: "Paquete Premium (Corte + Barba + Color)", descuento_porcentaje: 20, precio: 44000, duracion_minutos: 105 },
    { id_paquete: 3, nombre: "Paquete Especial (Corte Clásico + Barba)", descuento_porcentaje: 15, precio: 34000, duracion_minutos: 75 }
  ];

  const actualPackages = packages && packages.length > 0 ? packages : defaultPackages;

  const packageOptions = actualPackages.map((p) => ({
    value: `pkg-${p.id_paquete}`,
    label: `${p.nombre} — ${p.descuento_porcentaje}% DCTO ($${Number(p.precio || 30000).toLocaleString("es-CO")})`,
    category: "Paquetes de Servicios",
    price: Number(p.precio || 30000),
    duration: Number(p.duracion_minutos || 60),
    nombre: p.nombre
  }));

  const catalogOptions = [...serviceOptions, ...packageOptions];

  // Identificar selección actual
  const selectedValues = formData.servicios_seleccionados !== undefined
    ? (Array.isArray(formData.servicios_seleccionados) ? formData.servicios_seleccionados : [])
    : formData.id_servicio
      ? [`svc-${formData.id_servicio}`]
      : [];

  const selectedItems = catalogOptions.filter((item) => selectedValues.includes(item.value));
  const totalPrice = selectedItems.reduce((acc, curr) => acc + (curr.price || 0), 0);
  const totalDuration = selectedItems.reduce((acc, curr) => acc + (curr.duration || 0), 0);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (field === "hora") {
      const requestedTime = String(value || "").substring(0, 5);
      if (occupiedSlots.has(requestedTime)) {
        setErrors((prev) => ({
          ...prev,
          hora: `El horario ${requestedTime} ya se encuentra ocupado para este barbero.`
        }));
        return;
      }
    }

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleServicesChange = (newValues) => {
    let firstServiceId = "";
    for (const val of newValues) {
      if (String(val).startsWith("svc-")) {
        firstServiceId = Number(String(val).replace("svc-", ""));
        break;
      }
    }
    if (!firstServiceId && newValues.length > 0) {
      firstServiceId = 1;
    }

    const items = catalogOptions.filter((item) => newValues.includes(item.value));
    const calcPrice = items.reduce((acc, curr) => acc + (curr.price || 0), 0);
    const calcDuration = items.reduce((acc, curr) => acc + (curr.duration || 0), 0);

    setFormData((prev) => ({
      ...prev,
      servicios_seleccionados: newValues,
      id_servicio: firstServiceId,
      precio: calcPrice,
      duracion_minutos: calcDuration
    }));

    if (errors.servicios || errors.id_servicio) {
      setErrors((prev) => ({ ...prev, servicios: null, id_servicio: null }));
    }
  };

  // Manejo de la fecha seleccionada en el componente de Calendario
  const selectedDateObj = formData.fecha ? parseLocalDate(formData.fecha) : new Date();

  const handleCalendarDateChange = (date) => {
    if (!date) return;
    handleChange("fecha", getLocalDateString(date));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateAppointmentForm(
      formData,
      isCreate,
      appointments,
      selectedAppointmentId,
      schedules,
      novelties
    );
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit();
  };

  return (
    <Modal
      title={isCreate ? "Agendar Nueva Cita" : "Editar Cita"}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Fila 1: Cliente y Barbero */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Cliente */}
          <div>
            <SearchableSelect
              label="Cliente"
              required
              options={clients.map((c) => ({
                value: c.id_cliente,
                label: `${c.nombre} ${c.apellido || ""}${c.documento ? ` (Doc: ${c.documento})` : ""}`.trim()
              }))}
              value={formData.id_cliente}
              onChange={(val) => handleChange("id_cliente", val)}
              placeholder="Buscar o seleccionar cliente..."
              error={errors.id_cliente}
            />
          </div>

          {/* Barbero */}
          <div>
            <SearchableSelect
              label="Barbero / Profesional"
              required
              options={barbers.map((b) => ({
                value: b.id_barbero,
                label: `${b.nombre} ${b.apellido || ""}${b.documento ? ` (Doc: ${b.documento})` : ""}`.trim()
              }))}
              value={formData.id_barbero}
              onChange={(val) => handleChange("id_barbero", val)}
              placeholder="Buscar o seleccionar barbero..."
              error={errors.id_barbero}
            />
          </div>
        </div>

        {/* Fila 2: Servicios y Paquetes MultiSelect */}
        <div>
          <MultiSelectSearchable
            label="Servicios y Paquetes de Barbería"
            required
            options={catalogOptions}
            value={selectedValues}
            selectedValues={selectedValues}
            onChange={handleServicesChange}
            placeholder="Buscar cortes, barbas, afeitados o paquetes promocionales..."
            groupByCategory={true}
            error={errors.servicios || errors.id_servicio}
          />
        </div>

        {/* Alerta de Novedad o Día no laboral del barbero */}
        {barberNovelty && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-start gap-2.5 text-xs font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Novedad registrada para el barbero:</p>
              <p className="opacity-90">
                Cuenta con un permiso o ausencia autorizada ({barberNovelty.tipo || "Permiso"}) el día {formData.fecha}.
              </p>
            </div>
          </div>
        )}

        {barberHasConfiguredSchedules && !barberSchedule && !barberNovelty && formData.fecha && (
          <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive flex items-start gap-2.5 text-xs font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Barbero fuera de jornada:</p>
              <p className="opacity-90">
                El profesional seleccionado no tiene turno programado los días {dayInfo.displayDayName}. Por favor elige otro día.
              </p>
            </div>
          </div>
        )}

        {/* Fila 3: Selección Visual de Fecha con Calendario y Horas */}
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 bg-secondary/20 border rounded-2xl transition-all ${
          errors.fecha || errors.hora ? "border-destructive/60 ring-1 ring-destructive/20" : "border-border/70"
        }`}>
          {/* Calendario visual interactivo */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-2">
              <CalendarIcon className="h-4 w-4 text-primary" />
              <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                Selecciona la Fecha en el Calendario <span className="text-destructive">*</span>
              </span>
            </div>
            <DateRangePicker
              singleMode={true}
              value={selectedDateObj}
              onChange={handleCalendarDateChange}
            />
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>Fecha seleccionada:</span>
              <span className="font-semibold text-foreground bg-card px-2.5 py-1 rounded-md border border-border">
                {formData.fecha || "Sin fecha seleccionada"}
              </span>
            </div>
            <FormFieldError error={errors.fecha} />
          </div>

          {/* Selector de Horarios */}
          <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-border/70 pt-4 lg:pt-0 lg:pl-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Horario Disponible <span className="text-destructive">*</span>
                </span>
              </div>
              <label className="block text-xs text-muted-foreground mb-1.5">
                Elige un turno o ingresa la hora exacta:
              </label>

              {/* Leyenda de slots */}
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-primary inline-block"></span> Elegido
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-border inline-block"></span> Libre
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-destructive inline-block"></span> Ocupado
                </span>
              </div>

              {/* Grid de turnos rápidos */}
              <div className="grid grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-1 mb-3">
                {displayTimeSlots.map((slot) => {
                  const isOccupied = occupiedSlots.has(slot);
                  const isSelected = formData.hora?.startsWith(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isOccupied}
                      onClick={() => !isOccupied && handleChange("hora", slot)}
                      title={isOccupied ? `Horario ${slot} ya ocupado para este barbero` : `Turno ${slot}`}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all border flex items-center justify-between ${
                        isOccupied
                          ? "bg-destructive/10 text-destructive/70 border-destructive/30 cursor-not-allowed line-through opacity-75 shadow-none"
                          : isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-xs cursor-pointer"
                          : "bg-card border-border text-foreground hover:bg-accent hover:border-primary/40 cursor-pointer"
                      }`}
                    >
                      <span>{slot}</span>
                      {isOccupied && (
                        <span className="text-[8px] font-black uppercase text-destructive no-underline ml-0.5">
                          Ocupado
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Input manual de hora */}
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Hora personalizada <span className="text-destructive">*</span>
                </label>
                <input
                  type="time"
                  name="hora"
                  id="hora"
                  value={formData.hora}
                  onChange={(e) => handleChange("hora", e.target.value)}
                  className={`w-full px-3 py-2 bg-input-background border rounded-xl focus:outline-none text-foreground text-xs text-center font-bold transition-all ${
                    errors.hora
                      ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                      : "border-input focus:ring-2 focus:ring-primary"
                  }`}
                />
                <FormFieldError error={errors.hora} />
              </div>
            </div>

            {/* Resumen de servicio y precio */}
            {selectedItems.length > 0 && (
              <div className="mt-3 p-3 bg-card border border-border/80 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Total a pagar ({selectedItems.length} {selectedItems.length === 1 ? "ítem" : "ítems"})
                  </span>
                  <span className="text-xs font-medium text-foreground">
                    Duración aprox: ~{totalDuration} min
                  </span>
                </div>
                <span className="text-base font-extrabold text-primary">
                  ${Number(totalPrice).toLocaleString("es-CO")}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Estado de la Cita */}
        {!isCreate ? (
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Estado de la Cita</label>
            <div className="flex flex-wrap gap-2">
              {ESTADOS_CITA.filter((estado) => !["Cancelada", "Cancelada por Cliente"].includes(estado) || canCancelAppointment || formData.estado === estado).map((estado) => (
                <label
                  key={estado}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border cursor-pointer transition-all text-xs font-medium ${
                    formData.estado === estado
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-input-background border-input text-foreground hover:border-primary/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="estado"
                    id={`estado_${estado}`}
                    value={estado}
                    checked={formData.estado === estado}
                    onChange={() => handleChange("estado", estado)}
                    className="sr-only"
                  />
                  {estado}
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between p-3.5 bg-secondary/30 rounded-xl border border-border/60">
            <span className="text-xs font-medium text-muted-foreground">Estado inicial asignado:</span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              ● Programada (Automático)
            </span>
          </div>
        )}

        <div className="flex gap-3 pt-3 border-t border-border">
          <button
            type="submit"
            className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity font-semibold text-sm shadow-xs cursor-pointer"
          >
            {isCreate ? "Agendar Cita en Calendario" : "Guardar Cambios"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 bg-background border border-border rounded-xl hover:bg-accent transition-colors text-foreground font-medium text-sm cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
