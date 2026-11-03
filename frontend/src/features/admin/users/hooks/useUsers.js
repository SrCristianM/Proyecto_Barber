import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { ROLES } from "../../../../shared/types/database";
import { getStoredUsers, saveStoredUsers } from "../../../auth/services/authService";
import { exportToStyledExcel } from "../../../../shared/utils/excelExporter";
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus,
  resendInvitation
} from "../services/usersService";
import { getRoles } from "../../roles/services/rolesService";
import { notifyDataChange, useDataSync, SYNC_ENTITIES } from "../../../../shared/services/dataSyncService";

export const availableRoles = ROLES;

const emptyForm = { nombre: "", apellido: "", documento: "", correo: "", telefono: "", id_rol: 3, contrasena: "", estado: 1 };

export function useUsers() {
  const [users, setUsers] = useState(() => getStoredUsers());
  const [roles, setRoles] = useState(() => {
    try {
      const stored = localStorage.getItem("barber_roles_db");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return ROLES;
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | '1' | '0'
  const [roleFilter, setRoleFilter] = useState("all"); // 'all' | id_rol
  const [sortField, setSortField] = useState("nombre");
  const [sortDir, setSortDir] = useState("asc");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deleteConflict, setDeleteConflict] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const fetchRolesList = useCallback(async () => {
    try {
      const data = await getRoles();
      if (Array.isArray(data) && data.length > 0) {
        setRoles(data);
        try {
          localStorage.setItem("barber_roles_db", JSON.stringify(data));
        } catch {}
      }
    } catch (err) {
      console.warn("[Users] Usando roles locales:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchRolesList();
  }, [fetchRolesList]);

  useDataSync([SYNC_ENTITIES.ROLES], fetchRolesList);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const getRoleName = (id_rol) => {
    const r = roles.find((role) => role.id_rol === Number(id_rol)) || ROLES.find((role) => role.id_rol === Number(id_rol));
    return r ? r.nombre_rol : "Sin Rol";
  };

  const filteredUsers = users
    .filter((user) => {
      const fullName = `${user.nombre} ${user.apellido}`.toLowerCase();
      const search = searchTerm.toLowerCase().trim();
      const matchesSearch =
        search === "" ||
        fullName.includes(search) ||
        user.correo.toLowerCase().includes(search) ||
        (user.telefono || "").includes(search) ||
        (user.documento && user.documento.toLowerCase().includes(search));

      const matchesStatus =
        statusFilter === "all"
          ? (user.eliminado !== 1 && user.eliminado !== true)
          : statusFilter === "1"
          ? (user.estado === 1 && !user.eliminado)
          : statusFilter === "0"
          ? (user.estado === 0 && !user.eliminado)
          : statusFilter === "archived"
          ? (user.eliminado === 1 || user.eliminado === true)
          : true;

      const matchesRole =
        roleFilter === "all" || String(user.id_rol) === String(roleFilter);

      return matchesSearch && matchesStatus && matchesRole;
    })
    .sort((a, b) => {
      const valA = (a[sortField] ?? "").toString().toLowerCase();
      const valB = (b[sortField] ?? "").toString().toLowerCase();
      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });

  const hasActiveFilters = searchTerm !== "" || statusFilter !== "all" || roleFilter !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setRoleFilter("all");
  };

  const resetForm = () => setFormData(emptyForm);

  const fetchUsersList = useCallback(async () => {
    try {
      const data = await getUsers();
      if (Array.isArray(data)) {
        setUsers(data);
        saveStoredUsers(data);
      }
    } catch (err) {
      console.warn("[Users] Usando usuarios locales por fallback:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchUsersList();
  }, [fetchUsersList]);

  useDataSync([SYNC_ENTITIES.USERS], fetchUsersList);

  const handleCreate = async () => {
    const payload = {
      nombre: formData.nombre.trim(),
      apellido: formData.apellido.trim(),
      documento: formData.documento ? formData.documento.trim() : null,
      correo: formData.correo.trim(),
      telefono: formData.telefono ? formData.telefono.trim() : null,
      id_rol: Number(formData.id_rol),
      estado: formData.estado !== undefined ? Number(formData.estado) : 1
    };

    try {
      const created = await createUser(payload);
      const newUser = {
        ...payload,
        id_usuario: created?.id_usuario || Math.max(...users.map((u) => u.id_usuario), 0) + 1,
        rol: getRoleName(payload.id_rol),
        cuenta_activada: 0,
        token_invitacion: created?.token_invitacion || "pending",
        fecha_registro: new Date().toISOString().replace("T", " ").substring(0, 19)
      };
      const updated = [newUser, ...users];
      setUsers(updated);
      saveStoredUsers(updated);
      setShowCreateModal(false);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.USERS);
      if (payload.id_rol === 4) notifyDataChange(SYNC_ENTITIES.CLIENTS);
      if (payload.id_rol === 3) notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Usuario creado. Se ha enviado una invitación por correo para activar su cuenta.");

      if (created?.activationUrl) {
        try {
          await navigator.clipboard.writeText(created.activationUrl);
          toast.info("Enlace de activación copiado al portapapeles");
        } catch (_) {}
      }
      fetchUsersList();
    } catch (err) {
      toast.error(err.message || "Error al crear el usuario.");
    }
  };

  const handleResendInvitation = async (user) => {
    try {
      const res = await resendInvitation(user.id_usuario);
      toast.success(res?.message || `Invitación reenviada exitosamente a ${user.correo}`);
      if (res?.activationUrl) {
        try {
          await navigator.clipboard.writeText(res.activationUrl);
          toast.info("Enlace de activación copiado al portapapeles");
        } catch (_) {}
      }
      fetchUsersList();
    } catch (err) {
      toast.error(err.message || "No se pudo reenviar la invitación.");
    }
  };

  const handleEdit = async () => {
    if (!selectedUser) return;
    const payload = {
      nombre: formData.nombre.trim(),
      apellido: formData.apellido.trim(),
      documento: formData.documento ? formData.documento.trim() : null,
      correo: formData.correo.trim(),
      telefono: formData.telefono ? formData.telefono.trim() : null,
      id_rol: Number(formData.id_rol)
    };
    if (formData.contrasena) {
      payload.contrasena = formData.contrasena;
    }

    try {
      await updateUser(selectedUser.id_usuario, payload);
      const updated = users.map((user) =>
        user.id_usuario === selectedUser.id_usuario
          ? {
              ...user,
              ...payload,
              rol: getRoleName(payload.id_rol)
            }
          : user
      );
      setUsers(updated);
      saveStoredUsers(updated);
      setShowEditModal(false);
      const oldRol = selectedUser.id_rol;
      setSelectedUser(null);
      resetForm();
      notifyDataChange(SYNC_ENTITIES.USERS);
      if (payload.id_rol === 4 || oldRol === 4) notifyDataChange(SYNC_ENTITIES.CLIENTS);
      if (payload.id_rol === 3 || oldRol === 3) notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Usuario actualizado correctamente.");
    } catch (err) {
      toast.error(err.message || "Error al actualizar el usuario.");
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    try {
      await deleteUser(selectedUser.id_usuario);
      const updated = users.filter((user) => user.id_usuario !== selectedUser.id_usuario);
      setUsers(updated);
      saveStoredUsers(updated);
      const deletedUser = selectedUser;
      setShowDeleteModal(false);
      setSelectedUser(null);
      notifyDataChange(SYNC_ENTITIES.USERS);
      if (deletedUser.id_rol === 4) notifyDataChange(SYNC_ENTITIES.CLIENTS);
      if (deletedUser.id_rol === 3) notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Usuario eliminado exitosamente.");
    } catch (err) {
      setShowDeleteModal(false);
      const isRefConflict =
        err.message?.toLowerCase().includes("históricos") ||
        err.message?.toLowerCase().includes("referenciado") ||
        err.message?.toLowerCase().includes("asociados") ||
        err.status === 409;

      if (isRefConflict) {
        setDeleteConflict({
          user: selectedUser,
          message: err.message
        });
      } else {
        toast.error(err.message || "Error al eliminar el usuario.");
        setSelectedUser(null);
      }
    }
  };

  const handleArchiveDelete = async (userToArchive) => {
    const target = userToArchive || deleteConflict?.user || selectedUser;
    if (!target) return;
    try {
      await deleteUser(target.id_usuario, { preserveHistory: true });
      const updated = users.filter((user) => user.id_usuario !== target.id_usuario);
      setUsers(updated);
      saveStoredUsers(updated);
      setDeleteConflict(null);
      setShowDeleteModal(false);
      setSelectedUser(null);

      notifyDataChange(SYNC_ENTITIES.USERS);
      if (target.id_rol === 4) notifyDataChange(SYNC_ENTITIES.CLIENTS);
      if (target.id_rol === 3) notifyDataChange(SYNC_ENTITIES.BARBERS);

      toast.success(`Cuenta de "${target.nombre} ${target.apellido}" retirada del sistema. Todo su historial contable se conserva intacto.`);
    } catch (err) {
      toast.error(err.message || "Error al retirar la cuenta del usuario.");
    }
  };

  const handleCascadeDelete = async (userToDelete) => {
    const target = userToDelete || deleteConflict?.user || selectedUser;
    if (!target) return;
    try {
      await deleteUser(target.id_usuario, true);
      const updated = users.filter((user) => user.id_usuario !== target.id_usuario);
      setUsers(updated);
      saveStoredUsers(updated);
      setDeleteConflict(null);
      setShowDeleteModal(false);
      setSelectedUser(null);

      notifyDataChange(SYNC_ENTITIES.USERS);
      if (target.id_rol === 4) notifyDataChange(SYNC_ENTITIES.CLIENTS);
      if (target.id_rol === 3) notifyDataChange(SYNC_ENTITIES.BARBERS);
      notifyDataChange(SYNC_ENTITIES.APPOINTMENTS);
      notifyDataChange(SYNC_ENTITIES.SALES);

      toast.success(`Usuario "${target.nombre} ${target.apellido}" y todos sus registros han sido eliminados en cascada.`);
    } catch (err) {
      toast.error(err.message || "Error al eliminar usuario en cascada.");
    }
  };

  const toggleStatus = async (userId) => {
    try {
      const targetUser = users.find((u) => u.id_usuario === userId);
      const newStatus = targetUser?.estado === 1 ? 0 : 1;
      await toggleUserStatus(userId, newStatus);
      const updated = users.map((user) =>
        user.id_usuario === userId ? { ...user, estado: newStatus } : user
      );
      setUsers(updated);
      saveStoredUsers(updated);
      notifyDataChange(SYNC_ENTITIES.USERS);
      if (targetUser?.id_rol === 4) notifyDataChange(SYNC_ENTITIES.CLIENTS);
      if (targetUser?.id_rol === 3) notifyDataChange(SYNC_ENTITIES.BARBERS);
      toast.success("Estado del usuario modificado.");
    } catch (err) {
      toast.error(err.message || "Error al cambiar estado del usuario.");
    }
  };

  const handleExport = () => {
    exportToStyledExcel({
      title: "REPORTE OFICIAL DE USUARIOS",
      subtitle: `Exportado el ${new Date().toLocaleDateString("es-CO")} - Tu Turno Barber ERP`,
      filename: `usuarios_${new Date().toISOString().split("T")[0]}.xls`,
      columns: [
        { header: "ID", key: "id_usuario", width: 10, type: "number" },
        { header: "Nombre", key: "nombre", width: 20 },
        { header: "Apellido", key: "apellido", width: 20 },
        { header: "Documento", key: "documento", width: 18 },
        { header: "Correo Electrónico", key: "correo", width: 30 },
        { header: "Teléfono", key: "telefono", width: 18 },
        { header: "Rol", key: "rol", width: 18 },
        { header: "Estado", key: "estado_nombre", width: 14 },
        { header: "Fecha Registro", key: "fecha_registro", width: 20 }
      ],
      data: filteredUsers.map((u) => ({
        ...u,
        documento: u.documento || "—",
        telefono: u.telefono || "—",
        rol: getRoleName(u.id_rol),
        estado_nombre: u.estado === 1 ? "Activo" : "Inactivo"
      }))
    });
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      nombre: user.nombre,
      apellido: user.apellido,
      documento: user.documento || "",
      correo: user.correo,
      telefono: user.telefono || "",
      id_rol: user.id_rol,
      contrasena: ""
    });
    setShowEditModal(true);
  };

  const openDetailModal = (user) => {
    setSelectedUser(user);
    setShowDetailModal(true);
  };

  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const openDeactivateModal = (user) => {
    setSelectedUser(user);
    setShowDeactivateModal(true);
  };

  return {
    users,
    roles,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    hasActiveFilters,
    resetFilters,
    sortField,
    sortDir,
    handleSort,
    filteredUsers,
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
    deleteConflict,
    setDeleteConflict,
    selectedUser,
    setSelectedUser,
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
    getRoleName,
    handleResendInvitation,
    handleCascadeDelete,
    handleArchiveDelete
  };
}
