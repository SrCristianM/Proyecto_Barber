import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router";
import {
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles,
  Lock,
  Mail,
  User,
  ArrowRight,
  Check,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import PasswordInput from "../components/PasswordInput";
import AuthButton from "../components/AuthButton";
import FormFieldError from "../../admin/shared/components/FormFieldError";
import { getInvitationInfo, activateAccountByToken } from "../services/authService";

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "Vacía", color: "bg-neutral-800", text: "text-[#8E8E93]" };
  let points = 0;
  if (password.length >= 8) points++;
  if (/[A-Z]/.test(password)) points++;
  if (/[a-z]/.test(password)) points++;
  if (/[0-9]/.test(password)) points++;
  if (/[^A-Za-z0-9]/.test(password)) points++;

  if (points <= 2) {
    return { score: 1, label: "Débil", color: "bg-red-500", text: "text-red-400" };
  }
  if (points === 3 || points === 4) {
    return { score: 2, label: "Media", color: "bg-amber-500", text: "text-amber-400" };
  }
  return { score: 3, label: "Fuerte & Segura", color: "bg-emerald-500", text: "text-emerald-400" };
}

export default function ActivateAccount() {
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const token = paramToken || searchParams.get("token") || "";

  const navigate = useNavigate();

  const [verifying, setVerifying] = useState(true);
  const [invitation, setInvitation] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const [contrasena, setContrasena] = useState("");
  const [confirmarContrasena, setConfirmarContrasena] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function verify() {
      if (!token) {
        setVerifying(false);
        setLoadError("No se proporcionó ningún token de activación.");
        return;
      }

      setVerifying(true);
      setLoadError(null);
      const res = await getInvitationInfo(token);
      if (res.success && res.invitation) {
        setInvitation(res.invitation);
      } else {
        setLoadError(res.error || "El enlace de invitación no es válido o ya ha expirado.");
      }
      setVerifying(false);
    }

    verify();
  }, [token]);

  const strength = getPasswordStrength(contrasena);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!contrasena) {
      newErrors.contrasena = "La contraseña es requerida.";
    } else if (contrasena.length < 8) {
      newErrors.contrasena = "Debe tener al menos 8 caracteres.";
    } else if (!/[A-Z]/.test(contrasena)) {
      newErrors.contrasena = "Debe incluir al menos una letra mayúscula.";
    } else if (!/[0-9]/.test(contrasena)) {
      newErrors.contrasena = "Debe incluir al menos un número.";
    }

    if (!confirmarContrasena) {
      newErrors.confirmarContrasena = "Por favor confirma tu contraseña.";
    } else if (confirmarContrasena !== contrasena) {
      newErrors.confirmarContrasena = "Las contraseñas no coinciden.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await activateAccountByToken(token, contrasena);
      if (res.success) {
        setSuccess(true);
        toast.success("¡Cuenta activada exitosamente!");
        setTimeout(() => {
          const roleId = Number(res.user?.id_rol || invitation?.id_rol || 1);
          if (roleId === 4) {
            navigate("/portal");
          } else if (roleId === 3) {
            navigate("/barbero");
          } else {
            navigate("/dashboard");
          }
        }, 1500);
      } else {
        setErrors({ general: res.error || "Error al activar la cuenta." });
        toast.error(res.error || "No se pudo activar la cuenta.");
      }
    } catch (err) {
      setErrors({ general: err.message || "Error al conectar con el servidor." });
      toast.error(err.message || "Error al activar la cuenta.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard>
      <AuthHeader subtitle="Configura tu contraseña y activa tu cuenta" />

      {verifying ? (
        <div className="py-12 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 border-4 border-[#C9A24A]/20 border-t-[#C9A24A] rounded-full animate-spin mb-4" />
          <p className="text-sm text-neutral-300">Validando enlace de invitación...</p>
        </div>
      ) : loadError ? (
        <div className="space-y-6 text-center py-4">
          <div className="w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto shadow-lg">
            <AlertCircle className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-white mb-2">Enlace no disponible</h2>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-sm mx-auto leading-relaxed">
              {loadError}
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#E8C466] to-[#DDAE41] hover:from-[#F0CF78] hover:to-[#E8C466] text-black font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              Ir a Iniciar Sesión
            </Link>
          </div>
        </div>
      ) : success ? (
        <div className="space-y-6 text-center py-6">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-lg">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-xl font-black text-white mb-2">¡Bienvenido a Tu Turno Barber!</h2>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Tu contraseña ha sido establecida de forma privada y tu cuenta está activada. Redirigiendo a tu panel...
            </p>
          </div>

          <div className="w-8 h-8 border-3 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Card con Información de Invitación */}
          <div className="p-3.5 bg-neutral-900/80 border border-[#C9A24A]/30 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-[#C9A24A]" />
                Usuario
              </span>
              <span className="font-bold text-white">{invitation.nombre} {invitation.apellido}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#C9A24A]" />
                Correo
              </span>
              <span className="font-medium text-neutral-200 truncate max-w-[190px]">{invitation.correo}</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1 border-t border-neutral-800">
              <span className="text-neutral-400 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C9A24A]" />
                Rol Asignado
              </span>
              <span className="px-2 py-0.5 font-bold text-[10px] bg-[#C9A24A]/20 text-[#E8C466] border border-[#C9A24A]/30 rounded-md">
                {invitation.rol}
              </span>
            </div>
          </div>

          {errors.general && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400">
              {errors.general}
            </div>
          )}

          {/* Nueva Contraseña */}
          <div>
            <PasswordInput
              id="contrasena"
              name="contrasena"
              label="Crea tu Contraseña"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              placeholder="Mínimo 8 caracteres, mayúscula, número"
              error={errors.contrasena}
              required
            />

            {/* Medidor de Fortaleza */}
            {contrasena && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">Seguridad:</span>
                  <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 h-1.5">
                  <div className={`h-full rounded-full transition-all ${strength.score >= 1 ? strength.color : "bg-neutral-800"}`} />
                  <div className={`h-full rounded-full transition-all ${strength.score >= 2 ? strength.color : "bg-neutral-800"}`} />
                  <div className={`h-full rounded-full transition-all ${strength.score >= 3 ? strength.color : "bg-neutral-800"}`} />
                </div>
              </div>
            )}
          </div>

          {/* Confirmar Contraseña */}
          <div>
            <PasswordInput
              id="confirmarContrasena"
              name="confirmarContrasena"
              label="Confirma tu Contraseña"
              value={confirmarContrasena}
              onChange={(e) => setConfirmarContrasena(e.target.value)}
              placeholder="Vuelve a escribir la contraseña"
              error={errors.confirmarContrasena}
              required
            />
          </div>

          {/* Requisitos Checklist */}
          <div className="p-3 bg-neutral-900/60 border border-neutral-800/80 rounded-xl space-y-1.5 text-[11px] text-neutral-400">
            <div className={`flex items-center gap-1.5 ${contrasena.length >= 8 ? "text-emerald-400" : ""}`}>
              {contrasena.length >= 8 ? <Check className="w-3.5 h-3.5" /> : <div className="w-1.5 h-1.5 rounded-full bg-neutral-600 ml-1 mr-1" />}
              Al menos 8 caracteres
            </div>
            <div className={`flex items-center gap-1.5 ${/[A-Z]/.test(contrasena) ? "text-emerald-400" : ""}`}>
              {/[A-Z]/.test(contrasena) ? <Check className="w-3.5 h-3.5" /> : <div className="w-1.5 h-1.5 rounded-full bg-neutral-600 ml-1 mr-1" />}
              Al menos una letra mayúscula
            </div>
            <div className={`flex items-center gap-1.5 ${/[0-9]/.test(contrasena) ? "text-emerald-400" : ""}`}>
              {/[0-9]/.test(contrasena) ? <Check className="w-3.5 h-3.5" /> : <div className="w-1.5 h-1.5 rounded-full bg-neutral-600 ml-1 mr-1" />}
              Al menos un número
            </div>
            <div className={`flex items-center gap-1.5 ${confirmarContrasena && confirmarContrasena === contrasena ? "text-emerald-400" : ""}`}>
              {confirmarContrasena && confirmarContrasena === contrasena ? <Check className="w-3.5 h-3.5" /> : <div className="w-1.5 h-1.5 rounded-full bg-neutral-600 ml-1 mr-1" />}
              Las contraseñas coinciden
            </div>
          </div>

          <AuthButton
            type="submit"
            isLoading={submitting}
            label="Activar Cuenta y Entrar"
            className="w-full"
          />

          <div className="text-center pt-2">
            <Link
              to="/login"
              className="text-xs text-neutral-400 hover:text-[#C9A24A] transition-colors"
            >
              ¿Ya tienes una cuenta activa? Inicia sesión
            </Link>
          </div>
        </form>
      )}
    </AuthCard>
  );
}
