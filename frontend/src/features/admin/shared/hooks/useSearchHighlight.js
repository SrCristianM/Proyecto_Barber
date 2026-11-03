import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";

/**
 * Hook universal de enfoque y resaltado visual con efecto glow dorado/pulsante.
 * Detecta parámetros de URL (?highlightId, ?highlight, ?citaId, ?novedadId, etc.),
 * localiza el elemento en el DOM y lo enfoca en el centro de la pantalla con animación.
 */
export function useSearchHighlight() {
  const [searchParams] = useSearchParams();
  const rawHighlight =
    searchParams.get("highlightId") ||
    searchParams.get("highlight") ||
    searchParams.get("citaId") ||
    searchParams.get("novedadId") ||
    searchParams.get("insumoId") ||
    searchParams.get("ventaId") ||
    searchParams.get("productoId") ||
    searchParams.get("compraId");

  const highlightedRef = useRef(false);

  useEffect(() => {
    if (!rawHighlight) return;

    highlightedRef.current = false;
    const cleanId = String(rawHighlight).trim();
    // Extraer solo dígitos numéricos si existen (e.g. "apt-new-15" -> "15", "15" -> "15")
    const matchDigits = cleanId.match(/\d+/);
    const numId = matchDigits ? matchDigits[0] : cleanId;

    let attempts = 0;
    const maxAttempts = 8;
    const delays = [80, 200, 400, 700, 1100, 1600, 2200, 3000];

    const tryHighlight = () => {
      if (highlightedRef.current) return;

      const candidates = [
        // Coincidencias directas por ID exacto
        document.getElementById(cleanId),
        document.getElementById(`row-${cleanId}`),
        document.getElementById(`card-${cleanId}`),
        // Coincidencias por identificador normalizado
        document.getElementById(`row-app-${numId}`),
        document.getElementById(`card-app-${numId}`),
        document.getElementById(`calendar-app-${numId}`),
        document.getElementById(`appointment-${numId}`),
        document.getElementById(`row-nov-${numId}`),
        document.getElementById(`card-nov-${numId}`),
        document.getElementById(`novelty-${numId}`),
        document.getElementById(`nov-${numId}`),
        document.getElementById(`row-prd-${numId}`),
        document.getElementById(`card-prd-${numId}`),
        document.getElementById(`product-${numId}`),
        document.getElementById(`row-sal-${numId}`),
        document.getElementById(`card-sal-${numId}`),
        document.getElementById(`sale-${numId}`),
        document.getElementById(`row-pur-${numId}`),
        document.getElementById(`card-pur-${numId}`),
        document.getElementById(`purchase-${numId}`),
        document.getElementById(`station-item-${numId}`),
        document.getElementById(`card-station-${numId}`),
        document.getElementById(`row-station-${numId}`),
        document.getElementById(`station-${numId}`),
        // Selectores por atributos de datos
        document.querySelector(`[data-highlight-id="${cleanId}"]`),
        document.querySelector(`[data-highlight-id="app-${numId}"]`),
        document.querySelector(`[data-highlight-id="nov-${numId}"]`),
        document.querySelector(`[data-highlight-id="prd-${numId}"]`),
        document.querySelector(`[data-highlight-id="sal-${numId}"]`),
        document.querySelector(`[data-highlight-id="pur-${numId}"]`),
        document.querySelector(`[data-highlight-id="station-${numId}"]`),
        document.querySelector(`[data-id="${numId}"]`),
        document.querySelector(`[data-appointment-id="${numId}"]`)
      ];

      const el = candidates.find(Boolean);

      if (el) {
        highlightedRef.current = true;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("search-highlight-pulse");

        const removeTimer = setTimeout(() => {
          el.classList.remove("search-highlight-pulse");
        }, 4000);

        return () => clearTimeout(removeTimer);
      }

      attempts++;
      if (attempts < maxAttempts && !highlightedRef.current) {
        setTimeout(tryHighlight, delays[attempts] || 500);
      }
    };

    const initialTimer = setTimeout(tryHighlight, delays[0]);
    return () => clearTimeout(initialTimer);
  }, [rawHighlight]);

  return { highlightId: rawHighlight, searchParams };
}
