import { useState, useEffect, useCallback, useLayoutEffect } from "react";
import { getCurrentUser } from "../../features/auth/services/authService";

export const VIEW_THEME_KEYS = {
  ADMIN: "barber_theme_admin",
  CLIENT: "barber_theme_client",
  BARBER: "barber_theme_barber",
  PUBLIC: "barber_theme_public"
};

/**
 * Obtiene el tema guardado para un contexto y usuario específico de forma aislada.
 * Prioridad de resolución:
 * 1. Preferencia específica por id_usuario de esta vista (`barber_theme_{context}_user_{id}`)
 * 2. Preferencia del contexto de vista (`barber_theme_{context}`)
 * 3. Default: false (modo claro)
 */
export function getSavedThemeForContext(contextKey) {
  try {
    const user = getCurrentUser();
    if (user?.id_usuario) {
      const userKey = `${contextKey}_user_${user.id_usuario}`;
      const savedUserTheme = localStorage.getItem(userKey);
      if (savedUserTheme !== null) {
        return savedUserTheme === "dark";
      }
    }

    const savedContextTheme = localStorage.getItem(contextKey);
    if (savedContextTheme !== null) {
      return savedContextTheme === "dark";
    }

    // Para administración, revisar si hay configuración guardada previa en barber_settings
    if (contextKey === VIEW_THEME_KEYS.ADMIN) {
      const raw = localStorage.getItem("barber_settings");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.system?.modo_oscuro === "boolean") {
          return parsed.system.modo_oscuro;
        }
      }
    }
  } catch {}
  return false;
}

/**
 * Aplica el tema al elemento raíz del DOM sin afectar otros contextos
 */
export function applyThemeClass(isDark) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (isDark) {
    root.classList.add("dark");
    document.body.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    document.body.classList.remove("dark");
    root.style.colorScheme = "light";
  }
}

/**
 * Hook para gestionar el tema (modo claro / oscuro) de manera 100% individual y aislada por vista / sesión.
 * @param {string} contextKey - Clave de contexto (VIEW_THEME_KEYS.ADMIN, VIEW_THEME_KEYS.CLIENT, etc.)
 * @returns {[boolean, Function]} [isDark, setIsDark]
 */
export function useViewTheme(contextKey) {
  const [isDark, setIsDarkState] = useState(() => getSavedThemeForContext(contextKey));

  // Aplicar inmediatamente antes del render visual para evitar parpadeos
  useLayoutEffect(() => {
    applyThemeClass(isDark);
  }, [isDark]);

  // Sincronizar cuando se monta la vista o cuando cambia la sesión del usuario
  useEffect(() => {
    const currentPreference = getSavedThemeForContext(contextKey);
    setIsDarkState(currentPreference);
    applyThemeClass(currentPreference);

    const handleSessionChange = () => {
      const fresh = getSavedThemeForContext(contextKey);
      setIsDarkState(fresh);
      applyThemeClass(fresh);
    };

    window.addEventListener("auth_user_updated", handleSessionChange);
    window.addEventListener("storage", handleSessionChange);
    return () => {
      window.removeEventListener("auth_user_updated", handleSessionChange);
      window.removeEventListener("storage", handleSessionChange);
    };
  }, [contextKey]);

  const setIsDark = useCallback(
    (valueOrUpdater) => {
      setIsDarkState((prev) => {
        const nextDark = typeof valueOrUpdater === "function" ? valueOrUpdater(prev) : valueOrUpdater;
        if (nextDark === prev) return prev;

        // 1. Aplicar inmediatamente al DOM
        applyThemeClass(nextDark);

        // 2. Guardar exclusivamente en el contexto y sesión de este usuario / vista
        try {
          const user = getCurrentUser();
          const strVal = nextDark ? "dark" : "light";
          localStorage.setItem(contextKey, strVal);

          if (user?.id_usuario) {
            localStorage.setItem(`${contextKey}_user_${user.id_usuario}`, strVal);
          }

          if (contextKey === VIEW_THEME_KEYS.ADMIN) {
            const raw = localStorage.getItem("barber_settings");
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed?.system) {
                parsed.system.modo_oscuro = nextDark;
                localStorage.setItem("barber_settings", JSON.stringify(parsed));
              }
            }
          }
        } catch {}

        return nextDark;
      });
    },
    [contextKey]
  );

  return [isDark, setIsDark];
}
