import Modal from "../../shared/components/Modal";
import { useState } from "react";
import SearchableSelect from "../../shared/components/SearchableSelect";
import { availableLoyalties } from "../hooks/useClients";

export default function CreateClientModal({ isOpen, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    documento: "",
    correo: "",
    telefono: "",
    direccion: "",
    nivel_fidelidad: "Nuevo",
    autoriza_whatsapp: 0
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({ nombre: "", apellido: "", documento: "", correo: "", telefono: "", direccion: "", nivel_fidelidad: "Nuevo" });
  };

  if (!isOpen) return null;

  return (
    <Modal title="Crear Nuevo Cliente" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Nombre</label>
            <input
              type="text"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              placeholder="Ej: Pedro"
              className="w-full px-3.5 py-2.5 bg-input-background border border-border/70 hover:border-primary/50 focus:border-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder-muted-foreground text-xs sm:text-sm transition-all shadow-xs"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Apellido</label>
            <input
              type="text"
              name="apellido"
              value={formData.apellido}
              onChange={handleChange}
              placeholder="Ej: López"
              className="w-full px-3.5 py-2.5 bg-input-background border border-border/70 hover:border-primary/50 focus:border-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder-muted-foreground text-xs sm:text-sm transition-all shadow-xs"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Correo Electrónico</label>
          <input
            type="email"
            name="correo"
            value={formData.correo}
            onChange={handleChange}
            placeholder="Ej: pedro@example.com"
            className="w-full px-4 py-2 bg-input-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-foreground placeholder-muted-foreground"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Documento de Identidad</label>
            <input
              type="text"
              name="documento"
              maxLength={20}
              value={formData.documento}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9a-zA-Z-]/g, "");
                setFormData((prev) => ({ ...prev, documento: val }));
              }}
              placeholder="Ej: 1020304050"
              className="w-full px-3.5 py-2.5 bg-input-background border border-border/70 hover:border-primary/50 focus:border-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder-muted-foreground text-xs sm:text-sm transition-all shadow-xs"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Teléfono</label>
            <input
              type="tel"
              inputMode="numeric"
              name="telefono"
              maxLength={15}
              value={formData.telefono}
              onKeyDown={(e) => {
                const allowed = ["Backspace", "Delete", "Tab", "Escape", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
                if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
                if (!/^[0-9]$/.test(e.key)) {
                  e.preventDefault();
                }
              }}
              onChange={(e) => {
                const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 15);
                setFormData((prev) => ({ ...prev, telefono: onlyNums }));
              }}
              placeholder="Ej: 3001234567"
              className="w-full px-3.5 py-2.5 bg-input-background border border-border/70 hover:border-primary/50 focus:border-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder-muted-foreground text-xs sm:text-sm transition-all shadow-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Dirección</label>
          <input
            type="text"
            name="direccion"
            value={formData.direccion}
            onChange={handleChange}
            placeholder="Ej: Calle 10 # 5-20"
            className="w-full px-3.5 py-2.5 bg-input-background border border-border/70 hover:border-primary/50 focus:border-primary rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-foreground placeholder-muted-foreground text-xs sm:text-sm transition-all shadow-xs"
          />
        </div>

        <div>
          <SearchableSelect
            label="Nivel de Fidelidad"
            value={formData.nivel_fidelidad}
            onChange={(val) => setFormData((prev) => ({ ...prev, nivel_fidelidad: val }))}
            options={availableLoyalties.map((loyalty) => ({ value: loyalty, label: loyalty }))}
            searchable={false}
          />
        </div>

        <div className="p-3.5 rounded-2xl bg-secondary/30 border border-border/80 flex items-start gap-3">
          <input
            type="checkbox"
            id="modal_autoriza_whatsapp"
            name="autoriza_whatsapp"
            checked={Boolean(Number(formData.autoriza_whatsapp) === 1)}
            onChange={(e) => setFormData((prev) => ({ ...prev, autoriza_whatsapp: e.target.checked ? 1 : 0 }))}
            className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
          />
          <label htmlFor="modal_autoriza_whatsapp" className="text-xs text-foreground cursor-pointer select-none space-y-0.5">
            <span className="font-bold block">
              Autoriza recordatorios y gestión autónoma por WhatsApp
            </span>
            <span className="text-muted-foreground block text-[11px]">
              Permite recibir recordatorios automáticos con opciones interactivas (Confirmar, Cancelar o Reagendar).
            </span>
          </label>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            className="flex-1 py-2.5 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-90 transition-opacity shadow-xs cursor-pointer text-xs sm:text-sm"
          >
            Crear Cliente
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-secondary/80 border border-border text-foreground font-semibold rounded-xl hover:bg-secondary transition-colors cursor-pointer text-xs sm:text-sm"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
