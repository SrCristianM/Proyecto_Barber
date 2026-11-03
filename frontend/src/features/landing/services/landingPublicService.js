import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { getCurrentUser } from "../../auth/services/authService.js";
import { useDataSync, SYNC_ENTITIES } from "../../../shared/services/dataSyncService.js";

/**
 * Fotografías editoriales curadas de respaldo cuando un registro en MySQL
 * no tiene imagen personalizada (`imagen_url: null`).
 */
const SERVICE_EDITORIAL_PLATES = [
  "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1000&q=85"
];

const BARBER_EDITORIAL_PORTRAITS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=900&q=85"
];

// Reemplazamos el primer retrato por retrato editorial masculino de maestro barbero consistente
BARBER_EDITORIAL_PORTRAITS[0] =
  "https://images.unsplash.com/photo-1618077360395-f3068be8e001?auto=format&fit=crop&w=900&q=85";

const PRODUCT_EDITORIAL_PLATES = [
  "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=800&q=85",
  "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=85",
  "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=85"
];

const SERVICE_DESCRIPTIONS_BY_KEYWORD = [
  {
    match: /barba.*corte|corte.*barba|combo/i,
    desc: "Arquitectura capilar completa + esculpido de barba con ritual de toalla caliente aromática y perfilado a navaja."
  },
  {
    match: /afeitado|barba/i,
    desc: "Afeitado tradicional al vapor con doble pasada de navaja libre, aceites esenciales botánicos y cierre frío tonificante."
  },
  {
    match: /color|dise[ñn]o|tratamiento/i,
    desc: "Diagnóstico de fibra capilar, pigmentación o diseño de autor de alta definición con sellado nutritivo."
  },
  {
    match: /cl[áa]sico|corte|fade/i,
    desc: "Estudio morfológico craneal, degradado limpio o tijera de precisión, lavado revitalizante y estilizado mate."
  }
];

function inferServiceDescription(nombre = "", categoria = "") {
  const combined = `${nombre} ${categoria}`;
  const found = SERVICE_DESCRIPTIONS_BY_KEYWORD.find((item) => item.match.test(combined));
  if (found) return found.desc;
  return "Ejecución personalizada bajo diagnóstico de visagismo, herramientas esterilizadas y acabado de barbería de autor.";
}

const FALLBACK_CATALOG = {
  services: [
    {
      id_servicio: 1,
      nombre: "Corte Clásico",
      categoria: "Cortes",
      precio: 15000,
      duracion_minutos: 30,
      imagen_url: SERVICE_EDITORIAL_PLATES[0],
      descripcion: inferServiceDescription("Corte Clásico", "Cortes")
    },
    {
      id_servicio: 2,
      nombre: "Corte + Barba",
      categoria: "Combos",
      precio: 25000,
      duracion_minutos: 45,
      imagen_url: SERVICE_EDITORIAL_PLATES[1],
      descripcion: inferServiceDescription("Corte + Barba", "Combos")
    },
    {
      id_servicio: 3,
      nombre: "Afeitado Premium",
      categoria: "Barba",
      precio: 20000,
      duracion_minutos: 35,
      imagen_url: SERVICE_EDITORIAL_PLATES[2],
      descripcion: inferServiceDescription("Afeitado Premium", "Barba")
    },
    {
      id_servicio: 4,
      nombre: "Diseño y Color",
      categoria: "Tratamientos",
      precio: 30000,
      duracion_minutos: 60,
      imagen_url: SERVICE_EDITORIAL_PLATES[3],
      descripcion: inferServiceDescription("Diseño y Color", "Tratamientos")
    }
  ],
  packages: [],
  barbers: [
    {
      id_barbero: 1,
      nombre: "Carlos",
      apellido: "Rodríguez",
      nombre_completo: "Carlos Rodríguez",
      especialidad: "Corte Clásico & Fade",
      imagen_url: BARBER_EDITORIAL_PORTRAITS[0],
      citas_hoy: 2,
      turnos_hoy: 20,
      cupos_libres_hoy: 18,
      ocupacion_pct: 10,
      calificacion: 5.0
    },
    {
      id_barbero: 2,
      nombre: "Esteban",
      apellido: "Mejía",
      nombre_completo: "Esteban Mejía",
      especialidad: "Corte Clásico, Diseño y Color",
      imagen_url: BARBER_EDITORIAL_PORTRAITS[1],
      citas_hoy: 0,
      turnos_hoy: 20,
      cupos_libres_hoy: 20,
      ocupacion_pct: 0,
      calificacion: 5.0
    }
  ],
  products: [
    {
      id_producto: 1,
      nombre: "Pomada Matte Fijación Fuerte",
      categoria: "Cuidado Capilar",
      precio: 32000,
      stock: 93,
      disponible: true,
      imagen_url: PRODUCT_EDITORIAL_PLATES[0]
    },
    {
      id_producto: 2,
      nombre: "Aceite Nutritivo para Barba",
      categoria: "Cuidado Barba",
      precio: 25000,
      stock: 34,
      disponible: true,
      imagen_url: PRODUCT_EDITORIAL_PLATES[1]
    },
    {
      id_producto: 3,
      nombre: "Bálsamo Aftershave Calmante",
      categoria: "Cuidado Barba",
      precio: 28000,
      stock: 27,
      disponible: true,
      imagen_url: PRODUCT_EDITORIAL_PLATES[2]
    }
  ],
  stats: {
    activeServices: 4,
    activeBarbers: 2,
    activeProducts: 3,
    registeredAppointments: 25,
    activeClients: 12
  }
};

export function formatCOP(amount) {
  const numeric = Number(amount || 0);
  return `$${numeric.toLocaleString("es-CO")}`;
}

export function resolveImageUrl(rawUrl, fallbackList, index = 0) {
  if (rawUrl && typeof rawUrl === "string" && rawUrl.trim().length > 0) {
    return rawUrl.trim();
  }
  return fallbackList[index % fallbackList.length];
}

/**
 * Hook reactivo que consulta el endpoint público GET /api/public/landing
 * y mantiene sincronizada la vitrina con los módulos reales del sistema.
 */
export function useLandingCatalog() {
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG);
  const [loading, setLoading] = useState(true);
  const [isLiveSynced, setIsLiveSynced] = useState(false);

  const fetchLandingData = useCallback(async () => {
    try {
      const response = await fetch("/api/public/landing", {
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      const data = payload?.data;
      if (!data) throw new Error("Invalid landing payload");

      const enrichedServices =
        Array.isArray(data.services) && data.services.length > 0
          ? data.services.map((s, idx) => ({
              ...s,
              imagen_url: resolveImageUrl(s.imagen_url, SERVICE_EDITORIAL_PLATES, idx),
              descripcion: s.descripcion || inferServiceDescription(s.nombre, s.categoria)
            }))
          : FALLBACK_CATALOG.services;

      const enrichedBarbers =
        Array.isArray(data.barbers) && data.barbers.length > 0
          ? data.barbers.map((b, idx) => {
              const turnosHoy = Math.max(1, Number(b.turnos_hoy ?? 20) || 20);
              const citasHoy = Math.max(0, Number(b.citas_hoy ?? 0));
              const cuposLibresHoy =
                b.cupos_libres_hoy !== undefined
                  ? Math.max(0, Number(b.cupos_libres_hoy))
                  : Math.max(0, turnosHoy - citasHoy);

              return {
                ...b,
                citas_hoy: citasHoy,
                turnos_hoy: turnosHoy,
                cupos_libres_hoy: cuposLibresHoy,
                imagen_url: resolveImageUrl(b.imagen_url, BARBER_EDITORIAL_PORTRAITS, idx)
              };
            })
          : FALLBACK_CATALOG.barbers;

      const enrichedProducts =
        Array.isArray(data.products) && data.products.length > 0
          ? data.products.map((p, idx) => ({
              ...p,
              imagen_url: resolveImageUrl(p.imagen_url, PRODUCT_EDITORIAL_PLATES, idx)
            }))
          : FALLBACK_CATALOG.products;

      setCatalog({
        services: enrichedServices,
        packages: Array.isArray(data.packages) ? data.packages : [],
        barbers: enrichedBarbers,
        products: enrichedProducts,
        stats: data.stats || FALLBACK_CATALOG.stats
      });
      setIsLiveSynced(true);
    } catch {
      setIsLiveSynced(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLandingData();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        fetchLandingData();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [fetchLandingData]);

  useDataSync(
    [
      SYNC_ENTITIES.SERVICES,
      SYNC_ENTITIES.PACKAGES,
      SYNC_ENTITIES.BARBERS,
      SYNC_ENTITIES.PRODUCTS,
      SYNC_ENTITIES.APPOINTMENTS
    ],
    fetchLandingData
  );

  return { catalog, loading, isLiveSynced, refresh: fetchLandingData };
}

/**
 * Navegación inteligente hacia reserva o tienda respetando el rol en sesión.
 * Si el usuario ya tiene sesión como Cliente, abre directo /portal/agendar con preselección;
 * si no ha iniciado sesión, redirige a /login conservando redirectTo hacia el flujo exacto.
 */
export function useSmartBookingNavigate() {
  const navigate = useNavigate();

  const goToBooking = useCallback(
    ({ servicioId, barberoId, paqueteId } = {}) => {
      const params = new URLSearchParams();
      if (servicioId) params.set("servicio", String(servicioId));
      if (barberoId) params.set("barbero", String(barberoId));
      if (paqueteId) params.set("paquete", String(paqueteId));
      const qs = params.toString() ? `?${params.toString()}` : "";
      const bookingTarget = `/portal/agendar${qs}`;

      const user = getCurrentUser();
      if (user) {
        const role = Number(user.id_rol);
        if (role === 4) {
          navigate(bookingTarget);
          return;
        }
        if (role === 3) {
          navigate("/barbero");
          return;
        }
        navigate("/dashboard");
        return;
      }

      navigate("/login", { state: { redirectTo: bookingTarget } });
    },
    [navigate]
  );

  const goToProductsStore = useCallback(() => {
    const storeTarget = "/portal/productos";
    const user = getCurrentUser();
    if (user) {
      const role = Number(user.id_rol);
      if (role === 4) {
        navigate(storeTarget);
        return;
      }
      if (role === 3) {
        navigate("/barbero");
        return;
      }
      navigate("/dashboard/products");
      return;
    }
    navigate("/login", { state: { redirectTo: storeTarget } });
  }, [navigate]);

  return { goToBooking, goToProductsStore };
}
