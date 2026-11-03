import { useMemo } from "react";
import {
  Calendar,
  Clock,
  Layers,
  TrendingUp,
  History,
  RotateCcw,
  Filter
} from "lucide-react";
import SearchableSelect from "./SearchableSelect";

const MONTHS = [
  { value: "01", label: "Enero" },
  { value: "02", label: "Febrero" },
  { value: "03", label: "Marzo" },
  { value: "04", label: "Abril" },
  { value: "05", label: "Mayo" },
  { value: "06", label: "Junio" },
  { value: "07", label: "Julio" },
  { value: "08", label: "Agosto" },
  { value: "09", label: "Septiembre" },
  { value: "10", label: "Octubre" },
  { value: "11", label: "Noviembre" },
  { value: "12", label: "Diciembre" }
];

export default function FinancialPeriodFilter({
  period = "day",
  onPeriodChange,
  year = "",
  onYearChange,
  month = "",
  onMonthChange,
  date = "",
  onDateChange,
  onReset,
  availableYears = [],
  title = "Filtro Temporal y Métricas",
  className = ""
}) {
  const colombiaNow = new Date().toLocaleString("en-CA", { timeZone: "America/Bogota", hour12: false });
  const todayStr = colombiaNow.split(",")[0].trim();
  const currentYear = todayStr.substring(0, 4);

  const yearsList = useMemo(() => {
    const list = new Set([
      String(Number(currentYear) + 1),
      currentYear,
      String(Number(currentYear) - 1),
      String(Number(currentYear) - 2),
      ...(availableYears || []).map(String)
    ]);
    return Array.from(list).sort((a, b) => Number(b) - Number(a));
  }, [currentYear, availableYears]);

  const periods = [
    { key: "day", label: "Día", icon: <Calendar className="w-3.5 h-3.5" /> },
    { key: "week", label: "Semana", icon: <Clock className="w-3.5 h-3.5" /> },
    { key: "month", label: "Mes", icon: <Layers className="w-3.5 h-3.5" /> },
    { key: "year", label: "Año", icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { key: "all", label: "Histórico", icon: <History className="w-3.5 h-3.5" /> }
  ];

  const activePeriodLabel = useMemo(() => {
    if (period === "day") {
      const d = date || todayStr;
      return d === todayStr ? `Hoy (${d})` : `Día ${d}`;
    }
    if (period === "week") {
      return "Semana en Curso";
    }
    if (period === "month") {
      const mObj = MONTHS.find((m) => m.value === (month || todayStr.substring(5, 7)));
      return `${mObj?.label || "Mes"} ${year || currentYear}`;
    }
    if (period === "year") {
      return `Año ${year || currentYear}`;
    }
    return "Todo el Histórico";
  }, [period, date, todayStr, month, year, currentYear]);

  return (
    <div
      className={`relative z-30 p-3.5 sm:p-4 rounded-2xl bg-card/95 backdrop-blur-md border border-border/80 shadow-xs space-y-3 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Etiqueta descriptiva del periodo */}
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
            <Filter className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              {title}
            </span>
            <span className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
              {activePeriodLabel}
            </span>
          </div>
        </div>

        {/* Botón de restablecer */}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="self-start sm:self-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors py-1 px-2.5 rounded-lg hover:bg-secondary border border-border/60 cursor-pointer"
            title="Restablecer filtros de periodo"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Restablecer</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-border/40">
        {/* Pills de Selección de Periodo */}
        <div className="flex items-center bg-secondary/50 p-1 rounded-xl border border-border/60 gap-1 flex-wrap">
          {periods.map((p) => {
            const isActive = period === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onPeriodChange(p.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                {p.icon}
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Selector de Año (Visible en Mes, Año, Histórico, o cuando se requiera) */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider hidden sm:inline">
            Año:
          </span>
          <div className="w-[145px] sm:w-[155px]">
            <SearchableSelect
              value={String(year || currentYear)}
              onChange={(val) => onYearChange(val)}
              options={[
                { value: "all", label: "Cualquier año" },
                ...yearsList.map((y) => ({ value: String(y), label: `Año ${y}` }))
              ]}
              placeholder="Seleccionar año..."
              icon={<Calendar className="w-3.5 h-3.5 text-primary" />}
              size="sm"
              searchable={false}
              className="w-full"
            />
          </div>
        </div>

        {/* Selector de Mes (Visible si el periodo activo es Mes) */}
        {period === "month" && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider hidden sm:inline">
              Mes:
            </span>
            <div className="w-[135px] sm:w-[150px]">
              <SearchableSelect
                value={String(month || todayStr.substring(5, 7))}
                onChange={(val) => onMonthChange(val)}
                options={MONTHS.map((m) => ({ value: m.value, label: m.label }))}
                placeholder="Seleccionar mes..."
                icon={<Layers className="w-3.5 h-3.5 text-primary" />}
                size="sm"
                searchable={false}
                className="w-full"
              />
            </div>
          </div>
        )}

        {/* Selector de Día (Visible si el periodo activo es Día) */}
        {period === "day" && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider hidden sm:inline">
              Fecha:
            </span>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border/70 hover:border-primary/50 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 shadow-xs transition-all">
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
              <input
                type="date"
                value={date || todayStr}
                onChange={(e) => onDateChange(e.target.value)}
                className="bg-transparent text-foreground focus:outline-none text-xs font-semibold cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
              />
            </div>
            {date && date !== todayStr && (
              <button
                type="button"
                onClick={() => onDateChange(todayStr)}
                className="text-[11px] font-bold text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 border border-primary/20 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                Hoy
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
