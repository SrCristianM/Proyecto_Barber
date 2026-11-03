import { useState } from "react";
import Modal from "../../shared/components/Modal";
import FormFieldError from "../../shared/components/FormFieldError";
import SearchableSelect from "../../shared/components/SearchableSelect";
import NumericInput from "../../shared/components/NumericInput";
import { availableLoyalties } from "../hooks/useClients";
import { validateClientForm } from "../validations/clientValidation";
import { DOCUMENT_TYPES } from "../../../../shared/constants/documentTypes";

export default function ClientFormModal({ mode, formData, setFormData, onSubmit, onClose }) {
  const isCreate = mode === "create";
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateClientForm(formData);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit();
  };

  return (
    <Modal title={isCreate ? "Crear Nuevo Cliente" : "Editar Cliente"} onClose={onClose}>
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
              onChange={(e) => handleChange("documento", e.target.value.replace(/[^0-9a-zA-Z-]/g, ""))}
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
              placeholder="Ej: Pedro"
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
              placeholder="Ej: López"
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

        {/* Contraseña de acceso para el portal del cliente (Solo al crear) */}
        {isCreate && (
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Contraseña de Acceso al Portal <span className="text-xs text-muted-foreground font-normal">(Por defecto: Cliente123*)</span>
            </label>
            <input
              type="text"
              name="contrasena"
              id="contrasena"
              maxLength={50}
              value={formData.contrasena || ""}
              onChange={(e) => handleChange("contrasena", e.target.value)}
              className="w-full px-3.5 py-2.5 bg-input-background border border-input rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-foreground text-sm"
              placeholder="Cliente123* (Personalizar o dejar vacío)"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Permite a este cliente iniciar sesión con este correo y contraseña para agendar citas.
            </p>
          </div>
        )}

        {/* Teléfono y Dirección */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <NumericInput
              label="Teléfono"
              name="telefono"
              id="telefono"
              maxLength={15}
              allowDecimal={false}
              value={formData.telefono || ""}
              onChange={(val) => handleChange("telefono", val)}
              error={errors.telefono}
              placeholder="Ej: 3001234567"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Dirección de Residencia</label>
            <input
              type="text"
              name="direccion"
              id="direccion"
              maxLength={255}
              value={formData.direccion || ""}
              onChange={(e) => handleChange("direccion", e.target.value)}
              className={`w-full px-3.5 py-2.5 bg-input-background border rounded-xl focus:outline-none text-foreground text-sm transition-all ${
                errors.direccion
                  ? "border-destructive focus:ring-2 focus:ring-destructive/30"
                  : "border-input focus:ring-2 focus:ring-primary"
              }`}
              placeholder="Ej: Calle 10 # 5-20"
            />
            <FormFieldError error={errors.direccion} />
          </div>
        </div>

        {/* Nivel de Fidelidad */}
        {!isCreate ? (
          <div>
            <SearchableSelect
              label="Nivel de Fidelidad"
              options={availableLoyalties.map((loyalty) => ({ value: loyalty, label: loyalty }))}
              value={formData.nivel_fidelidad}
              onChange={(val) => handleChange("nivel_fidelidad", val)}
              placeholder="Seleccionar nivel..."
            />
          </div>
        ) : (
          <div className="flex items-center justify-between p-3.5 bg-secondary/30 rounded-xl border border-border/60">
            <span className="text-xs font-medium text-muted-foreground">Nivel de fidelidad inicial:</span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              ● Nuevo (Automático)
            </span>
          </div>
        )}

        {/* Autorización WhatsApp para recordatorios autónomos */}
        <div className="p-3.5 rounded-2xl bg-secondary/30 border border-border/80 flex items-start gap-3">
          <input
            type="checkbox"
            id="autoriza_whatsapp"
            name="autoriza_whatsapp"
            checked={Boolean(Number(formData.autoriza_whatsapp) === 1 || formData.autoriza_whatsapp === true)}
            onChange={(e) => handleChange("autoriza_whatsapp", e.target.checked ? 1 : 0)}
            className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
          />
          <label htmlFor="autoriza_whatsapp" className="text-xs text-foreground cursor-pointer select-none space-y-0.5">
            <span className="font-bold block">
              Autoriza recordatorios y gestión autónoma por WhatsApp
            </span>
            <span className="text-muted-foreground block text-[11px]">
              Permite al sistema enviar recordatorios automáticos con opciones interactivas para confirmar, cancelar o reagendar turnos.
            </span>
          </label>
        </div>

        {/* Estado del Cliente (Universal al final) */}
        <div>
          <SearchableSelect
            label="Estado"
            value={formData.estado !== undefined ? formData.estado : 1}
            onChange={(val) => handleChange("estado", Number(val))}
            options={[
              { value: 1, label: "Activo (Habilitado para citas y servicios)" },
              { value: 0, label: "Inactivo" }
            ]}
            searchable={false}
          />
        </div>

        <div className="flex gap-3 pt-3 border-t border-border">
          <button
            type="submit"
            className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity font-semibold text-sm shadow-xs cursor-pointer"
          >
            {isCreate ? "Crear Cliente" : "Guardar Cambios"}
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
