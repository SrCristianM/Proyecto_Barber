import { Lock, Eye, EyeOff } from "lucide-react";
import { usePasswordVisibility } from "../hooks/usePasswordVisibility";
import FormFieldError from "../../admin/shared/components/FormFieldError";

export default function PasswordInput({
  id,
  name,
  label,
  value,
  onChange,
  placeholder = "••••••••",
  error,
  required = false,
  helperBadge,
  autoComplete = "current-password",
  isRegister = false,
  isSubmitted = false
}) {
  const { visible, toggle } = usePasswordVisibility();

  // En registro activo, mantenemos type="text" con máscara de seguridad CSS (WebkitTextSecurity)
  // hasta que el usuario confirme y complete efectivamente el registro.
  // Esto previene al 100% que Chromium/Edge active heurísticas de "Guardar/Actualizar contraseña"
  // si el usuario abandona el formulario, hace clic en "Inicia sesión aquí" o navega sin registrarse.
  const inputType = isRegister && !isSubmitted ? "text" : visible ? "text" : "password";
  const maskStyle =
    isRegister && !isSubmitted && !visible
      ? { WebkitTextSecurity: "disc", textSecurity: "disc" }
      : undefined;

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
        <div
          className={`absolute left-3.5 pointer-events-none transition-colors duration-200 ${
            error
              ? "text-[#F87171]"
              : "text-[#6E6960] group-focus-within:text-[#C9A24A]"
          }`}
        >
          <Lock className="w-4 h-4" />
        </div>

        <input
          id={id}
          name={name ?? id}
          type={inputType}
          style={maskStyle}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className="w-full h-full pl-10 pr-11 bg-transparent focus:outline-none text-[#F5F2EB] text-xs sm:text-sm placeholder:text-[#6E6960]"
          placeholder={placeholder}
        />

        <button
          type="button"
          onClick={toggle}
          className="absolute right-3 p-1.5 rounded-lg text-[#6E6960] hover:text-[#DFBC6A] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A24A] transition-colors duration-150 cursor-pointer"
          aria-label={visible ? "Ocultar contraseña" : "Ver contraseña"}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>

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
