import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Plus, ChevronLeft, ChevronRight, Calendar as CalendarIcon, User, RotateCcw, Download, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { usePermissions } from "../../../auth/hooks/usePermissions";
import { useAppointments } from "../hooks/useAppointments";
import { useSearchHighlight } from "../../shared/hooks/useSearchHighlight";
import AppointmentsCalendarView from "../components/AppointmentsCalendarView";
import AppointmentsListView from "../components/AppointmentsListView";
import AppointmentFormModal from "../components/AppointmentFormModal";
import SearchBar from "../../shared/components/SearchBar";
import StatusFilterPills from "../../shared/components/StatusFilterPills";
import FilterSelect from "../../shared/components/FilterSelect";
import { exportToStyledExcel } from "../../../../shared/utils/excelExporter";
import { triggerAutonomousScan } from "../services/appointmentsService";

export default function AppointmentsPage() {
  const [searchParams] = useSearchParams();
  useSearchHighlight();
  const {
    appointmentsForDate,
    appointments,
    view,
    setView,
    selectedDate,
    setSelectedDate,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    barberFilter,
    setBarberFilter,
    hasActiveFilters,
    resetFilters,
    isToday,
    goToPrevDay,
    goToNextDay,
    goToToday,
    formatDateDisplay,
    timeSlots,
    barbers,
    clients,
    services,
    packages,
    schedules,
    novelties,
    getAppointmentForSlot,
    getClientName,
    getBarberName,
    getServiceInfo,
    showFormModal,
    setShowFormModal,
    selectedAppointment,
    setSelectedAppointment,
    formData,
    setFormData,
    resetForm,
    fetchAppointments,
    handleCreate,
    handleEdit,
    openCreateModal,
    openCreateFromSlot,
    openEditModal
  } = useAppointments();

  const [isScanningWhatsApp, setIsScanningWhatsApp] = useState(false);

  const handleTriggerWhatsAppScan = async () => {
    setIsScanningWhatsApp(true);
    try {
      const res = await triggerAutonomousScan(24);
      if (res && res.success !== false) {
        toast.success("Escaneo de recordatorios completado", {
          description: `Se procesaron las citas de las próximas 24 horas. Recordatorios emitidos: ${res.data?.dispatched || res.dispatched || 0}.`
        });
        if (fetchAppointments) fetchAppointments();
      } else {
        toast.error(res?.message || "No se pudo completar el escaneo de WhatsApp");
      }
    } catch (err) {
      toast.error(err.message || "Error al conectar con el servicio de WhatsApp");
    } finally {
      setIsScanningWhatsApp(false);
    }
  };

  useEffect(() => {
    const targetFecha = searchParams.get("fecha");
    if (targetFecha && targetFecha !== selectedDate) {
      setSelectedDate(targetFecha);
    }
    const targetView = searchParams.get("view");
    if (targetView && (targetView === "calendar" || targetView === "list") && targetView !== view) {
      setView(targetView);
    }
  }, [searchParams, selectedDate, setSelectedDate, view, setView]);

  const { hasPermission } = usePermissions();
  const canCreateAppointment = hasPermission("citas", "crear");
  const canEditAppointment = hasPermission("citas", "editar");

  const onHandleCreate = () => {
    handleCreate();
  };

  const onHandleEdit = () => {
    handleEdit();
  };

  const handleExportAppointments = () => {
    const dataToExport = appointmentsForDate.length ? appointmentsForDate : appointments;
    exportToStyledExcel({
      title: "AGENDA GENERAL DE CITAS",
      subtitle: `Fecha: ${selectedDate} | Exportado el ${new Date().toLocaleDateString("es-CO")} - Tu Turno Barber`,
      filename: `agenda_citas_${selectedDate}.xls`,
      columns: [
        { header: "ID Cita", key: "id_cita", width: 80, type: "number", align: "center" },
        { header: "Fecha", key: "fecha", width: 120, align: "center" },
        { header: "Hora", key: "hora", width: 95, align: "center" },
        { header: "Cliente", key: "cliente", width: 180 },
        { header: "Barbero", key: "barbero", width: 170 },
        { header: "Servicio / Paquete", key: "servicio", width: 220 },
        { header: "Duración (min)", key: "duracion", width: 115, type: "number", align: "center" },
        { header: "Precio", key: "precio", width: 130, type: "currency" },
        { header: "Estado", key: "estado", width: 125, type: "status", align: "center" }
      ],
      data: dataToExport.map((r) => ({
        id_cita: r.id_cita,
        fecha: r.fecha,
        hora: r.hora,
        cliente: getClientName(r.id_cliente, r),
        barbero: getBarberName(r.id_barbero),
        servicio: getServiceInfo(r.id_servicio)?.nombre || "Servicio General",
        duracion: getServiceInfo(r.id_servicio)?.duracion_minutos || 30,
        precio: Number(r.precio || 0),
        estado: r.estado
      }))
    });
    toast.success("Agenda de citas exportada a Excel profesionalmente");
  };

  const barberOptions = barbers.map((b) => ({
    value: b.id_barbero,
    label: b.nombre
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Citas</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestiona las citas de la barbería y su disponibilidad</p>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={handleTriggerWhatsAppScan}
            disabled={isScanningWhatsApp}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl transition-all text-sm font-semibold shadow-2xs cursor-pointer disabled:opacity-50"
            title="Escanear y enviar recordatorios de WhatsApp con 3 opciones interactivas"
          >
            <MessageSquareText className={`h-4 w-4 ${isScanningWhatsApp ? "animate-pulse" : ""}`} />
            <span className="hidden md:inline">{isScanningWhatsApp ? "Escaneando..." : "Recordatorios WhatsApp"}</span>
            <span className="md:hidden">WhatsApp</span>
          </button>
          <button
            onClick={handleExportAppointments}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3.5 py-2.5 bg-card hover:bg-accent border border-border text-foreground rounded-xl transition-colors text-sm font-medium shadow-2xs cursor-pointer"
            title="Exportar agenda a Excel con diseño profesional"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Exportar Excel</span>
            <span className="sm:hidden">Exportar</span>
          </button>
          {canCreateAppointment && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={openCreateModal}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity text-sm font-medium shadow-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {appointments.length === 0 ? "Crear primera cita" : "Agendar Cita"}
            </motion.button>
          )}
        </div>
      </div>

      {/* Controles: vista + navegación de fecha */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        {/* Toggle vista con píldora deslizante */}
        <div className="flex items-center gap-1 bg-card border border-border rounded-lg p-1 shadow-2xs">
          <button
            onClick={() => setView("calendar")}
            className={`relative px-4 py-1.5 rounded-md text-sm transition-colors cursor-pointer ${
              view === "calendar"
                ? "text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground font-medium"
            }`}
          >
            {view === "calendar" && (
              <motion.div
                layoutId="appointmentsViewTab"
                className="absolute inset-0 bg-primary rounded-md shadow-xs z-0"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            <span className="relative z-10">Calendario</span>
          </button>
          <button
            onClick={() => setView("list")}
            className={`relative px-4 py-1.5 rounded-md text-sm transition-colors cursor-pointer ${
              view === "list"
                ? "text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground font-medium"
            }`}
          >
            {view === "list" && (
              <motion.div
                layoutId="appointmentsViewTab"
                className="absolute inset-0 bg-primary rounded-md shadow-xs z-0"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            <span className="relative z-10">Lista</span>
          </button>
        </div>

        {/* Navegación de fecha */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={goToPrevDay}
            className="p-2 hover:bg-accent rounded-lg border border-border transition-colors cursor-pointer"
            title="Día anterior"
          >
            <ChevronLeft className="h-4 w-4 text-foreground" />
          </motion.button>

          <div className="flex-1 sm:flex-initial flex items-center gap-2 px-3 sm:px-4 py-2 bg-card border border-border rounded-lg min-w-0 sm:min-w-[200px] justify-center shadow-2xs">
            <CalendarIcon className="h-4 w-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-foreground capitalize">
              {formatDateDisplay(selectedDate)}
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={goToNextDay}
            className="p-2 hover:bg-accent rounded-lg border border-border transition-colors cursor-pointer"
            title="Día siguiente"
          >
            <ChevronRight className="h-4 w-4 text-foreground" />
          </motion.button>

          {!isToday && (
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={goToToday}
              className="px-3 py-2 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 rounded-lg transition-colors border border-primary/20 cursor-pointer"
            >
              Hoy
            </motion.button>
          )}
        </div>
      </div>

      {/* Toolbar Estandarizada si está en vista Lista */}
      {view === "list" && (
        <div className="relative z-20 flex flex-wrap items-center gap-3 p-4 bg-card border border-border rounded-xl shadow-xs">
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar citas..."
            maxWidthClass="w-full sm:w-60"
          />

          <StatusFilterPills
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { key: "all", label: "Todas" },
              { key: "Programada", label: "Programadas" },
              { key: "Confirmada", label: "Confirmadas" },
              { key: "Reprogramada", label: "Reprogramadas" },
              { key: "Completada", label: "Completadas" },
              { key: "Cancelada", label: "Canceladas" },
              { key: "Cancelada por Cliente", label: "Canceladas por Cliente" }
            ]}
          />

          <FilterSelect
            value={barberFilter}
            onChange={setBarberFilter}
            options={barberOptions}
            placeholder="Todos los barberos"
            icon={<User className="h-3.5 w-3.5" />}
            className="min-w-[170px]"
          />

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors py-1.5 px-2 rounded-md hover:bg-secondary cursor-pointer"
              title="Limpiar todos los filtros"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      )}

      {/* Vistas animadas */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
        >
          {view === "calendar" ? (
            <AppointmentsCalendarView
              timeSlots={timeSlots}
              barbers={barbers}
              selectedDate={selectedDate}
              getAppointmentForSlot={getAppointmentForSlot}
              getClientName={getClientName}
              getServiceInfo={getServiceInfo}
              onSlotClick={canCreateAppointment ? (barber, time) => openCreateFromSlot(barber, time) : undefined}
              onAppointmentClick={canEditAppointment ? (apt) => openEditModal(apt) : undefined}
            />
          ) : (
            <AppointmentsListView
              appointments={appointmentsForDate}
              getClientName={getClientName}
              getBarberName={getBarberName}
              getServiceInfo={getServiceInfo}
              onEdit={canEditAppointment ? openEditModal : undefined}
              onReload={fetchAppointments}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modal Crear / Editar Cita */}
      {showFormModal && (
        <AppointmentFormModal
          mode={selectedAppointment ? "edit" : "create"}
          formData={formData}
          setFormData={setFormData}
          clients={clients}
          barbers={barbers}
          services={services}
          packages={packages}
          appointments={appointments}
          selectedAppointmentId={selectedAppointment?.id_cita}
          schedules={schedules}
          novelties={novelties}
          onSubmit={selectedAppointment ? onHandleEdit : onHandleCreate}
          onClose={() => {
            setShowFormModal(false);
            setSelectedAppointment(null);
            resetForm();
          }}
        />
      )}
    </div>
  );
}
