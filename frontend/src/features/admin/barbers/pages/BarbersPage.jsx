import { useState } from "react";
import { Plus, Download, RotateCcw, Scissors, Award } from "lucide-react";
import { motion } from "motion/react";
import { usePermissions } from "../../../auth/hooks/usePermissions";
import { useBarbers } from "../hooks/useBarbers";
import { useSearchHighlight } from "../../shared/hooks/useSearchHighlight";
import BarbersStats from "../components/BarbersStats";
import BarbersTable from "../components/BarbersTable";
import BarberCard from "../components/BarberCard";
import BarberFormModal from "../components/BarberFormModal";
import BarberDetailModal from "../components/BarberDetailModal";
import BarberSpecialtiesView from "../components/BarberSpecialtiesView";
import ConfirmModal from "../../shared/components/ConfirmModal";
import SearchBar from "../../shared/components/SearchBar";
import StatusFilterPills from "../../shared/components/StatusFilterPills";
import ViewModeToggle from "../../shared/components/ViewModeToggle";

const TABS = [
  { key: "barbers", label: "Equipo de Barberos" },
  { key: "specialties", label: "Especialidades" }
];

export default function BarbersPage() {
  useSearchHighlight();
  const [activeTab, setActiveTab] = useState("barbers");
  const [viewMode, setViewMode] = useState("table");
  const {
    barbers,
    specialties,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    hasActiveFilters,
    resetFilters,
    sortField,
    sortDir,
    handleSort,
    filteredBarbers,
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
    selectedBarber,
    setSelectedBarber,
    resetForm,
    handleCreate,
    handleEdit,
    handleDelete,
    toggleStatus,
    handleExport,
    openCreateModal,
    openEditModal,
    openDetailModal,
    openDeleteModal,
    openDeactivateModal
  } = useBarbers();

  const { hasPermission } = usePermissions();
  const canCreateBarber = hasPermission("barberos", "crear");
  const canEditBarber = hasPermission("barberos", "editar");
  const canToggleBarber = hasPermission("barberos", "activar");
  const canDeleteBarber = hasPermission("barberos", "eliminar");

  const onHandleCreate = () => {
    handleCreate();
  };

  const onHandleEdit = () => {
    handleEdit();
  };

  const onHandleDelete = () => {
    handleDelete();
  };

  const onToggleStatus = () => {
    if (!selectedBarber) return;
    toggleStatus(selectedBarber.id_barbero);
    setShowDeactivateModal(false);
    setSelectedBarber(null);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Barberos</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gestiona tu equipo de barberos profesionales y su catálogo de especialidades
          </p>
        </div>
        {activeTab === "barbers" && canCreateBarber && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity text-sm font-medium shadow-xs cursor-pointer w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            {barbers.length === 0 ? "Crear primer barbero" : "Nuevo Barbero"}
          </motion.button>
        )}
      </div>

      {/* Tabs de navegación con animación deslizante suave */}
      <div className="flex items-center gap-1 bg-secondary/70 p-1.5 rounded-xl w-fit border border-border">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative px-5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="barbersTabPill"
                  className="absolute inset-0 bg-card rounded-lg border border-border shadow-xs"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {tab.key === "barbers" ? <Scissors className="h-4 w-4 text-primary" /> : <Award className="h-4 w-4 text-primary" />}
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Vista según pestaña seleccionada */}
      {activeTab === "specialties" ? (
        <BarberSpecialtiesView
          canCreate={canCreateBarber}
          canEdit={canEditBarber}
          canDelete={canDeleteBarber}
          canToggle={canToggleBarber}
        />
      ) : (
        <>
          <BarbersStats barbers={barbers} />

          <div className="bg-card border border-border rounded-xl p-3.5 sm:p-5 shadow-xs">
            {/* Barra de Filtros Estandarizada */}
            <div className="relative z-20 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-6">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                {/* SearchBar */}
                <SearchBar
                  value={searchTerm}
                  onChange={setSearchTerm}
                  placeholder="Buscar barberos..."
                  maxWidthClass="w-full sm:w-64"
                />

                {/* StatusFilterPills */}
                <StatusFilterPills
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { key: "all", label: "Todos" },
                    { key: "1", label: "Activos" },
                    { key: "0", label: "Inactivos" }
                  ]}
                />

                {/* Limpiar Filtros */}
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

              {/* Botón Exportar y Selector de Vista Universal */}
              <div className="flex items-center gap-2">
                <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />

                <button
                  onClick={handleExport}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-background border border-border rounded-lg hover:bg-accent transition-colors text-foreground text-xs font-medium cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar
                </button>
              </div>
            </div>

            {filteredBarbers.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-border rounded-xl">
                <p className="text-sm text-muted-foreground">No se encontraron barberos con los filtros aplicados.</p>
              </div>
            ) : viewMode === "table" ? (
              <BarbersTable
                barbers={filteredBarbers}
                totalCount={barbers.length}
                sortField={sortField}
                sortDir={sortDir}
                onSort={handleSort}
                onDetail={openDetailModal}
                onToggleStatus={openDeactivateModal}
                onEdit={openEditModal}
                onDelete={openDeleteModal}
                canEdit={canEditBarber}
                canToggle={canToggleBarber}
                canDelete={canDeleteBarber}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBarbers.map((barber) => (
                  <BarberCard
                    key={barber.id_barbero}
                    barber={barber}
                    onEdit={openEditModal}
                    onDelete={openDeleteModal}
                    canEdit={canEditBarber}
                    canDelete={canDeleteBarber}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {showCreateModal && (
        <BarberFormModal
          mode="create"
          specialties={specialties}
          formData={formData}
          setFormData={setFormData}
          onSubmit={onHandleCreate}
          onClose={() => {
            setShowCreateModal(false);
            resetForm();
          }}
        />
      )}

      {showEditModal && selectedBarber && (
        <BarberFormModal
          mode="edit"
          specialties={specialties}
          formData={formData}
          setFormData={setFormData}
          onSubmit={onHandleEdit}
          onClose={() => {
            setShowEditModal(false);
            setSelectedBarber(null);
            resetForm();
          }}
        />
      )}

      {showDetailModal && selectedBarber && (
        <BarberDetailModal
          barber={selectedBarber}
          onEdit={canEditBarber ? () => {
            setShowDetailModal(false);
            openEditModal(selectedBarber);
          } : undefined}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedBarber(null);
          }}
        />
      )}

      {showDeleteModal && selectedBarber && (
        <ConfirmModal
          variant="delete"
          title="¿Eliminar este barbero?"
          description={`Se eliminará el barbero "${selectedBarber.nombre} ${selectedBarber.apellido}" de forma permanente. Recuerda que no puede eliminarse si tiene horarios registrados.`}
          confirmLabel="Eliminar"
          onConfirm={onHandleDelete}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedBarber(null);
          }}
        />
      )}

      {showDeactivateModal && selectedBarber && (
        <ConfirmModal
          variant="deactivate"
          title={selectedBarber.estado === 1 ? "¿Desactivar este barbero?" : "¿Activar este barbero?"}
          description={`Esta acción cambiará el estado del barbero "${selectedBarber.nombre} ${selectedBarber.apellido}".`}
          confirmLabel={selectedBarber.estado === 1 ? "Desactivar" : "Activar"}
          onConfirm={onToggleStatus}
          onClose={() => {
            setShowDeactivateModal(false);
            setSelectedBarber(null);
          }}
        />
      )}
    </div>
  );
}
