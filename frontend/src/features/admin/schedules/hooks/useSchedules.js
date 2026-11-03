import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { DIAS_SEMANA } from "../../../../shared/types/database";
import { exportToStyledExcel } from "../../../../shared/utils/excelExporter";
import {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  toggleScheduleStatus
} from "../services/schedulesService";
import { getBarbers } from "../../barbers/services/barbersService";
import { notifyDataChange, useDataSync, SYNC_ENTITIES } from "../../../../shared/services/dataSyncService";

let liveBarbers = [
  { id_barbero: 1, nombre: "Carlos Rodríguez" }
];

export const barbers = new Proxy([], {
  get(target, prop) {
    if (prop === "length") return liveBarbers.length;
    if (prop === Symbol.iterator) return liveBarbers[Symbol.iterator].bind(liveBarbers);
    if (typeof prop === "string" && !isNaN(prop)) return liveBarbers[prop];
    const val = liveBarbers[prop];
    return typeof val === "function" ? val.bind(liveBarbers) : val;
  }
});

export const daysOfWeek = DIAS_SEMANA;

const emptyForm = {
  id_barbero: 1,
  dias_semana: ["Lunes"],
  hora_inicio: "09:00",
  hora_fin: "18:00",
  fecha_inicio: null,
  fecha_fin: null
};

export function useSchedules() {
  const [schedules, setSchedules] = useState([]);
  const [barbersList, setBarbersList] = useState(liveBarbers);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | '1' | '0'
  const [barberFilter, setBarberFilter] = useState("all"); // 'all' | id_barbero
  const [dayFilter, setDayFilter] = useState("all"); // 'all' | 'Lunes' ...
  const [sortField, setSortField] = useState("id_barbero");
  const [sortDir, setSortDir] = useState("asc");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [formData, setFormData] = useState(emptyForm);

  const fetchSchedulesList = useCallback(async () => {
    try {
      const data = await getSchedules();
      if (Array.isArray(data)) {
        const formatted = data.map((s) => ({
          ...s,
          dias_semana: Array.isArray(s.dias_semana) && s.dias_semana.length > 0
            ? s.dias_semana
            : (s.dia_semana ? [s.dia_semana] : [])
        }));
        setSchedules(formatted);
        try { localStorage.setItem("barber_schedules_db", JSON.stringify(formatted)); } catch (_) {}
      }
    } catch (err) {
      console.warn("[Schedules] Usando horarios locales por fallback:", err.message);
      try {
        const raw = localStorage.getItem("barber_schedules_db");
        if (raw) setSchedules(JSON.parse(raw));
      } catch (_) {}
    }
  }, []);

  const fetchBarbersList = useCallback(async () => {
    try {
      const data = await getBarbers();
      if (Array.isArray(data) && data.length > 0) {
        const formatted = data.map((b) => ({
          id_barbero: b.id_barbero,
          nombre: `${b.nombre} ${b.apellido || ""}`.trim()
        }));
        liveBarbers = formatted;
        setBarbersList(formatted);
      }
    } catch (err) {
      console.warn("[Schedules] Usando barberos locales para horarios:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchSchedulesList();
    fetchBarbersList();
  }, [fetchSchedulesList, fetchBarbersList]);

  useDataSync([SYNC_ENTITIES.SCHEDULES], fetchSchedulesList);
  useDataSync([SYNC_ENTITIES.BARBERS, SYNC_ENTITIES.USERS], fetchBarbersList);

  const getBarberName = (id_barbero) => {
    const b = barbersList.find((barber) => barber.id_barbero === Number(id_barbero));
    return b ? b.nombre : "Sin Barbero";
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const filteredSchedules = schedules
    .filter((schedule) => {
      const barberName = getBarberName(schedule.id_barbero);
      const diasList = Array.isArray(schedule.dias_semana) && schedule.dias_semana.length > 0
        ? schedule.dias_semana
        : (schedule.dia_semana ? [schedule.dia_semana] : []);
      const dias = diasList.join(", ");
      const search = searchTerm.toLowerCase().trim();

      const matchesSearch =
        search === "" ||
        barberName.toLowerCase().includes(search) ||
        dias.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "1" && schedule.estado === 1) ||
        (statusFilter === "0" && schedule.estado === 0);

      const matchesBarber =
        barberFilter === "all" || String(schedule.id_barbero) === String(barberFilter);

      const matchesDay =
        dayFilter === "all" || diasList.some((d) => d?.toLowerCase() === dayFilter?.toLowerCase());

      return matchesSearch && matchesStatus && matchesBarber && matchesDay;
    })
    .sort((a, b) => {
      const valA = (a[sortField] ?? "").toString().toLowerCase();
      const valB = (b[sortField] ?? "").toString().toLowerCase();
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

  const hasActiveFilters =
    searchTerm !== "" || statusFilter !== "all" || barberFilter !== "all" || dayFilter !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setBarberFilter("all");
    setDayFilter("all");
  };

  const totalPages = Math.ceil(filteredSchedules.length / itemsPerPage);
  const paginatedSchedules = filteredSchedules.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const resetForm = () => setFormData(emptyForm);

  const handleCreate = async (customData = null) => {
    const data = customData || formData;
    const dias = (Array.isArray(data.dias_semana) && data.dias_semana.length > 0)
      ? data.dias_semana
      : (data.horarios_dias || []).map((h) => h.dia_semana);

    if (dias.length === 0) {
      toast.error("Debes seleccionar al menos un día de la semana.");
      return;
    }

    const firstHour = (Array.isArray(data.horarios_dias) && data.horarios_dias[0]) || {
      hora_inicio: data.hora_inicio || "08:00",
      hora_fin: data.hora_fin || "18:00"
    };

    const rawHoraInicio = data.hora_inicio || firstHour.hora_inicio || "08:00";
    const rawHoraFin = data.hora_fin || firstHour.hora_fin || "18:00";

    const payload = {
      id_barbero: Number(data.id_barbero),
      dias_semana: dias,
      horarios_dias: Array.isArray(data.horarios_dias) && data.horarios_dias.length > 0 ? data.horarios_dias : undefined,
      hora_inicio: rawHoraInicio.length === 5 ? `${rawHoraInicio}:00` : rawHoraInicio,
      hora_fin: rawHoraFin.length === 5 ? `${rawHoraFin}:00` : rawHoraFin,
      fecha_inicio: data.fecha_inicio || null,
      fecha_fin: data.fecha_fin || null,
      estado: data.estado !== undefined ? Number(data.estado) : 1
    };

    try {
      const res = await createSchedule(payload);
      fetchSchedulesList();
      setShowCreateModal(false);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.SCHEDULES);
      toast.success("Horario asignado exitosamente.");
    } catch (err) {
      toast.error(err.message || "Error al crear el horario.");
    }
  };

  const handleEdit = async (customData = null) => {
    if (!selectedSchedule) return;
    const data = customData || formData;
    const dias = (Array.isArray(data.dias_semana) && data.dias_semana.length > 0)
      ? data.dias_semana
      : (data.horarios_dias || []).map((h) => h.dia_semana);

    const firstHour = (Array.isArray(data.horarios_dias) && data.horarios_dias[0]) || {
      hora_inicio: data.hora_inicio || selectedSchedule.hora_inicio || "08:00",
      hora_fin: data.hora_fin || selectedSchedule.hora_fin || "18:00"
    };

    const rawHoraInicio = data.hora_inicio || firstHour.hora_inicio || "08:00";
    const rawHoraFin = data.hora_fin || firstHour.hora_fin || "18:00";

    const payload = {
      id_barbero: Number(data.id_barbero || selectedSchedule.id_barbero),
      dia_semana: dias[0] || selectedSchedule.dia_semana,
      dias_semana: dias,
      horarios_dias: Array.isArray(data.horarios_dias) && data.horarios_dias.length > 0 ? data.horarios_dias : undefined,
      hora_inicio: rawHoraInicio.length === 5 ? `${rawHoraInicio}:00` : rawHoraInicio,
      hora_fin: rawHoraFin.length === 5 ? `${rawHoraFin}:00` : rawHoraFin,
      fecha_inicio: data.fecha_inicio || null,
      fecha_fin: data.fecha_fin || null,
      estado: data.estado !== undefined ? Number(data.estado) : selectedSchedule.estado
    };

    try {
      await updateSchedule(selectedSchedule.id_horario, payload);
      fetchSchedulesList();
      setShowEditModal(false);
      setSelectedSchedule(null);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.SCHEDULES);
      toast.success("Horario actualizado exitosamente.");
    } catch (err) {
      toast.error(err.message || "Error al actualizar el horario.");
    }
  };

  const handleDelete = async () => {
    if (!selectedSchedule) return;
    try {
      await deleteSchedule(selectedSchedule.id_horario);
      setSchedules((prev) => {
        const next = prev.filter((schedule) => schedule.id_horario !== selectedSchedule.id_horario);
        try { localStorage.setItem("barber_schedules_db", JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setShowDeleteModal(false);
      setSelectedSchedule(null);
      notifyDataChange(SYNC_ENTITIES.SCHEDULES, { id_horario: selectedSchedule.id_horario, deleted: true });
      toast.success("Horario eliminado con éxito.");
    } catch (err) {
      toast.error(err.message || "Error al eliminar el horario.");
    }
  };

  const toggleStatus = async (scheduleId) => {
    try {
      await toggleScheduleStatus(scheduleId);
      setSchedules((prev) => {
        const next = prev.map((schedule) =>
          schedule.id_horario === scheduleId ? { ...schedule, estado: schedule.estado === 1 ? 0 : 1 } : schedule
        );
        try { localStorage.setItem("barber_schedules_db", JSON.stringify(next)); } catch (_) {}
        return next;
      });
      notifyDataChange(SYNC_ENTITIES.SCHEDULES);
      toast.success("Estado de horario actualizado.");
    } catch (err) {
      toast.error(err.message || "Error al cambiar estado del horario.");
    }
  };

  const handleExport = () => {
    exportToStyledExcel({
      filename: "reporte_horarios",
      sheetName: "Horarios",
      title: "Programación y Asignación de Horarios Semanales",
      subtitle: "Turnos de atención y disponibilidad de barberos",
      columns: [
        { header: "ID", key: "id_horario", type: "number", width: 60, align: "center" },
        { header: "Barbero", key: "barberoNombre", width: 160 },
        { header: "Días de Atención", key: "diasTexto", width: 220 },
        { header: "Hora Inicio", key: "hora_inicio", width: 100, align: "center" },
        { header: "Hora Fin", key: "hora_fin", width: 100, align: "center" },
        { header: "Vigencia / Período", key: "vigenciaTexto", width: 180, align: "center" },
        { header: "Estado", key: "estadoLabel", type: "status", width: 90, align: "center" }
      ],
      data: filteredSchedules.map((s) => ({
        ...s,
        barberoNombre: getBarberName(s.id_barbero),
        diasTexto: (s.dias_semana || []).join(", "),
        vigenciaTexto: s.fecha_inicio || s.fecha_fin ? `${s.fecha_inicio || 'Inicio'} a ${s.fecha_fin || 'Indefinido'}` : "Permanente",
        estadoLabel: s.estado === 1 ? "Activo" : "Inactivo"
      }))
    });
  };

  const openEditModal = (schedule) => {
    setSelectedSchedule(schedule);
    const dias = (Array.isArray(schedule.dias_semana) && schedule.dias_semana.length > 0)
      ? schedule.dias_semana
      : (schedule.dia_semana ? [schedule.dia_semana] : []);

    setFormData({
      id_barbero: schedule.id_barbero,
      dias_semana: dias,
      horarios_dias: dias.map((d) => ({
        dia_semana: d,
        hora_inicio: schedule.hora_inicio ? String(schedule.hora_inicio).substring(0, 5) : "08:00",
        hora_fin: schedule.hora_fin ? String(schedule.hora_fin).substring(0, 5) : "18:00"
      })),
      hora_inicio: schedule.hora_inicio ? String(schedule.hora_inicio).substring(0, 5) : "08:00",
      hora_fin: schedule.hora_fin ? String(schedule.hora_fin).substring(0, 5) : "18:00",
      fecha_inicio: schedule.fecha_inicio || null,
      fecha_fin: schedule.fecha_fin || null,
      estado: schedule.estado !== undefined ? schedule.estado : 1
    });
    setShowEditModal(true);
  };

  const openDetailModal = (schedule) => {
    setSelectedSchedule(schedule);
    setShowDetailModal(true);
  };

  const openDeleteModal = (schedule) => {
    setSelectedSchedule(schedule);
    setShowDeleteModal(true);
  };

  const openDeactivateModal = (schedule) => {
    setSelectedSchedule(schedule);
    setShowDeactivateModal(true);
  };

  return {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    barberFilter,
    setBarberFilter,
    dayFilter,
    setDayFilter,
    hasActiveFilters,
    resetFilters,
    sortField,
    sortDir,
    handleSort,
    paginatedSchedules,
    filteredSchedules,
    totalPages,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    formData,
    setFormData,
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    showDetailModal,
    setShowDetailModal,
    showDeleteModal,
    setShowDeleteModal,
    showDeactivateModal,
    setShowDeactivateModal,
    selectedSchedule,
    setSelectedSchedule,
    resetForm,
    handleCreate,
    handleEdit,
    handleDelete,
    handleExport,
    toggleStatus,
    openEditModal,
    openDetailModal,
    openDeleteModal,
    openDeactivateModal,
    getBarberName,
    barbersList,
    barbers: barbersList,
    schedules
  };
}
