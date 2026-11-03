import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { motion } from "motion/react";
import AuthCard from "../components/AuthCard";
import AuthHeader from "../components/AuthHeader";
import FormInput from "../components/FormInput";
import FormSelect from "../components/FormSelect";
import PasswordInput from "../components/PasswordInput";
import AuthButton from "../components/AuthButton";
import PasswordStrengthMeter, { PasswordMatchIndicator } from "../components/PasswordStrengthMeter";
import { validateRegisterForm } from "../validations/authValidation";
import { registerUser } from "../services/authService";
import {
  DOCUMENT_TYPES,
  getDocumentRule,
  sanitizeDocumentValue,
  isAllowedDocumentKey
} from "../../../shared/constants/documentTypes";

export default function Register() {
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    tipo_documento: "CC",
    documento: "",
    telefono: "",
    correo: "",
    contrasena: "",
    confirmarContrasena: "",
  });
  const [errors, setErrors] = useState({});
  const [hasErrorShake, setHasErrorShake] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSubmittedSuccessfully, setIsSubmittedSuccessfully] = useState(false);
  const navigate = useNavigate();

  const formRef = useRef(null);
  const isSubmittedSuccessfullyRef = useRef(false);

  /**
   * Limpia estrictamente las credenciales del DOM y resetea el formulario nativo
   * para evitar que Chromium/Chrome dispare la ventana de "Guardar/Actualizar contraseña"
   * al abandonar el formulario sin haber completado el registro.
   */
  const cleanCredentialsAndReset = () => {
    try {
      const allInputs = document.querySelectorAll("input");
      allInputs.forEach((input) => {
        input.value = "";
        input.defaultValue = "";
        input.setAttribute("value", "");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });

      if (formRef.current) {
        formRef.current.reset();
      }
    } catch {}

    setFormData({
      nombre: "",
      apellido: "",
      tipo_documento: "CC",
      documento: "",
      telefono: "",
      correo: "",
      contrasena: "",
      confirmarContrasena: "",
    });
    setErrors({});
  };

  /**
   * Asegura que todos los campos inicien completamente vacíos en cada carga,
   * y que al desmontar sin registro exitoso se limpien las credenciales para
   * que el navegador no ofrezca guardar contraseñas no registradas.
   */
  useEffect(() => {
    cleanCredentialsAndReset();

    const handleBeforeUnload = () => {
      if (!isSubmittedSuccessfullyRef.current) {
        cleanCredentialsAndReset();
      }
    };

    const handlePopState = () => {
      if (!isSubmittedSuccessfullyRef.current) {
        cleanCredentialsAndReset();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
      if (!isSubmittedSuccessfullyRef.current) {
        cleanCredentialsAndReset();
      }
    };
  }, []);

  // Navegación segura al abandonar el formulario
  const handleSafeNavigate = (to) => {
    cleanCredentialsAndReset();
    // Delay asíncrono para permitir al pipeline del navegador procesar el vaciado de los inputs
    setTimeout(() => {
      navigate(to);
    }, 60);
  };

  const handleBackToHome = (e) => {
    e?.preventDefault();
    handleSafeNavigate("/");
  };

  // Regla dinámica según el tipo de documento actual
  const currentDocRule = getDocumentRule(formData.tipo_documento);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  /**
   * Manejador de cambio de tipo de documento:
   * Re-sanitiza automáticamente el documento actual según las reglas del nuevo tipo
   */
  const handleTipoDocumentoChange = (e) => {
    const newTipo = e.target.value;
    setFormData((prev) => {
      const reSanitized = sanitizeDocumentValue(prev.documento, newTipo);
      return {
        ...prev,
        tipo_documento: newTipo,
        documento: reSanitized,
      };
    });
    if (errors.tipo_documento || errors.documento) {
      setErrors((prev) => ({ ...prev, tipo_documento: null, documento: null }));
    }
  };

  /**
   * Manejador de entrada de texto del documento
   */
  const handleDocumentChange = (e) => {
    const rawValue = e.target.value;
    const sanitizedValue = sanitizeDocumentValue(rawValue, formData.tipo_documento);
    setFormData((prev) => ({ ...prev, documento: sanitizedValue }));
    if (errors.documento) {
      setErrors((prev) => ({ ...prev, documento: null }));
    }
  };

  /**
   * Bloqueo físico de pulsaciones de teclas no permitidas
   */
  const handleDocumentKeyDown = (e) => {
    if (!isAllowedDocumentKey(e, formData.tipo_documento)) {
      e.preventDefault();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateRegisterForm(formData);
    if (!result.isValid) {
      setErrors(result.errors);
      setHasErrorShake(true);
      setTimeout(() => setHasErrorShake(false), 500);
      toast.error("Por favor corrige los campos indicados en el formulario.");
      return;
    }

    setErrors({});
    setLoading(true);

    setTimeout(async () => {
      const regResult = await registerUser(formData);
      if (!regResult.success) {
        setLoading(false);
        setErrors({ correo: regResult.error });
        setHasErrorShake(true);
        setTimeout(() => setHasErrorShake(false), 500);
        toast.error(regResult.error);
        return;
      }

      // Registro exitoso en backend: permitir persistencia si el usuario lo desea
      setIsSubmittedSuccessfully(true);
      isSubmittedSuccessfullyRef.current = true;
      toast.success("¡Registro exitoso! Ya puedes iniciar sesión con tu cuenta.");
      navigate("/login");
    }, 500);
  };

  return (
    <AuthCard wide onBack={handleBackToHome}>
      <AuthHeader subtitle="Crea tu cuenta y empieza a disfrutar de beneficios exclusivos" />

      <motion.form
        ref={formRef}
        onSubmit={handleSubmit}
        animate={hasErrorShake ? { x: [-8, 8, -6, 6, -3, 3, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="space-y-4 relative"
        autoComplete="off"
        noValidate
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            id="nombre"
            name="nombre"
            label="Nombre"
            value={formData.nombre}
            onChange={handleChange}
            autoComplete="off"
            placeholder="Juan"
            error={errors.nombre}
            required
          />
          <FormInput
            id="apellido"
            name="apellido"
            label="Apellido"
            value={formData.apellido}
            onChange={handleChange}
            autoComplete="off"
            placeholder="Pérez"
            error={errors.apellido}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormSelect
            id="tipo_documento"
            name="tipo_documento"
            label="Tipo de Documento"
            value={formData.tipo_documento}
            onChange={handleTipoDocumentoChange}
            options={DOCUMENT_TYPES}
            error={errors.tipo_documento}
          />

          <FormInput
            id="documento"
            name="documento"
            label="Documento de Identidad"
            value={formData.documento}
            onChange={handleDocumentChange}
            onKeyDown={handleDocumentKeyDown}
            autoComplete="off"
            placeholder={currentDocRule.placeholder}
            helperBadge={currentDocRule.badge}
            maxLength={currentDocRule.maxLength}
            inputMode={currentDocRule.inputMode}
            error={errors.documento}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            id="correo"
            name="correo"
            label="Correo Electrónico"
            type="email"
            value={formData.correo}
            onChange={handleChange}
            autoComplete="off"
            placeholder="correo@ejemplo.com"
            error={errors.correo}
            required
          />

          <FormInput
            id="telefono"
            name="telefono"
            label="Teléfono"
            type="tel"
            value={formData.telefono}
            onChange={handleChange}
            autoComplete="off"
            placeholder="+57 300 123 4567"
            error={errors.telefono}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            <PasswordInput
              id="contrasena"
              name="contrasena"
              label="Contraseña"
              value={formData.contrasena}
              onChange={handleChange}
              autoComplete="new-password"
              isRegister={true}
              isSubmitted={isSubmittedSuccessfully}
              error={errors.contrasena}
              placeholder="Mín. 8 car., Mayús, Núm"
              required
            />
            {/* Barra visual de nivel de seguridad */}
            <PasswordStrengthMeter password={formData.contrasena} />
          </div>

          <div>
            <PasswordInput
              id="confirmarContrasena"
              name="confirmarContrasena"
              label="Confirmar Contraseña"
              value={formData.confirmarContrasena}
              onChange={handleChange}
              autoComplete="new-password"
              isRegister={true}
              isSubmitted={isSubmittedSuccessfully}
              error={errors.confirmarContrasena}
              required
            />
            {/* Indicador de coincidencia en tiempo real */}
            <PasswordMatchIndicator
              password={formData.contrasena}
              confirmation={formData.confirmarContrasena}
            />
          </div>
        </div>

        <div className="pt-3">
          <AuthButton loading={loading}>
            {loading ? "CREANDO CUENTA..." : "REGISTRARME"}
          </AuthButton>
        </div>
      </motion.form>

      <div className="mt-8 pt-6 border-t border-white/10 text-center">
        <span className="text-[#8E8E93] text-xs">¿Ya tienes cuenta? </span>
        <button
          type="button"
          onClick={() => handleSafeNavigate("/login")}
          className="text-[#C9A24A] hover:text-[#E0B85C] hover:underline font-bold text-xs ml-1 transition-colors bg-transparent border-none cursor-pointer"
        >
          Inicia sesión aquí
        </button>
      </div>
    </AuthCard>
  );
}
