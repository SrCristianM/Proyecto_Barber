import { useState } from "react";
import { ShoppingBag, Plus, Trash2, UserCheck, Calendar } from "lucide-react";
import Modal from "../../shared/components/Modal";
import FormFieldError from "../../shared/components/FormFieldError";
import SearchableSelect from "../../shared/components/SearchableSelect";
import NumericInput from "../../shared/components/NumericInput";
import { clients, users, saleStatuses, catalogItems } from "../hooks/useSales";
import { validateSaleForm } from "../validations/saleValidation";

export default function SaleFormModal({
  mode,
  formData,
  setFormData,
  onAddItem,
  onUpdateItemQuantity,
  onRemoveItem,
  onSubmit,
  onClose,
  clients: clientsProp,
  users: usersProp,
  catalogItems: catalogItemsProp
}) {
  const isCreate = mode === "create";
  const activeClients = (clientsProp && clientsProp.length > 0) ? clientsProp : clients;
  const activeUsers = (usersProp && usersProp.length > 0) ? usersProp : users;
  const activeCatalog = (catalogItemsProp && catalogItemsProp.length > 0) ? catalogItemsProp : catalogItems;

  const currentUser = activeUsers.find((u) => u.id_usuario === Number(formData.id_usuario)) || activeUsers[0];
  const [selectedCatalogId, setSelectedCatalogId] = useState(activeCatalog[0]?.id_item || activeCatalog[0]?.id || "");
  const [addQty, setAddQty] = useState("1");
  const [errors, setErrors] = useState({});

  const catalogOptions = (activeCatalog || []).map((c) => {
    const price = Number(c.precio_unitario ?? c.precio ?? 0);
    const tipo = c.tipo_item ?? c.tipo ?? "";
    const id = c.id_item ?? c.id ?? "";
    const stockInfo = (c.stock !== undefined && tipo === "Producto")
      ? (c.stock <= 3 ? ` (⚠️ Stock: ${c.stock})` : ` (Stock: ${c.stock})`)
      : "";
    return {
      value: id,
      label: `${tipo === "Servicio" ? "✂️" : "🛍️"} ${c.nombre} — $${price.toLocaleString("es-CO")}${stockInfo}`
    };
  });

  const handleAddNewItem = () => {
    const item = activeCatalog.find((c) => (c.id_item ?? c.id) === selectedCatalogId);
    if (!item) return;
    const qtyToAdd = Math.max(1, parseInt(addQty, 10) || 1);
    onAddItem(item, qtyToAdd);
    setAddQty("1");
    if (errors.detalles) {
      setErrors((prev) => ({ ...prev, detalles: null }));
    }
  };

  // Filtrar citas completadas reales que correspondan estrictamente al cliente seleccionado
  const clientCompletedAppointments = (() => {
    if (!formData.id_cliente) return [];
    try {
      const raw = localStorage.getItem("barber_appointments_db");
      const apts = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(apts)) return [];
      return apts.filter(
        (a) =>
          Number(a.id_cliente) === Number(formData.id_cliente) &&
          ["Completada", "Realizada"].includes(a.estado)
      );
    } catch {
      return [];
    }
  })();

  const appointmentOriginOptions = (() => {
    const base = [{ value: "directo", label: "Venta Directa en Mostrador (Sin cita previa)" }];
    if (!formData.id_cliente) {
      return [{ value: "directo", label: "Venta Directa en Mostrador (Sin cita previa)" }];
    }
    if (clientCompletedAppointments.length === 0) {
      return [{ value: "directo", label: "Venta Directa (Sin citas completadas registradas)" }];
    }
    clientCompletedAppointments.forEach((a) => {
      base.push({
        value: String(a.id_cita),
        label: `Cita #${a.id_cita} — ${(a.servicios || []).map((s) => s.nombre).join(" + ") || a.servicio_nombre || "Servicio"} (${a.fecha ? a.fecha.substring(0, 10) : ""} ${a.hora ? a.hora.substring(0, 5) : ""})`
      });
    });
    return base;
  })();

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanDetalles = (formData.detalles || []).map((d) => {
      const q = Math.max(1, parseInt(d.cantidad, 10) || 1);
      return {
        ...d,
        cantidad: q,
        subtotal: q * Number(d.precio_unitario || 0)
      };
    });
    const cleanTotal = cleanDetalles.reduce((sum, d) => sum + Number(d.subtotal), 0);
    const cleanFormData = { ...formData, detalles: cleanDetalles, total: cleanTotal };

    const result = validateSaleForm(cleanFormData);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setFormData(cleanFormData);
    onSubmit(cleanFormData);
  };

  return (
    <Modal
      title={isCreate ? "Registrar Nueva Venta" : "Editar Venta"}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Cabecera de la Venta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Cliente */}
          <div>
            <SearchableSelect
              label="Cliente"
              required
              options={activeClients.map((client) => ({
                value: client.id_cliente,
                label: `${client.nombre} ${client.apellido || ""}${client.documento ? ` (Doc: ${client.documento})` : ""}`.trim()
              }))}
              value={formData.id_cliente}
              onChange={(val) => {
                setFormData({ ...formData, id_cliente: Number(val) });
                if (errors.id_cliente) setErrors((prev) => ({ ...prev, id_cliente: null }));
              }}
              placeholder="Buscar o seleccionar cliente..."
              error={errors.id_cliente}
            />
          </div>

          {/* Usuario / Cajero (Contexto de Sesión) */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Cajero / Responsable <span className="text-xs text-muted-foreground font-normal">(Sesión Activa)</span>
            </label>
            <div className="flex items-center gap-2 px-3.5 py-2.5 bg-secondary/40 border border-border/80 rounded-xl text-foreground text-sm font-medium">
              <UserCheck className="h-4 w-4 text-primary" />
              <span>{currentUser?.nombre || "Usuario en Turno"}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Cita de Origen (Opcional - Validado para el cliente seleccionado) */}
          <div>
            <SearchableSelect
              label="Origen de la Venta (Cita Completada)"
              value={formData.id_cita ? String(formData.id_cita) : "directo"}
              onChange={(val) => {
                const aptId = val && val !== "directo" ? Number(val) : null;
                const chosenApt = aptId ? clientCompletedAppointments.find((a) => Number(a.id_cita) === aptId) : null;
                let newDetalles = [...formData.detalles];

                // Si seleccionó una cita real y no hay ítems agregados, cargar automáticamente los servicios de la cita
                if (chosenApt && formData.detalles.length === 0 && Array.isArray(chosenApt.servicios) && chosenApt.servicios.length > 0) {
                  newDetalles = chosenApt.servicios.map((s) => ({
                    tipo_item: "Servicio",
                    id_servicio: s.id_servicio,
                    id_producto: null,
                    cantidad: 1,
                    precio_unitario: Number(s.precio || 0),
                    subtotal: Number(s.precio || 0),
                    nombre: s.nombre
                  }));
                }

                const calculatedTotal = newDetalles.reduce((sum, d) => sum + Number(d.subtotal || 0), 0);
                setFormData({
                  ...formData,
                  id_cita: aptId,
                  detalles: newDetalles,
                  total: calculatedTotal || formData.total
                });
              }}
              options={appointmentOriginOptions}
              searchable={false}
            />
          </div>

          {/* Estado de la Venta */}
          {!isCreate ? (
            <div>
              <SearchableSelect
                label="Estado de la Venta"
                value={formData.estado}
                onChange={(val) => setFormData({ ...formData, estado: val })}
                options={saleStatuses.map((status) => ({ value: status, label: status }))}
                searchable={false}
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Estado Inicial
              </label>
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-secondary/20 border border-border/60 rounded-xl text-foreground text-sm font-medium">
                <span className="w-2 h-2 rounded-full bg-success"></span>
                <span>Completada (Facturación inmediata)</span>
              </div>
            </div>
          )}
        </div>

        {/* Sección: Detalle de Venta (venta_detalle) */}
        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" />
              Detalle de Facturación (Servicios y Productos) <span className="text-destructive">*</span>
            </h3>
          </div>

          {/* Selector para añadir ítem */}
          <div className="p-3.5 bg-secondary/30 rounded-xl border border-border/70 mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Agregar al Carrito de Cobro
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-8">
                <SearchableSelect
                  label="Ítem del Catálogo (Servicio / Producto)"
                  options={catalogOptions}
                  value={selectedCatalogId}
                  onChange={(val) => setSelectedCatalogId(val)}
                  placeholder="Buscar servicio o producto..."
                />
              </div>

              <div className="sm:col-span-2">
                <NumericInput
                  label="Cantidad"
                  name="addQty"
                  id="addQty"
                  min={1}
                  allowDecimal={false}
                  value={addQty}
                  onChange={(val) => setAddQty(val)}
                  onBlur={() => {
                    if (!addQty || parseInt(addQty, 10) < 1) setAddQty("1");
                  }}
                  placeholder="1"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={handleAddNewItem}
                  className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar
                </button>
              </div>
            </div>
          </div>

          {/* Tabla de Detalle */}
          {formData.detalles.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-4 border border-dashed border-destructive/40 rounded-xl bg-destructive/5 text-destructive text-xs">
              <span>Debes agregar al menos un servicio o producto a la venta.</span>
            </div>
          ) : (
            <div className="border border-border rounded-xl overflow-hidden bg-card">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground">
                  <tr>
                    <th className="text-left py-2 px-3">Tipo</th>
                    <th className="text-left py-2 px-3">Concepto</th>
                    <th className="text-center py-2 px-3 w-20">Cantidad</th>
                    <th className="text-right py-2 px-3 w-28">Precio Unit.</th>
                    <th className="text-right py-2 px-3 w-28">Subtotal</th>
                    <th className="text-center py-2 px-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {formData.detalles.map((det, index) => (
                    <tr key={det.id_venta_detalle || index} className="hover:bg-accent/30 transition-colors">
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            det.tipo_item === "Servicio"
                              ? "bg-primary/10 text-primary"
                              : "bg-blue-500/10 text-blue-500"
                          }`}
                        >
                          {det.tipo_item}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-foreground">{det.nombre_item || det.nombre}</td>
                      <td className="py-2.5 px-3 text-center">
                        <NumericInput
                          name={`qty-${index}`}
                          id={`qty-${index}`}
                          min={1}
                          allowDecimal={false}
                          value={det.cantidad}
                          onChange={(val) => onUpdateItemQuantity(index, val)}
                          onBlur={() => {
                            if (!det.cantidad || parseInt(det.cantidad, 10) < 1) {
                              onUpdateItemQuantity(index, 1);
                            }
                          }}
                          className="w-16 mx-auto text-center"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right text-muted-foreground">
                        ${Number(det.precio_unitario).toLocaleString("es-CO")}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-foreground">
                        ${Number(det.subtotal).toLocaleString("es-CO")}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => onRemoveItem(index)}
                          className="p-1 text-destructive hover:bg-destructive/10 rounded transition-colors cursor-pointer"
                          title="Eliminar línea"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-secondary/40 border-t border-border">
                  <tr>
                    <td colSpan={4} className="py-3 px-3 text-right font-bold text-foreground text-sm">
                      Total Factura:
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-primary text-base">
                      ${Number(formData.total).toLocaleString("es-CO")}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          <FormFieldError error={errors.detalles} />
        </div>

        {/* Estado de la Venta (Universal al final) */}
        <div>
          <SearchableSelect
            label="Estado"
            value={formData.estado || "Activa"}
            onChange={(val) => setFormData((prev) => ({ ...prev, estado: val }))}
            options={[
              { value: "Activa", label: "Activa / Registrada (Factura válida)" },
              { value: "Anulada", label: "Anulada" }
            ]}
            searchable={false}
          />
        </div>

        {/* Botones de acción */}
        <div className="flex gap-3 pt-3 border-t border-border">
          <button
            type="submit"
            disabled={formData.detalles.length === 0}
            className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity font-semibold text-sm shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreate ? "Finalizar Venta" : "Guardar Cambios"}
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
