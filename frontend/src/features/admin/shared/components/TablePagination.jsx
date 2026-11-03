import { useMemo } from "react";

/**
 * Componente unificado de Paginación para todas las tablas del ERP Tu Turno Barber.
 * - Estilo visual limpio y consistente con botones Anterior, Siguiente y números de página.
 * - Deshabilita botones en límites y resalta en dorado la página activa.
 * - Calcula automáticamente el rango de registros mostrados ('Mostrando X a Y de Z').
 */
export default function TablePagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  totalItems = 0,
  currentItemsCount = 0,
  itemsPerPage = 8,
  entityName = "registros"
}) {
  if (totalItems === 0) {
    return (
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border text-xs sm:text-sm text-muted-foreground select-none">
        <p>
          Mostrando <span className="font-semibold text-foreground">0</span> de{" "}
          <span className="font-semibold text-foreground">0</span> {entityName}
        </p>
      </div>
    );
  }

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(startItem + currentItemsCount - 1, totalItems);

  // Generar números de página a mostrar
  const pageNumbers = useMemo(() => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  }, [totalPages, currentPage]);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t border-border text-xs sm:text-sm">
      <p className="text-muted-foreground select-none">
        Mostrando <span className="font-semibold text-foreground">{startItem}</span> a{" "}
        <span className="font-semibold text-foreground">{endItem}</span> de{" "}
        <span className="font-semibold text-foreground">{totalItems}</span> {entityName}
      </p>

      <div className="flex items-center gap-1.5 select-none">
        {/* Botón Anterior */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="px-3.5 py-1.5 border border-border rounded-full text-xs font-semibold text-foreground hover:bg-accent transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer select-none"
        >
          Anterior
        </button>

        {/* Páginas numeradas */}
        {pageNumbers.map((p, idx) => {
          if (p === "...") {
            return (
              <span key={`ellipsis-${idx}`} className="px-2 py-1 text-xs text-muted-foreground">
                ...
              </span>
            );
          }
          const isActive = p === currentPage;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`min-w-[32px] h-8 px-2.5 rounded-full text-xs font-bold transition-all cursor-pointer select-none ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border hover:bg-accent text-foreground"
              }`}
            >
              {p}
            </button>
          );
        })}

        {/* Botón Siguiente */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="px-3.5 py-1.5 border border-border rounded-full text-xs font-semibold text-foreground hover:bg-accent transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer select-none"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}
