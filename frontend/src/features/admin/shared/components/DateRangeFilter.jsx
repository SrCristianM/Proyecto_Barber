import { Calendar, X, ArrowRight } from "lucide-react";

/**
 * Componente unificado y profesional de filtro por rango de fechas (Desde / Hasta) para toolbars de la aplicación.
 */
export default function DateRangeFilter({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onClear,
  className = ""
}) {
  const hasValue = Boolean(startDate || endDate);

  return (
    <div
      className={`inline-flex flex-wrap sm:flex-nowrap items-center gap-2 p-1 bg-card/85 border border-border/70 hover:border-primary/50 rounded-xl shadow-xs backdrop-blur-md text-xs transition-all ${className}`}
    >
      {/* Campo Desde */}
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/40 border border-border/40 hover:border-primary/30 transition-colors flex-1 sm:flex-initial min-w-0">
        <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
          Desde:
        </span>
        <input
          type="date"
          value={startDate || ""}
          onChange={(e) => onStartDateChange(e.target.value)}
          className="bg-transparent text-foreground focus:outline-none text-xs font-semibold min-w-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
        />
      </div>

      <ArrowRight className="hidden sm:inline w-3 h-3 text-muted-foreground/60 shrink-0" />

      {/* Campo Hasta */}
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/40 border border-border/40 hover:border-primary/30 transition-colors flex-1 sm:flex-initial min-w-0">
        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider shrink-0">
          Hasta:
        </span>
        <input
          type="date"
          value={endDate || ""}
          onChange={(e) => onEndDateChange(e.target.value)}
          className="bg-transparent text-foreground focus:outline-none text-xs font-semibold min-w-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
        />
        {hasValue && (
          <button
            type="button"
            onClick={onClear}
            className="p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-md transition-colors ml-0.5 cursor-pointer shrink-0"
            title="Limpiar fechas"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}
