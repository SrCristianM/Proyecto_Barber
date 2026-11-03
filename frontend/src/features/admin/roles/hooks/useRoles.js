import { useState, useEffect } from "react";
import { toast } from "sonner";
import { ROLES } from "../../../../shared/types/database";
import { exportToStyledExcel } from "../../../../shared/utils/excelExporter";
import { DEFAULT_ROLE_PERMISSIONS } from "../constants/permissions";
import {
  getRoles,
  createRole,
  updateRole,
  deleteRole
} from "../services/rolesService";
import { notifyDataChange, SYNC_ENTITIES } from "../../../../shared/services/dataSyncService";

const emptyForm = {
  nombre_rol: "",
  descripcion: "",
  estado: 1,
  permisos: []
};

export function useRoles() {
  const [roles, setRoles] = useState(() => {
    try {
      const stored = localStorage.getItem("barber_roles_db");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((r) => {
            const defs = DEFAULT_ROLE_PERMISSIONS[r.nombre_rol];
            let perms = r.permisos && r.permisos.length > 0 ? r.permisos : (defs?.permisos || []);
            if (Number(r.id_rol) === 1 || (r.nombre_rol && r.nombre_rol?.toLowerCase().trim() === "administrador")) {
              perms = Array.from(new Set([...perms, ...(defs?.permisos || [])]));
            } else if (Number(r.id_rol) === 2 || (r.nombre_rol && r.nombre_rol?.toLowerCase().trim() === "recepcionista")) {
              perms = Array.from(new Set([...perms, "abastecimiento_ver", "abastecimiento_crear", "abastecimiento_anular"]));
            }
            return {
              ...r,
              permisos: perms,
              alcancePorPermiso: r.alcancePorPermiso || defs?.alcancePorPermiso || {}
            };
          });
        }
      }
    } catch {}

    return ROLES.map((r) => {
      const defs = DEFAULT_ROLE_PERMISSIONS[r.nombre_rol];
      return {
        ...r,
        permisos: r.permisos && r.permisos.length > 0 ? r.permisos : (defs?.permisos || []),
        alcancePorPermiso: r.alcancePorPermiso || defs?.alcancePorPermiso || {}
      };
    });
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | '1' | '0'
  const [sortField, setSortField] = useState("nombre_rol");
  const [sortDir, setSortDir] = useState("asc");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    getRoles()
      .then((data) => {
        if (Array.isArray(data)) {
          const mapped = data.map((r) => {
            let perms = r.permisos || [];
            const defs = DEFAULT_ROLE_PERMISSIONS[r.nombre_rol];
            if (Number(r.id_rol) === 1 || (r.nombre_rol && r.nombre_rol.toLowerCase().trim() === "administrador")) {
              perms = Array.from(
                new Set([
                  ...(perms.length > 0 ? perms : defs?.permisos || []),
                  ...(defs?.permisos || []),
                  "roles_ver",
                  "roles_crear",
                  "roles_editar",
                  "roles_eliminar",
                  "roles_asignar"
                ])
              );
            } else if (Number(r.id_rol) === 2 || (r.nombre_rol && r.nombre_rol.toLowerCase().trim() === "recepcionista")) {
              perms = Array.from(
                new Set([
                  ...(perms.length > 0 ? perms : defs?.permisos || []),
                  "abastecimiento_ver",
                  "abastecimiento_crear",
                  "abastecimiento_anular"
                ])
              );
            } else if (!perms || perms.length === 0) {
              perms = defs?.permisos || [];
            }
            return {
              ...r,
              permisos: perms,
              alcancePorPermiso: r.alcancePorPermiso || defs?.alcancePorPermiso || {}
            };
          });
          setRoles(mapped);
          try {
            localStorage.setItem("barber_roles_db", JSON.stringify(mapped));
          } catch (e) {
            console.warn("Error guardando roles en localStorage:", e);
          }
        }
      })
      .catch((err) => {
        console.warn("[Roles] Usando roles locales por fallback:", err.message);
      });
  }, []);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const filteredRoles = roles
    .filter((role) => {
      const search = searchTerm.toLowerCase().trim();
      const matchSearch =
        search === "" ||
        role.nombre_rol.toLowerCase().includes(search) ||
        (role.descripcion || "").toLowerCase().includes(search);

      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "1" && role.estado === 1) ||
        (statusFilter === "0" && role.estado === 0);

      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      const valA = (a[sortField] ?? "").toString().toLowerCase();
      const valB = (b[sortField] ?? "").toString().toLowerCase();
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

  const hasActiveFilters = searchTerm !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
  };

  const resetForm = () => setFormData(emptyForm);

  const handleCreate = async () => {
    const payload = {
      nombre_rol: formData.nombre_rol.trim(),
      descripcion: formData.descripcion.trim(),
      estado: 1,
      permisos: formData.permisos || []
    };

    try {
      const res = await createRole(payload);
      const newRole = {
        ...payload,
        id_rol: res?.id_rol || Math.max(...roles.map((r) => r.id_rol), 0) + 1,
        fecha_creacion: new Date().toISOString().replace("T", " ").substring(0, 19),
        alcancePorPermiso: {}
      };
      const updatedRoles = [newRole, ...roles];
      setRoles(updatedRoles);
      try {
        localStorage.setItem("barber_roles_db", JSON.stringify(updatedRoles));
      } catch (e) {
        console.warn("Error guardando roles:", e);
      }
      window.dispatchEvent(
        new CustomEvent("barber_permissions_updated", {
          detail: { roleId: newRole.id_rol, permisos: newRole.permisos }
        })
      );
      setShowCreateModal(false);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.ROLES, newRole);
      toast.success("Rol creado con éxito.");
    } catch (err) {
      toast.error(err.message || "Error al crear el rol.");
    }
  };

  const handleEdit = async () => {
    if (!selectedRole) return;
    const isTargetAdmin = Number(selectedRole.id_rol) === 1 || (selectedRole.nombre_rol && selectedRole.nombre_rol.toLowerCase().trim() === "administrador");
    let safePerms = formData.permisos || selectedRole.permisos || [];
    if (isTargetAdmin) {
      safePerms = Array.from(new Set([...safePerms, "roles_ver", "roles_crear", "roles_editar", "roles_eliminar", "roles_asignar"]));
    }

    const payload = {
      nombre_rol: formData.nombre_rol.trim(),
      descripcion: formData.descripcion.trim(),
      permisos: safePerms
    };

    try {
      await updateRole(selectedRole.id_rol, payload);
      const updatedRoles = roles.map((role) =>
        role.id_rol === selectedRole.id_rol
          ? { ...role, ...payload }
          : role
      );
      setRoles(updatedRoles);

      try {
        localStorage.setItem("barber_roles_db", JSON.stringify(updatedRoles));
        const rawUser = localStorage.getItem("barber_current_user");
        if (rawUser) {
          const currentUser = JSON.parse(rawUser);
          if (Number(currentUser.id_rol) === Number(selectedRole.id_rol)) {
            currentUser.permisos = payload.permisos;
            localStorage.setItem("barber_current_user", JSON.stringify(currentUser));
          }
        }
      } catch (e) {
        console.warn("Error guardando roles o usuario:", e);
      }

      window.dispatchEvent(
        new CustomEvent("barber_permissions_updated", {
          detail: { roleId: selectedRole.id_rol, permisos: payload.permisos }
        })
      );

      setShowEditModal(false);
      setSelectedRole(null);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.ROLES, { id_rol: selectedRole.id_rol, ...payload });
      toast.success("Rol actualizado con éxito.");
    } catch (err) {
      toast.error(err.message || "Error al actualizar el rol.");
    }
  };

  const handleDelete = async () => {
    if (!selectedRole) return;
    try {
      await deleteRole(selectedRole.id_rol);
      const updatedRoles = roles.filter((role) => role.id_rol !== selectedRole.id_rol);
      setRoles(updatedRoles);
      try {
        localStorage.setItem("barber_roles_db", JSON.stringify(updatedRoles));
      } catch (e) {
        console.warn("Error guardando roles:", e);
      }
      window.dispatchEvent(
        new CustomEvent("barber_permissions_updated", {
          detail: { roleId: selectedRole.id_rol, permisos: [] }
        })
      );
      setShowDeleteModal(false);
      setSelectedRole(null);
      notifyDataChange(SYNC_ENTITIES.ROLES, { deleted: true, id_rol: selectedRole.id_rol });
      toast.success("Rol eliminado.");
    } catch (err) {
      toast.error(err.message || "Error al eliminar el rol.");
    }
  };

  const toggleStatus = async (roleId) => {
    const target = roles.find((r) => r.id_rol === roleId);
    if (!target) return;
    const nextEstado = target.estado === 1 ? 0 : 1;

    try {
      await updateRole(roleId, { estado: nextEstado });
      const updatedRoles = roles.map((role) =>
        role.id_rol === roleId ? { ...role, estado: nextEstado } : role
      );
      setRoles(updatedRoles);
      try {
        localStorage.setItem("barber_roles_db", JSON.stringify(updatedRoles));
      } catch (e) {
        console.warn("Error guardando roles:", e);
      }
      notifyDataChange(SYNC_ENTITIES.ROLES, { id_rol: roleId, estado: nextEstado });
      toast.success("Estado del rol actualizado.");
    } catch (err) {
      toast.error(err.message || "Error al actualizar estado del rol.");
    }
  };

  const handleExport = () => {
    const dataToExport = filteredRoles.map((role) => ({
      ID: role.id_rol,
      Rol: role.nombre_rol,
      Descripción: role.descripcion || "Sin descripción",
      "Permisos Asignados": (role.permisos || []).length,
      "Fecha Creación": role.fecha_creacion?.split(" ")[0] || "—",
      Estado: role.estado === 1 ? "Activo" : "Inactivo"
    }));

    exportToStyledExcel({
      data: dataToExport,
      fileName: "roles_sistema.xlsx",
      sheetName: "Roles",
      title: "Listado de Roles y Permisos",
      subtitle: `Exportado el ${new Date().toLocaleDateString("es-CO")}`
    });
    toast.success("Archivo Excel exportado con éxito.");
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (role) => {
    setSelectedRole(role);
    setFormData({
      nombre_rol: role.nombre_rol,
      descripcion: role.descripcion || "",
      estado: role.estado,
      permisos: role.permisos || []
    });
    setShowEditModal(true);
  };

  const openDetailModal = (role) => {
    setSelectedRole(role);
    setShowDetailModal(true);
  };

  const openDeleteModal = (role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const openDeactivateModal = (role) => {
    setSelectedRole(role);
    setShowDeactivateModal(true);
  };

  return {
    roles,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    hasActiveFilters,
    resetFilters,
    sortField,
    sortDir,
    handleSort,
    filteredRoles,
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
    selectedRole,
    setSelectedRole,
    resetForm,
    handleCreate,
    handleEdit,
    handleDelete,
    handleExport,
    toggleStatus,
    openCreateModal,
    openEditModal,
    openDetailModal,
    openDeleteModal,
    openDeactivateModal
  };
}
