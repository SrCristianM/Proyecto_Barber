import { useState, useEffect, useMemo } from "react";
import { Plus, Edit, Power, Trash2, Award, Info, Sparkles, BookOpen } from "lucide-react";
import { motion } from "motion/react";
import Modal from "../../shared/components/Modal";
import ConfirmModal from "../../shared/components/ConfirmModal";
import SearchBar from "../../shared/components/SearchBar";
import StatusFilterPills from "../../shared/components/StatusFilterPills";
import SortHeader from "../../shared/components/SortHeader";
import TiltCard from "../../shared/components/TiltCard";
import ViewModeToggle from "../../shared/components/ViewModeToggle";
import FormFieldError from "../../shared/components/FormFieldError";
import SearchableSelect from "../../shared/components/SearchableSelect";
import TablePagination from "../../shared/components/TablePagination";
import { useSpecialties } from "../hooks/useSpecialties";

export default function BarberSpecialtiesView({ canCreate = true, canEdit = true, canDelete = true, canToggle = true }) {
  const [viewMode, setViewMode] = useState("cards");
  const [errors, setErrors] = useState({});

  const {
    filteredSpecialties,
    specialties,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    sortField,
    sortDir,
    handleSort,
    formData,
    setFormData,
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    showDeleteModal,
    setShowDeleteModal,
    showDeactivateModal,
    setShowDeactivateModal,
    selectedSpecialty,
    resetForm,
    handleCreate,
    handleEdit,
    handleDelete,
    toggleStatus,
    openCreateModal,
    openEditModal,
    openDeleteModal,
    openDeactivateModal
  } = useSpecialties();

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    setCurrentPage(1);
  }, [filteredSpecialties.length, statusFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil((filteredSpecialties.length || 0) / itemsPerPage));
  const validPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedSpecialties = useMemo(() => {
    const start = (validPage - 1) * itemsPerPage;
    return filteredSpecialties.slice(start, start + itemsPerPage);
  }, [filteredSpecialties, validPage, itemsPerPage]);

  const validateForm = () => {
    const errs = {};
    if (!formData.nombre || !formData.nombre.trim()) {
      errs.nombre = "El nombre de la especialidad es obligatorio.";
    } else if (formData.nombre.trim().length > 80) {
      errs.nombre = "El nombre no puede exceder 80 caracteres.";
    }
    if (!formData.descripcion || !formData.descripcion.trim()) {
      errs.descripcion = "Ingresa una descripción que detalle qué técnicas o servicios abarca esta especialidad.";
    } else if (formData.descripcion.trim().length > 300) {
      errs.descripcion = "La descripción no puede exceder 300 caracteres.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onHandleSubmitCreate = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    handleCreate();
  };

  const onHandleSubmitEdit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    handleEdit();
  };

  const SpecialtyForm = ({ isCreate, onSubmit, onCancel }) => (
    <Modal
      title={isCreate ? "Registrar Nueva Especialidad" : "Editar Especialidad"}
      onClose={onCancel}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Nombre de la Especialidad <span className="text-destructive">*</span>
          </label>
          <input
            type="text"
            value={formData.nombre}
            onChange={(e) => {
              setFormData({ ...formData, nombre: e.target.value });
              if (errors.nombre) setErrors({ ...errors, nombre: null });
            }}
            placeholder="Ej: Corte Fade & Degradados"
            className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
              errors.nombre
                ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                : "border-input focus:ring-2 focus:ring-primary"
            }`}
            autoFocus
          />
          <FormFieldError error={errors.nombre} />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5 flex items-center justify-between">
            <span>Descripción / ¿Qué hace esta especialidad? <span className="text-destructive">*</span></span>
            <span className="text-xs text-muted-foreground font-normal">{(formData.descripcion || "").length}/300</span>
          </label>
          <textarea
            rows={4}
            value={formData.descripcion}
            onChange={(e) => {
              setFormData({ ...formData, descripcion: e.target.value });
              if (errors.descripcion) setErrors({ ...errors, descripcion: null });
            }}
            placeholder="Describe las técnicas, habilidades y servicios que domina el barbero (ej. Degradados rasurados a navaja, textura con tijera de entresacar, ritual de toalla caliente...)"
            className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all resize-none ${
              errors.descripcion
                ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                : "border-input focus:ring-2 focus:ring-primary"
            }`}
          />
          <FormFieldError error={errors.descripcion} />
        </div>

        <div>
          <SearchableSelect
            label="Estado"
            value={formData.estado !== undefined ? Number(formData.estado) : 1}
            onChange={(val) => setFormData({ ...formData, estado: Number(val) })}
            options={[
              { value: 1, label: "Activa (Disponible para asignar a barberos)" },
              { value: 0, label: "Inactiva (Suspendida temporalmente)" }
            ]}
            searchable={false}
          />
        </div>

        <div className="flex gap-3 pt-3 border-t border-border">
          <button
            type="submit"
            className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity font-semibold text-sm shadow-xs cursor-pointer"
          >
            {isCreate ? "Registrar Especialidad" : "Guardar Cambios"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 bg-background border border-border rounded-xl hover:bg-accent transition-colors text-foreground font-medium text-sm cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );

  return (
    <div className="space-y-6">
      {/* Barra de Filtros y Acciones */}
      <div className="bg-card border border-border rounded-xl p-3.5 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar especialidad o descripción..."
              maxWidthClass="w-full sm:w-72"
            />

            <StatusFilterPills
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { key: "all", label: "Todas" },
                { key: "1", label: "Activas" },
                { key: "0", label: "Inactivas" }
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />

            {canCreate && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={openCreateModal}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity text-xs sm:text-sm font-semibold shadow-xs cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Nueva Especialidad
              </motion.button>
            )}
          </div>
        </div>

        {/* Visualización de Especialidades */}
        {filteredSpecialties.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-xl p-6">
            <Award className="h-10 w-10 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm text-muted-foreground font-medium">
              No se encontraron especialidades con los filtros aplicados.
            </p>
          </div>
        ) : viewMode === "cards" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedSpecialties.map((esp) => {
              const isActive = Number(esp.estado) === 1;
              return (
                <TiltCard key={esp.id_especialidad} maxTilt={5} scale={1.015}>
                  <div className="bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:shadow-xl transition-all h-full flex flex-col justify-between">
                    <div>
                      {/* Header de la tarjeta */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                            <Sparkles className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-foreground text-sm leading-snug">
                              {esp.nombre}
                            </h3>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              ID: #{esp.id_especialidad}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border shrink-0 ${
                            isActive ? "badge-glow-success" : "badge-glow-destructive"
                          }`}
                        >
                          {isActive ? "Activa" : "Inactiva"}
                        </span>
                      </div>

                      {/* Descripción detallada */}
                      <div className="p-3 bg-secondary/30 rounded-xl border border-border/60 text-xs text-muted-foreground leading-relaxed mt-2 mb-4">
                        <div className="flex items-start gap-1.5 mb-1 text-foreground font-semibold text-[11px]">
                          <BookOpen className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>Alcance & Técnicas:</span>
                        </div>
                        <p className="line-clamp-4 pl-5">
                          {esp.descripcion || "Sin descripción registrada."}
                        </p>
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="flex items-center gap-2 pt-3 border-t border-border/60 mt-2">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEditModal(esp)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs text-foreground bg-secondary hover:bg-accent rounded-xl transition-colors font-semibold cursor-pointer"
                          title="Editar Especialidad"
                        >
                          <Edit className="h-3.5 w-3.5 text-primary" />
                          Editar
                        </button>
                      )}

                      {canToggle && (
                        <button
                          type="button"
                          onClick={() => openDeactivateModal(esp)}
                          className={`p-2 rounded-xl transition-colors font-semibold cursor-pointer shrink-0 ${
                            isActive
                              ? "text-destructive bg-destructive/10 hover:bg-destructive/20"
                              : "text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20"
                          }`}
                          title={isActive ? "Inactivar" : "Activar"}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => openDeleteModal(esp)}
                          className="p-2 text-destructive bg-destructive/10 hover:bg-destructive/20 rounded-xl transition-colors font-semibold cursor-pointer shrink-0"
                          title="Eliminar Especialidad"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] sm:text-xs text-muted-foreground">
                  <th className="text-left py-2.5 px-3">
                    <SortHeader label="Especialidad" field="nombre" current={sortField} dir={sortDir} onSort={handleSort} />
                  </th>
                  <th className="text-left py-2.5 px-3">Descripción y Competencias</th>
                  <th className="text-left py-2.5 px-3">
                    <SortHeader label="Estado" field="estado" current={sortField} dir={sortDir} onSort={handleSort} />
                  </th>
                  <th className="text-right py-2.5 px-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedSpecialties.map((esp) => {
                  const isActive = Number(esp.estado) === 1;
                  return (
                    <tr key={esp.id_especialidad} className="hover:bg-accent/40 transition-colors">
                      <td className="py-3 px-3 font-semibold text-foreground whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Award className="h-4 w-4 text-primary" />
                          <span>{esp.nombre}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-muted-foreground text-xs max-w-md">
                        {esp.descripcion || "—"}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[10px] sm:text-xs font-bold rounded-full border ${
                            isActive ? "badge-glow-success" : "badge-glow-destructive"
                          }`}
                        >
                          {isActive ? "Activa" : "Inactiva"}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {canEdit && (
                            <button
                              onClick={() => openEditModal(esp)}
                              className="p-1.5 hover:bg-accent rounded-lg text-primary hover:text-primary/80 transition-colors cursor-pointer"
                              title="Editar"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                          )}
                          {canToggle && (
                            <button
                              onClick={() => openDeactivateModal(esp)}
                              className={`p-1.5 hover:bg-accent rounded-lg transition-colors cursor-pointer ${
                                isActive ? "text-destructive hover:text-destructive/80" : "text-emerald-500 hover:text-emerald-500/80"
                              }`}
                              title={isActive ? "Inactivar" : "Activar"}
                            >
                              <Power className="h-4 w-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => openDeleteModal(esp)}
                              className="p-1.5 hover:bg-accent rounded-lg text-destructive hover:text-destructive/80 transition-colors cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredSpecialties.length > 0 && (
          <TablePagination
            currentPage={validPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={filteredSpecialties.length}
            currentItemsCount={paginatedSpecialties.length}
            itemsPerPage={itemsPerPage}
            entityName="especialidades"
          />
        )}
      </div>

      {/* Modal Crear */}
      {showCreateModal && (
        <SpecialtyForm
          isCreate={true}
          onSubmit={onHandleSubmitCreate}
          onCancel={() => {
            setShowCreateModal(false);
            resetForm();
          }}
        />
      )}

      {/* Modal Editar */}
      {showEditModal && selectedSpecialty && (
        <SpecialtyForm
          isCreate={false}
          onSubmit={onHandleSubmitEdit}
          onCancel={() => {
            setShowEditModal(false);
            resetForm();
          }}
        />
      )}

      {/* Modal Eliminar */}
      {showDeleteModal && selectedSpecialty && (
        <ConfirmModal
          variant="delete"
          title="¿Eliminar esta especialidad?"
          description={`Se eliminará la especialidad "${selectedSpecialty.nombre}". Si está asignada a barberos, el sistema bloqueará la eliminación para proteger la integridad.`}
          confirmLabel="Eliminar Especialidad"
          onConfirm={handleDelete}
          onClose={() => setShowDeleteModal(false)}
        />
      )}

      {/* Modal Inactivar/Activar */}
      {showDeactivateModal && selectedSpecialty && (
        <ConfirmModal
          variant="deactivate"
          title={selectedSpecialty.estado === 1 ? "¿Inactivar especialidad?" : "¿Activar especialidad?"}
          description={`La especialidad "${selectedSpecialty.nombre}" cambiará de estado.`}
          confirmLabel={selectedSpecialty.estado === 1 ? "Inactivar" : "Activar"}
          onConfirm={() => {
            toggleStatus(selectedSpecialty.id_especialidad);
            setShowDeactivateModal(false);
          }}
          onClose={() => setShowDeactivateModal(false)}
        />
      )}
    </div>
  );
}
