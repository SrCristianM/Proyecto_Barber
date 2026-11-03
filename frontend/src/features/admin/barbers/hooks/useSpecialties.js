import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  getSpecialties,
  createSpecialty,
  updateSpecialty,
  toggleSpecialtyStatus,
  deleteSpecialty
} from "../services/specialtiesService";
import { notifyDataChange, useDataSync, SYNC_ENTITIES } from "../../../../shared/services/dataSyncService";

const STORAGE_KEY = "barber_specialties_db";

const DEFAULT_SPECIALTIES = [
  { id_especialidad: 1, nombre: "Corte Clásico", descripcion: "Técnicas tradicionales a tijera y máquina con acabados pulidos, limpios y peinados de salón.", estado: 1 },
  { id_especialidad: 2, nombre: "Diseño y Color", descripcion: "Decoloración profesional, matices, tintes de fantasía y líneas o grecas artísticas grabadas.", estado: 1 },
  { id_especialidad: 3, nombre: "Barba Premium", descripcion: "Perfilado milimétrico a navaja, ritual de toalla caliente, hidratación profunda con aceites y bálsamo.", estado: 1 },
  { id_especialidad: 4, nombre: "Corte Moderno", descripcion: "Degradados de tendencia (Low, Mid, High Fade, Taper Fade), Mullet, Buzz Cut y texturizado superior.", estado: 1 },
  { id_especialidad: 5, nombre: "Barbería Completa", descripcion: "Servicio integral con corte de cabello personalizado, lavado premium y perfilado de barba completo.", estado: 1 },
  { id_especialidad: 6, nombre: "Afeitado Tradicional", descripcion: "Afeitado clásico al ras con espuma cremosa caliente, masaje facial calmante y bálsamo anti-irritación.", estado: 1 }
];

export function useSpecialties() {
  const [specialties, setSpecialties] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_SPECIALTIES;
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState("nombre");
  const [sortDir, setSortDir] = useState("asc");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [selectedSpecialty, setSelectedSpecialty] = useState(null);

  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    estado: 1
  });

  const fetchSpecialtiesList = useCallback(async () => {
    try {
      const data = await getSpecialties();
      if (Array.isArray(data) && data.length > 0) {
        setSpecialties(data);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch {}
      }
    } catch (err) {
      console.warn("[Specialties] Usando especialidades locales:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchSpecialtiesList();
  }, [fetchSpecialtiesList]);

  useDataSync([SYNC_ENTITIES.BARBERS], fetchSpecialtiesList);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const filteredSpecialties = specialties
    .filter((e) => {
      const s = searchTerm.toLowerCase().trim();
      const matchSearch =
        s === "" ||
        (e.nombre || "").toLowerCase().includes(s) ||
        (e.descripcion || "").toLowerCase().includes(s);

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "1" && Number(e.estado) === 1) ||
        (statusFilter === "0" && Number(e.estado) === 0);

      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      const valA = (a[sortField] ?? "").toString().toLowerCase();
      const valB = (b[sortField] ?? "").toString().toLowerCase();
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

  const resetForm = () => {
    setFormData({ nombre: "", descripcion: "", estado: 1 });
  };

  const handleCreate = async () => {
    const payload = {
      nombre: formData.nombre.trim(),
      descripcion: formData.descripcion.trim(),
      estado: formData.estado !== undefined ? Number(formData.estado) : 1
    };

    try {
      const created = await createSpecialty(payload);
      const nextItem = created?.id_especialidad
        ? created
        : {
            ...payload,
            id_especialidad: Math.max(...specialties.map((e) => e.id_especialidad || 0), 0) + 1,
            fecha_creacion: new Date().toISOString()
          };

      const updated = [nextItem, ...specialties];
      setSpecialties(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}

      setShowCreateModal(false);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Especialidad registrada con éxito.");
    } catch (err) {
      toast.error(err.message || "Error al crear especialidad.");
    }
  };

  const handleEdit = async () => {
    if (!selectedSpecialty) return;
    const payload = {
      nombre: formData.nombre.trim(),
      descripcion: formData.descripcion.trim(),
      estado: formData.estado !== undefined ? Number(formData.estado) : selectedSpecialty.estado
    };

    try {
      await updateSpecialty(selectedSpecialty.id_especialidad, payload);
      const updated = specialties.map((e) =>
        e.id_especialidad === selectedSpecialty.id_especialidad ? { ...e, ...payload } : e
      );
      setSpecialties(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}

      setShowEditModal(false);
      setSelectedSpecialty(null);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Especialidad actualizada correctamente.");
    } catch (err) {
      toast.error(err.message || "Error al actualizar especialidad.");
    }
  };

  const handleDelete = async () => {
    if (!selectedSpecialty) return;
    try {
      await deleteSpecialty(selectedSpecialty.id_especialidad);
      const updated = specialties.filter((e) => e.id_especialidad !== selectedSpecialty.id_especialidad);
      setSpecialties(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}

      setShowDeleteModal(false);
      setSelectedSpecialty(null);
      notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Especialidad eliminada correctamente.");
    } catch (err) {
      toast.error(err.message || "Error al eliminar especialidad.");
    }
  };

  const toggleStatus = async (id) => {
    try {
      const target = specialties.find((e) => e.id_especialidad === id);
      if (!target) return;
      const nextStatus = target.estado === 1 ? 0 : 1;
      await toggleSpecialtyStatus(id);

      const updated = specialties.map((e) =>
        e.id_especialidad === id ? { ...e, estado: nextStatus } : e
      );
      setSpecialties(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}

      notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success(`Especialidad ${nextStatus === 1 ? "activada" : "inactivada"} con éxito.`);
    } catch (err) {
      toast.error(err.message || "Error al cambiar estado de la especialidad.");
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (item) => {
    setSelectedSpecialty(item);
    setFormData({
      nombre: item.nombre,
      descripcion: item.descripcion || "",
      estado: item.estado
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (item) => {
    setSelectedSpecialty(item);
    setShowDeleteModal(true);
  };

  const openDeactivateModal = (item) => {
    setSelectedSpecialty(item);
    setShowDeactivateModal(true);
  };

  return {
    specialties,
    filteredSpecialties,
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
    setSelectedSpecialty,
    resetForm,
    handleCreate,
    handleEdit,
    handleDelete,
    toggleStatus,
    openCreateModal,
    openEditModal,
    openDeleteModal,
    openDeactivateModal
  };
}
