import { Check, ShieldCheck, ShieldAlert, Shield, Lock } from "lucide-react";

/**
 * Calcula el nivel de seguridad de una contraseña (0 a 4)
 * y evalúa cada criterio de complejidad de forma individual.
 */
export function calculatePasswordStrength(password) {
  if (!password || password.length === 0) {
    return {
      score: 0,
      label: "Sin ingresar",
      colorClass: "bg-white/10",
      textColor: "text-[#6E6960]",
      borderClass: "border-white/10",
      glowStyle: "none",
      criteria: {
        hasMinLength: false,
        hasUpper: false,
        hasLower: false,
        hasNumber: false,
        hasSpecial: false,
      }
    };
  }

  const criteria = {
    hasMinLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  let metCount = 0;
  if (criteria.hasMinLength) metCount++;
  if (criteria.hasUpper) metCount++;
  if (criteria.hasLower) metCount++;
  if (criteria.hasNumber) metCount++;
  if (criteria.hasSpecial) metCount++;

  let score = 1;
  let label = "Débil";
  let colorClass = "bg-[#F87171]";
  let textColor = "text-[#F87171]";
  let borderClass = "border-[#F87171]/40";
  let glowStyle = "0 0 10px rgba(248, 113, 113, 0.35)";

  if (password.length < 6 || metCount <= 1) {
    score = 1;
    label = "Muy débil";
    colorClass = "bg-[#F87171]";
    textColor = "text-[#F87171]";
    borderClass = "border-[#F87171]/40";
    glowStyle = "0 0 10px rgba(248, 113, 113, 0.35)";
  } else if (criteria.hasMinLength && metCount >= 4) {
    if (metCount === 5 || password.length >= 12) {
      score = 4;
      label = "Excelente";
      colorClass = "bg-[#34D399]";
      textColor = "text-[#34D399]";
      borderClass = "border-[#34D399]/40";
      glowStyle = "0 0 10px rgba(52, 211, 153, 0.4)";
    } else {
      score = 3;
      label = "Fuerte";
      colorClass = "bg-[#DFBC6A]";
      textColor = "text-[#DFBC6A]";
      borderClass = "border-[#DFBC6A]/40";
      glowStyle = "0 0 10px rgba(223, 188, 106, 0.4)";
    }
  } else if (metCount >= 2 && password.length >= 6) {
    score = 2;
    label = "Media";
    colorClass = "bg-[#FB923C]";
    textColor = "text-[#FB923C]";
    borderClass = "border-[#FB923C]/40";
    glowStyle = "0 0 10px rgba(251, 146, 60, 0.35)";
  }

  return {
    score,
    label,
    colorClass,
    textColor,
    borderClass,
    glowStyle,
    criteria
  };
}

/**
 * Barra visual de nivel de seguridad de contraseña (4 segmentos)
 * con chips de requisitos para el Atelier Nocturno.
 */
export default function PasswordStrengthMeter({ password = "" }) {
  const { score, label, colorClass, textColor, borderClass, glowStyle, criteria } =
    calculatePasswordStrength(password);

  const isEntered = Boolean(password && password.length > 0);

  const criteriaList = [
    { key: "hasMinLength", label: "8+ car." },
    { key: "hasUpper", label: "Mayús." },
    { key: "hasLower", label: "Minús." },
    { key: "hasNumber", label: "Número" },
    { key: "hasSpecial", label: "Símbolo" },
  ];

  return (
    <div className="mt-2 space-y-2 p-2.5 rounded-xl bg-[#09090C]/80 border border-white/5 backdrop-blur-sm transition-all duration-300">
      {/* Header: Label and current score badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[#8E8E93]">
          {score >= 3 ? (
            <ShieldCheck className="w-3.5 h-3.5 text-[#DFBC6A]" />
          ) : score >= 1 ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#FB923C]" />
          ) : (
            <Shield className="w-3.5 h-3.5 text-[#6E6960]" />
          )}
          <span className="font-editorial-mono text-[0.58rem] uppercase tracking-[0.14em]">
            Seguridad de Contraseña
          </span>
        </div>

        <span
          className={`font-editorial-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full border transition-all duration-300 ${
            isEntered
              ? `${textColor} ${borderClass} bg-black/40`
              : "text-[#6E6960] border-transparent"
          }`}
        >
          {isEntered ? label : "Ingresa contraseña"}
        </span>
      </div>

      {/* 4-Segment Progress Bar */}
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => {
          const isActive = isEntered && score >= step;
          return (
            <div
              key={step}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                isActive
                  ? colorClass
                  : "bg-white/[0.07] border border-white/[0.04]"
              }`}
              style={isActive ? { boxShadow: glowStyle } : {}}
            />
          );
        })}
      </div>

      {/* Criteria Checklist Chips */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        {criteriaList.map((item) => {
          const isMet = isEntered && criteria[item.key];
          return (
            <span
              key={item.key}
              className={`inline-flex items-center gap-1 font-editorial-mono text-[0.56rem] px-2 py-0.5 rounded-md transition-all duration-200 border ${
                isMet
                  ? "bg-[#34D399]/10 text-[#34D399] border-[#34D399]/30"
                  : "bg-white/[0.02] text-[#6E6960] border-white/5"
              }`}
            >
              {isMet ? (
                <Check className="w-2.5 h-2.5 text-[#34D399] stroke-[2.5]" />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-white/20 inline-block" />
              )}
              {item.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Indicador de coincidencia para el campo de confirmación de contraseña,
 * equilibrado visualmente con el contenedor de nivel de seguridad.
 */
export function PasswordMatchIndicator({ password = "", confirmation = "" }) {
  const isEntered = Boolean(confirmation && confirmation.length > 0);
  const isMatch = Boolean(password && confirmation && password === confirmation);

  if (!isEntered) {
    return (
      <div className="mt-2 p-2.5 rounded-xl bg-[#09090C]/50 border border-white/5 backdrop-blur-sm flex items-center justify-between gap-2 min-h-[46px] transition-all duration-300">
        <div className="flex items-center gap-1.5 text-[#6E6960]">
          <Lock className="w-3.5 h-3.5" />
          <span className="font-editorial-mono text-[0.58rem] uppercase tracking-[0.14em]">
            Verificación de Clave
          </span>
        </div>
        <span className="font-editorial-mono text-[0.58rem] text-[#6E6960] uppercase tracking-[0.12em]">
          Ingresa confirmación
        </span>
      </div>
    );
  }

  return (
    <div
      className={`mt-2 p-2.5 rounded-xl backdrop-blur-sm flex items-center justify-between gap-2 min-h-[46px] transition-all duration-300 border ${
        isMatch
          ? "bg-[#34D399]/10 border-[#34D399]/30"
          : "bg-[#FB923C]/10 border-[#FB923C]/30"
      }`}
    >
      <div className="flex items-center gap-1.5">
        {isMatch ? (
          <>
            <Check className="w-3.5 h-3.5 stroke-[2.5] text-[#34D399]" />
            <span className="font-editorial-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#34D399]">
              Las contraseñas coinciden
            </span>
          </>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full bg-[#FB923C] animate-pulse inline-block" />
            <span className="font-editorial-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#FB923C]">
              No coinciden aún
            </span>
          </>
        )}
      </div>

      <span
        className={`font-editorial-mono text-[0.58rem] font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full border ${
          isMatch
            ? "text-[#34D399] border-[#34D399]/30 bg-black/40"
            : "text-[#FB923C] border-[#FB923C]/30 bg-black/40"
        }`}
      >
        {isMatch ? "Coincide" : "Revisar"}
      </span>
    </div>
  );
}
