import { Mail, User, Phone, FileText } from "lucide-react";
import FormFieldError from "../../admin/shared/components/FormFieldError";

export default function FormInput({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  onKeyDown,
  placeholder,
  error,
  required = false,
  icon,
  helperBadge,
  maxLength,
  inputMode,
  autoComplete
}) {
  const getIcon = () => {
    if (icon) return icon;
    if (type === "email" || id === "correo") return <Mail className="w-4 h-4" />;
    if (id === "nombre" || id === "apellido") return <User className="w-4 h-4" />;
    if (type === "tel" || id === "telefono") return <Phone className="w-4 h-4" />;
    if (id === "documento") return <FileText className="w-4 h-4" />;
    return null;
  };

  const isPhone = type === "tel" || id === "telefono" || name === "telefono";

  const handleKeyDown = (e) => {
    // If a custom onKeyDown handler is provided, execute it first
    if (onKeyDown) {
      onKeyDown(e);
      if (e.defaultPrevented) return;
    }

    if (isPhone) {
      const allowed = [
        "Backspace",
        "Delete",
        "Tab",
        "Escape",
        "Enter",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End"
      ];
      if (allowed.includes(e.key) || e.ctrlKey || e.metaKey) return;
      if (!/^[0-9]$/.test(e.key)) {
        e.preventDefault();
      }
    }
  };

  const handleInputChange = (e) => {
    if (isPhone) {
      const cleaned = e.target.value.replace(/\D/g, "").slice(0, 15);
      e.target.value = cleaned;
    }
    onChange?.(e);
  };

  const inputIcon = getIcon();

  return (
    <div className="space-y-1.5 group">
      <div className="flex items-center justify-between gap-2 min-h-[22px]">
        <label
          htmlFor={id}
          className={`block font-editorial-mono text-[0.66rem] font-medium uppercase tracking-[0.18em] transition-colors duration-200 ${
            error
              ? "text-[#F87171]"
              : "text-[#A19B90] group-focus-within:text-[#DFBC6A]"
          }`}
        >
          {label} {required && <span className="text-[#C9A24A]">*</span>}
        </label>
        {helperBadge && (
          <span className="font-editorial-mono text-[0.58rem] font-medium uppercase tracking-[0.14em] px-1.5 py-0.5 rounded-md bg-[#C9A24A]/10 text-[#DFBC6A] border border-[#C9A24A]/25 select-none transition-colors">
            {helperBadge}
          </span>
        )}
      </div>

      <div
        className={`auth-field-shell relative flex items-center h-[48px] min-h-[48px] rounded-xl bg-[#0B0B0E] border overflow-hidden transition-[border-color,background-color,box-shadow] duration-200 ${
          error
            ? "border-[#F87171]/75 focus-within:border-[#F87171] focus-within:shadow-[0_0_0_3px_rgba(248,113,113,0.14)]"
            : "border-[#F5F2EB]/12 hover:border-[#F5F2EB]/22 focus-within:border-[#C9A24A]/60 focus-within:bg-[#0D0D11] focus-within:shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
        }`}
      >
        {inputIcon && (
          <div
            className={`absolute left-3.5 pointer-events-none transition-colors duration-200 ${
              error
                ? "text-[#F87171]"
                : "text-[#6E6960] group-focus-within:text-[#C9A24A]"
            }`}
          >
            {inputIcon}
          </div>
        )}

        <input
          id={id}
          name={name ?? id}
          type={type}
          inputMode={inputMode || (isPhone ? "numeric" : undefined)}
          maxLength={maxLength || (isPhone ? 15 : undefined)}
          autoComplete={autoComplete}
          value={value}
          onKeyDown={handleKeyDown}
          onChange={handleInputChange}
          className={`w-full h-full bg-transparent focus:outline-none text-[#F5F2EB] text-xs sm:text-sm placeholder:text-[#6E6960] ${
            inputIcon ? "pl-10 pr-4" : "px-4"
          }`}
          placeholder={isPhone && !placeholder ? "Ej: 3001234567" : placeholder}
        />

        {/* Animated bottom brass focus rail */}
        {!error && (
          <span
            aria-hidden="true"
            className="auth-focus-rail pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#C9A24A] via-[#DFBC6A] to-[#C9A24A]"
          />
        )}
      </div>

      <FormFieldError error={error} />
    </div>
  );
}
