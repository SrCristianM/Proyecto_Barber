import { useState } from "react";
import { Plus, Download, RotateCcw, Award } from "lucide-react";
import { motion } from "motion/react";
import { usePermissions } from "../../../auth/hooks/usePermissions";
import { useClients, availableLoyalties } from "../hooks/useClients";
import { useSearchHighlight } from "../../shared/hooks/useSearchHighlight";
import ClientsStats from "../components/ClientsStats";
import ClientsTable from "../components/ClientsTable";
import ClientCard from "../components/ClientCard";
import ClientFormModal from "../components/ClientFormModal";
import ClientDetailModal from "../components/ClientDetailModal";
import ConfirmModal from "../../shared/components/ConfirmModal";
import SearchBar from "../../shared/components/SearchBar";
import StatusFilterPills from "../../shared/components/StatusFilterPills";
import FilterSelect from "../../shared/components/FilterSelect";
import ViewModeToggle from "../../shared/components/ViewModeToggle";

export default function ClientsPage() {
  useSearchHighlight();
  const [viewMode, setViewMode] = useState("table");
  const {
    clients,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    loyaltyFilter,
    setLoyaltyFilter,
    hasActiveFilters,
    resetFilters,
    sortField,
    sortDir,
    handleSort,
    filteredClients,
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
    selectedClient,
    setSelectedClient,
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
    openDeactivateModal,
    stats
  } = useClients();

  const { hasPermission } = usePermissions();
  const canCreateClient = hasPermission("clientes", "crear");
  const canEditClient = hasPermission("clientes", "editar");
  const canToggleClient = hasPermission("clientes", "activar");
  const canDeleteClient = hasPermission("clientes", "eliminar");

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
    if (!selectedClient) return;
    toggleStatus(selectedClient.id_cliente);
    setShowDeactivateModal(false);
    setSelectedClient(null);
  };

  const loyaltyOptions = availableLoyalties.map((lvl) => ({
    value: lvl,
    label: lvl
  }));

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Clientes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gestiona tu base de clientes y su nivel de fidelización</p>
        </div>
        {canCreateClient && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity text-sm font-medium shadow-xs cursor-pointer w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            {clients.length === 0 ? "Crear primer cliente" : "Nuevo Cliente"}
          </motion.button>
        )}
      </div>

      <ClientsStats stats={stats} />

      <div className="bg-card border border-border rounded-xl p-3.5 sm:p-5 shadow-xs">
        {/* Barra de Filtros Estandarizada */}
        <div className="relative z-20 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* SearchBar */}
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar clientes..."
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

            {/* FilterSelect: Nivel de Fidelidad */}
            <FilterSelect
              value={loyaltyFilter}
              onChange={setLoyaltyFilter}
              options={loyaltyOptions}
              placeholder="Todos los niveles"
              icon={<Award className="h-3.5 w-3.5" />}
              className="min-w-[170px]"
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

        {viewMode === "table" ? (
          <ClientsTable
            clients={filteredClients}
            totalCount={clients.length}
            sortField={sortField}
            sortDir={sortDir}
            onSort={handleSort}
            onDetail={openDetailModal}
            onToggleStatus={openDeactivateModal}
            onEdit={openEditModal}
            onDelete={openDeleteModal}
            canEdit={canEditClient}
            canToggle={canToggleClient}
            canDelete={canDeleteClient}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClients.map((client) => (
              <ClientCard
                key={client.id_cliente}
                client={client}
                onDetail={openDetailModal}
                onToggleStatus={openDeactivateModal}
                onEdit={openEditModal}
                onDelete={openDeleteModal}
                canEdit={canEditClient}
                canToggle={canToggleClient}
                canDelete={canDeleteClient}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal Crear */}
      {showCreateModal && (
        <ClientFormModal
          mode="create"
          formData={formData}
          setFormData={setFormData}
          onSubmit={onHandleCreate}
          onClose={() => {
            setShowCreateModal(false);
            resetForm();
          }}
        />
      )}

      {/* Modal Editar */}
      {showEditModal && selectedClient && (
        <ClientFormModal
          mode="edit"
          formData={formData}
          setFormData={setFormData}
          onSubmit={onHandleEdit}
          onClose={() => {
            setShowEditModal(false);
            setSelectedClient(null);
            resetForm();
          }}
        />
      )}

      {/* Modal Detalle */}
      {showDetailModal && selectedClient && (
        <ClientDetailModal
          client={selectedClient}
          onEdit={canEditClient ? () => {
            setShowDetailModal(false);
            openEditModal(selectedClient);
          } : undefined}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedClient(null);
          }}
        />
      )}

      {/* Modal Confirmar Eliminar */}
      {showDeleteModal && selectedClient && (
        <ConfirmModal
          variant="delete"
          title="¿Eliminar este cliente?"
          description={`Se eliminará el cliente "${selectedClient.nombre} ${selectedClient.apellido}" de forma permanente.`}
          confirmLabel="Eliminar"
          onConfirm={onHandleDelete}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedClient(null);
          }}
        />
      )}

      {/* Modal Confirmar Desactivar / Activar */}
      {showDeactivateModal && selectedClient && (
        <ConfirmModal
          variant="deactivate"
          title={selectedClient.estado === 1 ? "¿Desactivar este cliente?" : "¿Activar este cliente?"}
          description={`Esta acción cambiará el estado del cliente "${selectedClient.nombre} ${selectedClient.apellido}".`}
          confirmLabel={selectedClient.estado === 1 ? "Desactivar" : "Activar"}
          onConfirm={onToggleStatus}
          onClose={() => {
            setShowDeactivateModal(false);
            setSelectedClient(null);
          }}
        />
      )}
    </div>
  );
}
