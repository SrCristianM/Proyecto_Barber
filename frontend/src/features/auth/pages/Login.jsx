import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { toast } from "sonner";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  User,
  X,
  Check,
  Loader2,
  Trash2,
  MinusCircle,
  ChevronDown,
  Eye,
  EyeOff,
  AlertCircle
} from "lucide-react";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import FormInput from "../components/FormInput";
import PasswordInput from "../components/PasswordInput";
import AuthButton from "../components/AuthButton";
import { validateLoginForm } from "../validations/authValidation";
import {
  loginWithCredentials,
  loginWithGoogle,
  verifyGoogleAccountEmail,
  getDeviceGoogleAccounts,
  removeDeviceGoogleAccount
} from "../services/authService";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1];
const UI_EASE = [0.23, 1, 0.32, 1];

export default function Login({ onLogin }) {
  const shouldReduceMotion = useReducedMotion();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [hasErrorShake, setHasErrorShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleStep, setGoogleStep] = useState("select"); // "select" | "email" | "password"
  const [selectedGoogleAccount, setSelectedGoogleAccount] = useState(null);
  const [googlePassword, setGooglePassword] = useState("");
  const [showGooglePassword, setShowGooglePassword] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [isRemovingGoogleAccount, setIsRemovingGoogleAccount] = useState(false);
  const [newGoogleEmail, setNewGoogleEmail] = useState("");

  // Cuentas personales de Google guardadas exclusivamente en este dispositivo
  const [accounts, setAccounts] = useState([]);
  const [, setLoadingAccounts] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const isRemembered = localStorage.getItem("barber_remember_me") === "true";
      const rememberedEmail = localStorage.getItem("barber_remembered_email");

      if (isRemembered && rememberedEmail) {
        setCorreo(rememberedEmail);
        setRememberMe(true);
      } else if (location.state?.emailPreload) {
        setCorreo(location.state.emailPreload);
        setRememberMe(false);
      } else {
        setCorreo("");
        setContrasena("");
        setRememberMe(false);
      }
    } catch {
      setCorreo("");
      setContrasena("");
      setRememberMe(false);
    }
  }, [location.state]);

  // Si "Recordarme" no fue marcado por el usuario, neutralizar cualquier autocompletado residual forzado por el navegador
  useEffect(() => {
    const isRemembered = localStorage.getItem("barber_remember_me") === "true";
    if (!isRemembered && !location.state?.emailPreload) {
      const timer = setTimeout(() => {
        setCorreo("");
        setContrasena("");
      }, 50);
      return () => clearTimeout(timer);
    }
  }, []);

  // Carga las cuentas guardadas en este dispositivo al montar y al abrir el modal
  const fetchAccounts = () => {
    setLoadingAccounts(true);
    try {
      const deviceAccounts = getDeviceGoogleAccounts();
      setAccounts(deviceAccounts || []);
    } catch (e) {
      console.error("Error al cargar cuentas del dispositivo:", e);
    } finally {
      setLoadingAccounts(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  // Permitir cerrar modal de Google con tecla Escape
  useEffect(() => {
    if (!showGoogleModal) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !googleLoading) {
        setShowGoogleModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showGoogleModal, googleLoading]);

  const handleOpenGoogleModal = () => {
    setIsRemovingGoogleAccount(false);
    setNewGoogleEmail("");
    setGooglePassword("");
    setGoogleError("");
    setShowGooglePassword(false);
    setSelectedGoogleAccount(null);
    const deviceAccounts = getDeviceGoogleAccounts() || [];
    setAccounts(deviceAccounts);
    if (deviceAccounts.length > 0) {
      setGoogleStep("select");
    } else {
      setGoogleStep("email");
    }
    setShowGoogleModal(true);
    fetchAccounts();
  };

  const handleRemoveAccount = (e, email) => {
    if (e) e.stopPropagation();
    const updated = removeDeviceGoogleAccount(email);
    setAccounts(updated);
    toast.success("Cuenta retirada de este dispositivo.");
    if (updated.length === 0) {
      setIsRemovingGoogleAccount(false);
      setGoogleStep("email");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validación de campos
    const result = validateLoginForm({ correo, contrasena });
    if (!result.isValid) {
      setErrors(result.errors);
      setHasErrorShake(true);
      setTimeout(() => setHasErrorShake(false), 380);
      return;
    }

    setErrors({});
    setLoading(true);

    setTimeout(async () => {
      const authResult = await loginWithCredentials(correo, contrasena);

      if (!authResult.success) {
        setLoading(false);
        if (authResult.field === "correo") {
          setErrors({ correo: authResult.error });
        } else if (authResult.field === "contrasena") {
          setErrors({ contrasena: authResult.error });
        } else {
          toast.error(authResult.error);
        }
        setHasErrorShake(true);
        setTimeout(() => setHasErrorShake(false), 380);
        return;
      }

      toast.success(`¡Bienvenido, ${authResult.user.nombre}!`);
      if (onLogin) onLogin(authResult.user);

      // Gestión persistente de preferencia "Recordarme"
      if (rememberMe) {
        try {
          localStorage.setItem("barber_remember_me", "true");
          localStorage.setItem("barber_remembered_email", correo);
        } catch {}
      } else {
        try {
          localStorage.removeItem("barber_remember_me");
          localStorage.removeItem("barber_remembered_email");
        } catch {}
      }

      try {
        sessionStorage.setItem("tu_turno_ribbon_intro", "true");
        sessionStorage.setItem("tu_turno_show_welcome_modal", "true");
      } catch {}

      let targetPath = "/dashboard";
      if (Number(authResult.user.id_rol) === 4 || Number(authResult.user.id_rol) === 2) {
        targetPath =
          Number(authResult.user.id_rol) === 4 &&
          typeof location.state?.redirectTo === "string" &&
          location.state.redirectTo.startsWith("/portal")
            ? location.state.redirectTo
            : "/portal";
      } else if (Number(authResult.user.id_rol) === 3) {
        targetPath = "/barbero";
        try {
          sessionStorage.setItem("play_barber_intro", "true");
          sessionStorage.removeItem("barber_intro_shown");
        } catch {}
      }
      navigate(targetPath, { replace: true });
    }, 400);
  };

  // Helper para completar acceso exitoso con Google
  const completeGoogleLogin = (user) => {
    setShowGoogleModal(false);
    setGooglePassword("");
    setNewGoogleEmail("");
    setSelectedGoogleAccount(null);

    if (onLogin) onLogin(user);

    // Gestión persistente de preferencia "Recordarme" para Google
    const userEmail = user.correo || user.email;
    if (rememberMe && userEmail) {
      try {
        localStorage.setItem("barber_remember_me", "true");
        localStorage.setItem("barber_remembered_email", userEmail);
      } catch {}
    } else {
      try {
        localStorage.removeItem("barber_remember_me");
        localStorage.removeItem("barber_remembered_email");
      } catch {}
    }

    try {
      sessionStorage.setItem("tu_turno_ribbon_intro", "true");
      sessionStorage.setItem("tu_turno_show_welcome_modal", "true");
    } catch {}

    if (Number(user.id_rol) === 4) {
      toast.success(`¡Bienvenido de vuelta, ${user.nombre}!`);
      navigate(
        typeof location.state?.redirectTo === "string" &&
          location.state.redirectTo.startsWith("/portal")
          ? location.state.redirectTo
          : "/portal",
        { replace: true }
      );
    } else if (Number(user.id_rol) === 3) {
      try {
        sessionStorage.setItem("play_barber_intro", "true");
        sessionStorage.removeItem("barber_intro_shown");
      } catch {}
      toast.success(`¡Bienvenido, ${user.nombre}! (Panel de Barbero)`);
      navigate("/barbero", { replace: true });
    } else if (Number(user.id_rol) === 1) {
      toast.success(`¡Bienvenido, ${user.nombre}! (Administrador)`);
      navigate("/dashboard", { replace: true });
    } else {
      toast.success(`¡Bienvenido, ${user.nombre}!`);
      navigate(
        typeof location.state?.redirectTo === "string" &&
          location.state.redirectTo.startsWith("/portal")
          ? location.state.redirectTo
          : "/portal",
        { replace: true }
      );
    }
  };

  // Paso 1: Elegir cuenta existente registrada en el dispositivo -> Acceder directamente sin pedir contraseña
  const handleChooseGoogleAccount = async (acc) => {
    setSelectedGoogleAccount(acc);
    setGoogleError("");
    setGoogleLoading(true);

    try {
      const email = acc.email || acc.correo;
      const result = await loginWithGoogle({
        email,
        name: acc.nombre || acc.name,
        avatarUrl: acc.imagen_url || acc.avatarUrl || null,
        isExistingDeviceAccount: true
      });

      setGoogleLoading(false);

      if (!result.success) {
        setGoogleError(result.error || "No se pudo iniciar sesión con la cuenta seleccionada.");
        return;
      }

      completeGoogleLogin(result.user);
    } catch {
      setGoogleLoading(false);
      setGoogleError("Ocurrió un error al acceder con la cuenta de Google.");
    }
  };

  // Paso 2: Introducir y verificar correo nuevo -> Validar existencia real en backend antes de pedir contraseña
  const handleVerifyNewEmail = async (e) => {
    if (e) e.preventDefault();
    setGoogleError("");

    const cleanEmail = (newGoogleEmail || "").trim().toLowerCase();
    if (!cleanEmail) {
      setGoogleError("Por favor ingresa un correo electrónico.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setGoogleError("Por favor ingresa un formato de correo electrónico válido.");
      return;
    }

    const domain = cleanEmail.split("@")[1];
    const nonGoogleDomains = [
      "tuturnobarber.com",
      "example.com",
      "hotmail.com",
      "outlook.com",
      "live.com",
      "yahoo.com",
      "icloud.com"
    ];
    if (nonGoogleDomains.includes(domain)) {
      setGoogleError(
        "No se ha encontrado tu cuenta de Google. El correo ingresado no pertenece a una cuenta de Google."
      );
      return;
    }

    setGoogleLoading(true);
    try {
      const res = await verifyGoogleAccountEmail(cleanEmail);
      setGoogleLoading(false);

      if (!res.success) {
        setGoogleError(
          res.error ||
            "No se ha encontrado ninguna cuenta de Google con este correo o no está registrada en Tu Turno Barber."
        );
        return;
      }

      // Cuenta verificada con éxito: preparar paso de contraseña
      setSelectedGoogleAccount({
        email: cleanEmail,
        nombre: res.data?.nombre
          ? `${res.data.nombre} ${res.data.apellido || ""}`.trim()
          : cleanEmail.split("@")[0],
        imagen_url: res.data?.imagen_url || null
      });
      setGooglePassword("");
      setShowGooglePassword(false);
      setGoogleStep("password");
    } catch {
      setGoogleLoading(false);
      setGoogleError("Ocurrió un error al verificar la cuenta de Google. Inténtalo de nuevo.");
    }
  };

  // Paso 3: Validar contraseña de Google para acceder (solo aplica cuando se agrega una nueva cuenta)
  const handleGooglePasswordSubmit = async (e) => {
    if (e) e.preventDefault();
    setGoogleError("");

    if (!googlePassword || !googlePassword.trim()) {
      setGoogleError("Introduce tu contraseña");
      return;
    }

    const email = selectedGoogleAccount?.email || selectedGoogleAccount?.correo;
    if (!email) {
      setGoogleError("Error al identificar la cuenta. Vuelve a intentarlo.");
      setGoogleStep("select");
      return;
    }

    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle({
        email,
        name: selectedGoogleAccount.nombre || selectedGoogleAccount.name,
        avatarUrl: selectedGoogleAccount.imagen_url || null,
        contrasena: googlePassword,
        isExistingDeviceAccount: false
      });

      setGoogleLoading(false);

      if (!result.success) {
        setGoogleError(result.error || "Contraseña incorrecta. Vuelve a intentarlo.");
        return;
      }

      // Éxito: cerrar modal y entrar
      completeGoogleLogin(result.user);
    } catch {
      setGoogleLoading(false);
      setGoogleError("Ocurrió un error al procesar el acceso con Google.");
    }
  };

  const staggerProps = (index) =>
    shouldReduceMotion
      ? {}
      : {
          initial: { opacity: 0, transform: "translateY(10px)" },
          animate: { opacity: 1, transform: "translateY(0px)" },
          transition: {
            duration: 0.48,
            delay: 0.14 + index * 0.045,
            ease: EDITORIAL_EASE
          }
        };

  return (
    <>
      <AuthCard>
        {/* Encabezado Editorial con emblema y tipografía de autor */}
        <div className="relative z-10">
          <AuthHeader subtitle="Ingresa tus credenciales para acceder a tu cuenta" />
        </div>

        {/* Botón de acceso con Google (misma acción y modal original) */}
        <motion.div {...staggerProps(0)} className="relative z-10 mb-5">
          <button
            type="button"
            onClick={handleOpenGoogleModal}
            className="auth-cta-sheen w-full py-3.5 px-4 rounded-xl bg-[#121216] hover:bg-[#16161B] active:scale-[0.99] border border-[#F5F2EB]/12 hover:border-[#C9A24A]/55 text-[#F5F2EB] text-xs font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-3 transition-[background-color,border-color,transform,box-shadow] duration-150 cursor-pointer relative overflow-hidden group shadow-[0_10px_28px_rgba(0,0,0,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A]"
          >
            <span
              aria-hidden="true"
              className="auth-cta-sheen-bar pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#F5F2EB]/[0.07] to-transparent"
            />

            <svg
              className="w-4 h-4 shrink-0 relative z-10 transition-transform duration-200 group-hover:scale-105"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.32 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.94 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.68 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span className="relative z-10 group-hover:text-[#DFBC6A] transition-colors duration-150">
              Continuar con Google
            </span>
          </button>
        </motion.div>

        {/* Divisor arquitectónico acorde con el Marquee del Landing Page */}
        <motion.div
          {...staggerProps(1)}
          className="relative flex items-center gap-3.5 mb-5 z-10"
        >
          <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-[#F5F2EB]/12 to-[#C9A24A]/35" />
          <span className="font-editorial-mono text-[0.62rem] text-[#A19B90] uppercase tracking-[0.22em] flex items-center gap-2 shrink-0">
            <span aria-hidden="true" className="text-[#C9A24A] text-[0.5rem]">
              ◆
            </span>
            <span>o con tu correo</span>
            <span aria-hidden="true" className="text-[#C9A24A] text-[0.5rem]">
              ◆
            </span>
          </span>
          <div className="flex-1 h-[1px] bg-gradient-to-l from-transparent via-[#F5F2EB]/12 to-[#C9A24A]/35" />
        </motion.div>

        {/* Formulario principal con validación reactiva */}
        <motion.form
          onSubmit={handleSubmit}
          animate={
            hasErrorShake && !shouldReduceMotion
              ? {
                  transform: [
                    "translateX(0px)",
                    "translateX(-7px)",
                    "translateX(7px)",
                    "translateX(-4px)",
                    "translateX(4px)",
                    "translateX(0px)"
                  ]
                }
              : { transform: "translateX(0px)" }
          }
          transition={{ duration: 0.32, ease: UI_EASE }}
          className="space-y-4 relative z-10"
          autoComplete="off"
          noValidate
        >
          <motion.div {...staggerProps(2)}>
            <FormInput
              id="correo"
              name="correo"
              label="Correo Electrónico"
              type="email"
              value={correo}
              autoComplete={rememberMe ? "email" : "off"}
              onChange={(e) => {
                setCorreo(e.target.value);
                if (errors.correo) setErrors((prev) => ({ ...prev, correo: null }));
              }}
              placeholder="correo@ejemplo.com"
              error={errors.correo}
              required
            />
          </motion.div>

          <motion.div {...staggerProps(3)}>
            <PasswordInput
              id="contrasena"
              name="contrasena"
              label="Contraseña"
              value={contrasena}
              autoComplete={rememberMe ? "current-password" : "new-password"}
              onChange={(e) => {
                setContrasena(e.target.value);
                if (errors.contrasena) setErrors((prev) => ({ ...prev, contrasena: null }));
              }}
              error={errors.contrasena}
              required
            />
          </motion.div>

          {/* Fila Recordarme & Recuperación */}
          <motion.div
            {...staggerProps(4)}
            className="flex items-center justify-between gap-3 pt-1"
          >
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
              <span className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="w-4 h-4 rounded-[5px] bg-[#0B0B0E] border border-[#F5F2EB]/22 group-hover:border-[#C9A24A]/65 peer-checked:bg-[#C9A24A] peer-checked:border-[#C9A24A] peer-focus-visible:ring-2 peer-focus-visible:ring-[#DFBC6A] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#0E0E11] transition-[background-color,border-color] duration-150 flex items-center justify-center">
                  <Check
                    className={`w-3 h-3 text-[#09090B] stroke-[3] transition-[transform,opacity] duration-150 ${
                      rememberMe ? "opacity-100 scale-100" : "opacity-0 scale-75"
                    }`}
                  />
                </span>
              </span>
              <span className="text-xs text-[#A19B90] group-hover:text-[#F5F2EB] transition-colors duration-150">
                Recordarme
              </span>
            </label>

            <Link
              to="/forgot-password"
              className="auth-editorial-link text-xs text-[#C9A24A] hover:text-[#DFBC6A] font-medium transition-colors duration-150"
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </motion.div>

          <motion.div {...staggerProps(5)} className="pt-2">
            <AuthButton loading={loading}>
              {loading ? "Iniciando sesión..." : "Iniciar sesión"}
            </AuthButton>
          </motion.div>
        </motion.form>

        {/* Enlace de registro */}
        <motion.div
          {...staggerProps(6)}
          className="mt-7 pt-5 border-t border-[#F5F2EB]/10 text-center relative z-10"
        >
          <span className="text-[#A19B90] text-xs">¿Aún no tienes una cuenta? </span>
          <Link
            to="/register"
            className="auth-editorial-link text-[#DFBC6A] hover:text-[#F5F2EB] font-semibold text-xs ml-1.5 transition-colors duration-150"
          >
            Regístrate aquí
          </Link>
        </motion.div>
      </AuthCard>

      {/* =================================================================== */}
      {/* SELECTOR DE CUENTAS DE GOOGLE (FLUJO COMPLETO INTACTO)              */}
      {/* =================================================================== */}
      <AnimatePresence>
        {showGoogleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: UI_EASE }}
            onClick={() => !googleLoading && setShowGoogleModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82 backdrop-blur-md"
          >
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(12px) scale(0.96)" }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, transform: "translateY(0px) scale(1)" }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translateY(10px) scale(0.97)" }
              }
              transition={{ duration: 0.22, ease: UI_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#131314] border border-[#303134] rounded-3xl shadow-[0_28px_84px_rgba(0,0,0,0.95)] overflow-hidden text-[#e8eaed] relative flex flex-col"
              style={{ fontFamily: "'Google Sans', Roboto, -apple-system, sans-serif" }}
            >
              {/* Barra superior: [G] Acceder con Google + Cerrar */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#303134]">
                <div className="flex items-center gap-2.5">
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.32 7.33 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.94 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.25 2.68 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span className="text-sm font-medium text-[#e8eaed]">Acceder con Google</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  aria-label="Cerrar selector de cuentas de Google"
                  className="p-1.5 rounded-full text-[#9aa0a6] hover:text-[#e8eaed] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Barra de progreso Google cuando carga */}
              {googleLoading && (
                <div className="h-1 w-full bg-[#1e1f20] overflow-hidden">
                  <motion.div
                    className="h-full bg-[#8ab4f8]"
                    animate={{ transform: ["translateX(-100%)", "translateX(250%)"] }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    style={{ width: "40%" }}
                  />
                </div>
              )}

              {/* Contenido en 2 columnas estilo oficial Google OAuth */}
              <div className="p-7 sm:p-9 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                {/* Columna Izquierda: Logo + Título + Destino / Cuenta Seleccionada */}
                <div className="md:col-span-5 flex flex-col justify-start">
                  <div className="w-12 h-12 rounded-xl bg-[#09090B] border border-[#C9A24A]/35 flex items-center justify-center p-2 shadow-md">
                    <img
                      src="/logo.png"
                      alt="Tu Turno Barber"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        e.target.style.display = "none";
                        e.target.parentElement.innerHTML =
                          '<span class="text-[#DFBC6A] font-bold text-sm">TTB</span>';
                      }}
                    />
                  </div>

                  {googleStep === "password" ? (
                    <>
                      <h2 className="text-2xl sm:text-3xl font-normal text-[#e8eaed] mt-5 leading-tight">
                        Te damos la bienvenida
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setGoogleError("");
                          setGooglePassword("");
                          if (accounts.length > 0) {
                            setGoogleStep("select");
                          } else {
                            setGoogleStep("email");
                          }
                        }}
                        className="mt-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#5f6368] hover:bg-white/[0.06] transition-colors max-w-full text-left group cursor-pointer"
                        title="Cambiar de cuenta"
                      >
                        <div className="w-5 h-5 rounded-full bg-[#7b1fa2] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                          {selectedGoogleAccount?.nombre
                            ? selectedGoogleAccount.nombre[0].toUpperCase()
                            : "G"}
                        </div>
                        <span className="text-xs text-[#e8eaed] font-medium truncate max-w-[170px]">
                          {selectedGoogleAccount?.email}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#9aa0a6] group-hover:text-[#e8eaed] shrink-0" />
                      </button>
                    </>
                  ) : (
                    <>
                      <h2 className="text-2xl sm:text-3xl font-normal text-[#e8eaed] mt-5 leading-tight">
                        {googleStep === "select" && accounts.length > 0
                          ? isRemovingGoogleAccount
                            ? "Quitar una cuenta"
                            : "Elige una cuenta"
                          : "Acceder"}
                      </h2>
                      <p className="text-sm text-[#8ab4f8] mt-2 font-normal">
                        Ir a Tu Turno Barber
                      </p>
                    </>
                  )}
                </div>

                {/* Columna Derecha: Paso actual con transición suave */}
                <div className="md:col-span-7 flex flex-col">
                  <AnimatePresence mode="wait">
                    {googleStep === "password" ? (
                      <motion.form
                        key="google-step-password"
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: "translateX(10px)" }
                        }
                        animate={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 1, transform: "translateX(0px)" }
                        }
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: "translateX(-10px)" }
                        }
                        transition={{ duration: 0.16, ease: UI_EASE }}
                        onSubmit={handleGooglePasswordSubmit}
                        className="space-y-4"
                      >
                        <p className="text-sm text-[#e8eaed] font-normal">
                          Para continuar, primero verifica tu identidad
                        </p>

                        <div className="space-y-1.5">
                          <div className="relative">
                            <input
                              type={showGooglePassword ? "text" : "password"}
                              value={googlePassword}
                              onChange={(e) => {
                                setGooglePassword(e.target.value);
                                if (googleError) setGoogleError("");
                              }}
                              placeholder="Introduce tu contraseña"
                              autoFocus
                              className={`w-full px-3.5 py-3 pr-10 text-sm rounded-lg bg-transparent border text-[#e8eaed] placeholder-[#9aa0a6]/50 focus:outline-none transition-colors ${
                                googleError
                                  ? "border-[#f28b82] focus:border-[#f28b82] focus:ring-1 focus:ring-[#f28b82]"
                                  : "border-[#5f6368] focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8]"
                              }`}
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowGooglePassword(!showGooglePassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9aa0a6] hover:text-[#e8eaed] transition-colors p-1 cursor-pointer"
                            >
                              {showGooglePassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          {googleError && (
                            <div className="flex items-start gap-1.5 pt-1 text-xs text-[#f28b82]">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{googleError}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 pt-1">
                          <input
                            type="checkbox"
                            id="showGooglePwdCheck"
                            checked={showGooglePassword}
                            onChange={(e) => setShowGooglePassword(e.target.checked)}
                            className="w-4 h-4 rounded border-[#5f6368] bg-transparent text-[#8ab4f8] focus:ring-0 cursor-pointer accent-[#8ab4f8]"
                          />
                          <label
                            htmlFor="showGooglePwdCheck"
                            className="text-xs text-[#e8eaed] cursor-pointer select-none"
                          >
                            Mostrar contraseña
                          </label>
                        </div>

                        <div className="flex items-center justify-between pt-4">
                          <Link
                            to="/forgot-password"
                            state={{ emailPreload: selectedGoogleAccount?.email }}
                            onClick={() => setShowGoogleModal(false)}
                            className="text-xs text-[#8ab4f8] hover:underline font-medium"
                          >
                            ¿Has olvidado tu contraseña?
                          </Link>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setGoogleError("");
                                setGooglePassword("");
                                if (accounts.length > 0) {
                                  setGoogleStep("select");
                                } else {
                                  setGoogleStep("email");
                                }
                              }}
                              className="text-sm text-[#8ab4f8] hover:underline font-medium px-3 py-2 cursor-pointer"
                            >
                              Atrás
                            </button>

                            <button
                              type="submit"
                              disabled={googleLoading}
                              className="px-6 py-2.5 rounded-full bg-[#8ab4f8] text-[#001d35] font-medium text-sm hover:brightness-105 transition-[filter] cursor-pointer flex items-center gap-2 shadow-sm"
                            >
                              {googleLoading ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  <span>Verificando...</span>
                                </>
                              ) : (
                                <span>Siguiente</span>
                              )}
                            </button>
                          </div>
                        </div>
                      </motion.form>
                    ) : googleStep === "select" && accounts.length > 0 ? (
                      <motion.div
                        key="google-step-select"
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: "translateX(10px)" }
                        }
                        animate={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 1, transform: "translateX(0px)" }
                        }
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: "translateX(-10px)" }
                        }
                        transition={{ duration: 0.16, ease: UI_EASE }}
                      >
                        {googleError && (
                          <div className="flex items-start gap-1.5 mb-3 text-xs text-[#f28b82]">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{googleError}</span>
                          </div>
                        )}
                        <div className="divide-y divide-[#303134] border-t border-b border-[#303134]">
                          {accounts.map((acc) => {
                            const isBarberGold = (acc.email || "")
                              .toLowerCase()
                              .includes("barbergoldenapp");
                            const isSelectedLoading =
                              googleLoading && selectedGoogleAccount?.email === acc.email;
                            return (
                              <div
                                key={acc.email}
                                className="w-full py-3.5 px-2 flex items-center justify-between text-left hover:bg-white/[0.04] transition-colors group"
                              >
                                <button
                                  type="button"
                                  disabled={googleLoading || isRemovingGoogleAccount}
                                  onClick={() =>
                                    !isRemovingGoogleAccount && handleChooseGoogleAccount(acc)
                                  }
                                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer disabled:cursor-default"
                                >
                                  {isBarberGold ? (
                                    <div className="w-8 h-8 rounded-full bg-[#7b1fa2] text-white flex items-center justify-center text-sm font-medium shrink-0">
                                      b
                                    </div>
                                  ) : acc.imagen_url ? (
                                    <img
                                      src={acc.imagen_url}
                                      alt={acc.nombre}
                                      className="w-8 h-8 rounded-full object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-black border border-white/20 text-white flex items-center justify-center overflow-hidden shrink-0">
                                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white/90">
                                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                      </svg>
                                    </div>
                                  )}

                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm font-medium text-[#e8eaed] group-hover:text-white transition-colors truncate">
                                      {acc.nombre}
                                    </div>
                                    <div className="text-xs text-[#9aa0a6] truncate">
                                      {acc.email}
                                    </div>
                                  </div>

                                  {isSelectedLoading && (
                                    <Loader2 className="w-4 h-4 animate-spin text-[#8ab4f8] shrink-0 ml-2" />
                                  )}
                                </button>

                                {isRemovingGoogleAccount && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleRemoveAccount(e, acc.email)}
                                    title="Quitar esta cuenta de este dispositivo"
                                    className="p-1.5 rounded-full hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors ml-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            );
                          })}

                          {!isRemovingGoogleAccount ? (
                            <>
                              <button
                                type="button"
                                disabled={googleLoading}
                                onClick={() => {
                                  setNewGoogleEmail("");
                                  setGoogleError("");
                                  setGoogleStep("email");
                                }}
                                className="w-full py-3.5 px-2 flex items-center gap-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer group"
                              >
                                <div className="w-8 h-8 rounded-full border border-[#5f6368] flex items-center justify-center text-[#9aa0a6] group-hover:text-[#e8eaed] group-hover:border-[#8ab4f8] transition-colors shrink-0">
                                  <User className="w-4 h-4" />
                                </div>
                                <span className="text-sm font-medium text-[#e8eaed] group-hover:text-white transition-colors">
                                  Usar otra cuenta
                                </span>
                              </button>

                              <button
                                type="button"
                                disabled={googleLoading}
                                onClick={() => setIsRemovingGoogleAccount(true)}
                                className="w-full py-3 px-2 flex items-center gap-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer group"
                              >
                                <div className="w-8 h-8 rounded-full border border-[#5f6368] flex items-center justify-center text-[#9aa0a6] group-hover:text-[#e8eaed] transition-colors shrink-0">
                                  <MinusCircle className="w-4 h-4" />
                                </div>
                                <span className="text-sm font-medium text-[#9aa0a6] group-hover:text-[#e8eaed] transition-colors">
                                  Quitar una cuenta
                                </span>
                              </button>
                            </>
                          ) : (
                            <div className="py-3 px-2 flex items-center justify-between">
                              <span className="text-xs text-[#9aa0a6]">
                                Pulsa el icono de eliminar en la cuenta que deseas quitar.
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsRemovingGoogleAccount(false)}
                                className="px-4 py-1.5 text-xs font-medium text-[#8ab4f8] hover:bg-[#8ab4f8]/10 rounded-full transition-colors cursor-pointer"
                              >
                                Listo
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="text-xs text-[#9aa0a6] mt-6 leading-relaxed">
                          Antes de usar Tu Turno Barber, revisa su{" "}
                          <span className="text-[#8ab4f8] hover:underline cursor-pointer">
                            Política de Privacidad
                          </span>{" "}
                          y{" "}
                          <span className="text-[#8ab4f8] hover:underline cursor-pointer">
                            Condiciones del Servicio
                          </span>
                          .
                        </p>
                      </motion.div>
                    ) : (
                      <motion.form
                        key="google-step-email"
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: "translateX(10px)" }
                        }
                        animate={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 1, transform: "translateX(0px)" }
                        }
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transform: "translateX(-10px)" }
                        }
                        transition={{ duration: 0.16, ease: UI_EASE }}
                        onSubmit={handleVerifyNewEmail}
                        className="space-y-4"
                      >
                        <div className="space-y-1.5">
                          <label className="block text-xs text-[#9aa0a6] font-medium">
                            Correo electrónico o teléfono
                          </label>
                          <input
                            type="email"
                            value={newGoogleEmail}
                            onChange={(e) => {
                              setNewGoogleEmail(e.target.value);
                              if (googleError) setGoogleError("");
                            }}
                            placeholder="ejemplo@gmail.com"
                            autoFocus
                            className={`w-full px-3.5 py-3 text-sm rounded-lg bg-transparent border text-[#e8eaed] placeholder-[#9aa0a6]/50 focus:outline-none transition-colors ${
                              googleError
                                ? "border-[#f28b82] focus:border-[#f28b82] focus:ring-1 focus:ring-[#f28b82]"
                                : "border-[#5f6368] focus:border-[#8ab4f8] focus:ring-1 focus:ring-[#8ab4f8]"
                            }`}
                            required
                          />

                          {googleError && (
                            <div className="flex items-start gap-1.5 pt-1 text-xs text-[#f28b82]">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{googleError}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-4">
                          {accounts.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setGoogleError("");
                                setGoogleStep("select");
                              }}
                              className="text-sm text-[#8ab4f8] hover:underline font-medium cursor-pointer"
                            >
                              Atrás
                            </button>
                          ) : (
                            <div />
                          )}
                          <button
                            type="submit"
                            disabled={googleLoading}
                            className="px-6 py-2.5 rounded-full bg-[#8ab4f8] text-[#001d35] font-medium text-sm hover:brightness-105 transition-[filter] cursor-pointer flex items-center gap-2 shadow-sm"
                          >
                            {googleLoading ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Verificando...</span>
                              </>
                            ) : (
                              <span>Siguiente</span>
                            )}
                          </button>
                        </div>

                        <p className="text-xs text-[#9aa0a6] pt-3">
                          ¿No tienes una cuenta registrada en Tu Turno Barber?{" "}
                          <Link
                            to="/register"
                            onClick={() => setShowGoogleModal(false)}
                            className="text-[#8ab4f8] hover:underline font-medium"
                          >
                            Crear cuenta
                          </Link>
                        </p>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
