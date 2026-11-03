import { useState } from "react";
import { Mail, ShieldCheck } from "lucide-react";
import Modal from "../../shared/components/Modal";
import FormFieldError from "../../shared/components/FormFieldError";
import SearchableSelect from "../../shared/components/SearchableSelect";
import { availableRoles } from "../hooks/useUsers";
import { validateUserForm } from "../validations/userValidation";
import { DOCUMENT_TYPES } from "../../../../shared/constants/documentTypes";

export default function UserFormModal({ mode, formData, setFormData, onSubmit, onClose, roles = [] }) {
  const isCreate = mode === "create";
  const [errors, setErrors] = useState({});

  const roleList = Array.isArray(roles) && roles.length > 0 ? roles : availableRoles;
  const roleOptions = roleList
    .filter((r) => r.estado === 1 || r.estado === undefined)
    .map((role) => ({
      value: role.id_rol,
      label: role.nombre_rol
    }));

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateUserForm(formData, isCreate);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit();
  };

  return (
    <Modal title={isCreate ? "Crear Nuevo Usuario" : "Editar Usuario"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* DOCUMENTO DE IDENTIDAD DE PRIMER CAMPO */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 bg-secondary/20 border border-border/80 rounded-2xl">
          <div className="sm:col-span-5">
            <SearchableSelect
              label="Tipo de Documento"
              value={formData.tipo_documento || "CC"}
              onChange={(val) => handleChange("tipo_documento", val)}
              options={DOCUMENT_TYPES}
              searchable={false}
            />
          </div>

          <div className="sm:col-span-7">
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Número de Documento
            </label>
            <input
              type="text"
              name="documento"
              id="documento"
              maxLength={20}
              value={formData.documento || ""}
              onChange={(e) => handleChange("documento", e.target.value)}
              className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
                errors.documento
                  ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                  : "border-input focus:ring-2 focus:ring-primary"
              }`}
              placeholder="Ej: 1020304050"
              autoFocus
            />
            <FormFieldError error={errors.documento} />
          </div>
        </div>

        {/* Nombres y Apellidos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Nombre <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              name="nombre"
              id="nombre"
              maxLength={80}
              value={formData.nombre}
              onChange={(e) => handleChange("nombre", e.target.value)}
              className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
                errors.nombre
                  ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                  : "border-input focus:ring-2 focus:ring-primary"
              }`}
              placeholder="Ej: Juan"
            />
            <FormFieldError error={errors.nombre} />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Apellido <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              name="apellido"
              id="apellido"
              maxLength={80}
              value={formData.apellido}
              onChange={(e) => handleChange("apellido", e.target.value)}
              className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
                errors.apellido
                  ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                  : "border-input focus:ring-2 focus:ring-primary"
              }`}
              placeholder="Ej: Pérez"
            />
            <FormFieldError error={errors.apellido} />
          </div>
        </div>

        {/* Correo Electrónico */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Correo Electrónico <span className="text-destructive">*</span>
          </label>
          <input
            type="email"
            name="correo"
            id="correo"
            maxLength={120}
            value={formData.correo}
            onChange={(e) => handleChange("correo", e.target.value)}
            className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
              errors.correo
                ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                : "border-input focus:ring-2 focus:ring-primary"
            }`}
            placeholder="correo@ejemplo.com"
          />
          <FormFieldError error={errors.correo} />
        </div>

        {/* Teléfono y Rol */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Teléfono</label>
            <input
              type="tel"
              inputMode="numeric"
              name="telefono"
              id="telefono"
              maxLength={15}
              value={formData.telefono || ""}
              onKeyDown={(e) => {
                const allowed = ["Backspace", "Delete", "Tab", "Escape", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
                if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
                if (!/^[0-9]$/.test(e.key)) {
                  e.preventDefault();
                }
              }}
              onChange={(e) => {
                const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 15);
                handleChange("telefono", onlyNums);
              }}
              className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
                errors.telefono
                  ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                  : "border-input focus:ring-2 focus:ring-primary"
              }`}
              placeholder="Ej: 3001234567"
            />
            <FormFieldError error={errors.telefono} />
          </div>

          <div>
            <SearchableSelect
              label="Rol en el Sistema"
              required
              options={roleOptions}
              value={formData.id_rol}
              onChange={(val) => handleChange("id_rol", Number(val))}
              placeholder="Seleccionar rol de usuario..."
              error={errors.id_rol}
            />
          </div>
        </div>

        {isCreate ? (
          <div className="p-3.5 bg-primary/10 border border-primary/20 rounded-2xl flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Mail className="h-4 w-4" />
            </div>
            <div className="text-xs">
              <p className="font-semibold text-foreground text-sm">Flujo de Invitación por Correo Electrónico</p>
              <p className="text-muted-foreground mt-0.5 leading-relaxed">
                Por privacidad y seguridad, no es necesario asignar una contraseña manual. Al guardar, el sistema enviará automáticamente una invitación por correo con un enlace seguro para que el usuario configure su propia contraseña y active su cuenta.
              </p>
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Nueva Contraseña (Opcional)
            </label>
            <input
              type="password"
              name="contrasena"
              id="contrasena"
              maxLength={255}
              value={formData.contrasena || ""}
              onChange={(e) => handleChange("contrasena", e.target.value)}
              className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
                errors.contrasena
                  ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                  : "border-input focus:ring-2 focus:ring-primary"
              }`}
              placeholder="Dejar en blanco para mantener la contraseña actual"
            />
            <FormFieldError error={errors.contrasena} />
          </div>
        )}

        {/* Estado del Usuario (Universal al final) */}
        <div>
          <SearchableSelect
            label="Estado"
            value={formData.estado !== undefined ? formData.estado : 1}
            onChange={(val) => handleChange("estado", Number(val))}
            options={[
              { value: 1, label: "Activo (Acceso habilitado al sistema)" },
              { value: 0, label: "Inactivo (Acceso suspendido)" }
            ]}
            searchable={false}
          />
        </div>

        <div className="flex gap-3 pt-3 border-t border-border">
          <button
            type="submit"
            className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity font-semibold text-sm shadow-xs cursor-pointer flex items-center justify-center gap-2"
          >
            {isCreate ? (
              <>
                <Mail className="h-4 w-4" />
                Crear y Enviar Invitación
              </>
            ) : (
              "Guardar Cambios"
            )}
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
