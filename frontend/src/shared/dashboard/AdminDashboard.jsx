import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { Link } from "react-router";
import {
  Calendar,
  Users,
  DollarSign,
  Package,
  TrendingUp,
  Clock,
  AlertCircle,
  CheckCircle2,
  Scissors,
  Award,
  Crown,
  TrendingDown,
  ArrowUpRight,
  ShieldCheck,
  AlertTriangle,
  Boxes,
  PackageCheck,
  Layers,
  User,
  X
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area
} from "recharts";
import { motion } from "motion/react";
import SpotlightCard from "../../features/admin/shared/components/SpotlightCard";
import SearchableSelect from "../../features/admin/shared/components/SearchableSelect";
import FinancialPeriodFilter from "../../features/admin/shared/components/FinancialPeriodFilter";
import { usePermissions } from "../../features/auth/hooks/usePermissions";
import { useDataSync, SYNC_ENTITIES } from "../services/dataSyncService";
import { apiRequest } from "../api/apiClient";

const COLORS = ["#C9A24A", "#10b981", "#f59e0b", "#8b5cf6"];

function AnimatedCounter({ value }) {
  const isCurrency = typeof value === "string" && value.startsWith("$");
  const rawNumber = parseInt(String(value).replace(/[^0-9]/g, ""), 10) || 0;
  const [count, setCount] = useState(rawNumber);
  const prevValueRef = useRef(rawNumber);

  useEffect(() => {
    const from = prevValueRef.current;
    const to = rawNumber;
    prevValueRef.current = to;

    // Si el valor no ha cambiado, mantenerlo sin re-animar
    if (from === to) {
      setCount(to);
      return;
    }

    const duration = 500;
    const steps = 15;
    const stepTime = Math.max(16, Math.floor(duration / steps));
    const difference = to - from;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      if (step >= steps) {
        setCount(to);
        clearInterval(timer);
      } else {
        const progress = step / steps;
        // Función de salida suave (ease-out)
        const easeOut = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(from + difference * easeOut));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [rawNumber]);

  if (isCurrency) {
    return <span>${count.toLocaleString("es-CO")}</span>;
  }
  return <span>{count}</span>;
}

export default function AdminDashboard() {
  const { isRecepcionista } = usePermissions();
  const colombiaNow = new Date().toLocaleString("en-CA", { timeZone: "America/Bogota", hour12: false });
  const todayStr = colombiaNow.split(",")[0].trim();
  const currentYear = todayStr.substring(0, 4);
  const currentMonth = todayStr.substring(5, 7);

  const [periodFilter, setPeriodFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState(currentYear);
  const [monthFilter, setMonthFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [availableYears, setAvailableYears] = useState([
    String(Number(currentYear) + 1),
    currentYear,
    String(Number(currentYear) - 1)
  ]);

  const [todayAppointments, setTodayAppointments] = useState([]);
  const [kpis, setKpis] = useState({
    citasHoy: 0,
    citasPeriodo: 0,
    ingresosHoy: 0,
    ingresosPeriodo: 0,
    conteoVentasPeriodo: 0,
    totalClientes: 0,
    stockCriticoCount: 0
  });
  const [criticalInventory, setCriticalInventory] = useState([]);
  const [topBarbers, setTopBarbers] = useState([]);
  const [salesHistoryData, setSalesHistoryData] = useState([]);
  const [serviceDemandData, setServiceDemandData] = useState([]);

  // Estado para la métrica interactiva de Abastecimiento / Insumos por Barbero
  const [barbersList, setBarbersList] = useState([]);
  const [suppliesPeriod, setSuppliesPeriod] = useState("month"); // 'day' | 'week' | 'month' | 'year' | 'all'
  const [suppliesYear, setSuppliesYear] = useState(currentYear);
  const [suppliesMonth, setSuppliesMonth] = useState(currentMonth);
  const [suppliesDate, setSuppliesDate] = useState(todayStr);
  const [suppliesBarberId, setSuppliesBarberId] = useState("all");
  const [suppliesAvailableYears, setSuppliesAvailableYears] = useState([
    String(Number(currentYear) + 1),
    currentYear,
    String(Number(currentYear) - 1),
    String(Number(currentYear) - 2)
  ]);
  const [suppliesMetrics, setSuppliesMetrics] = useState({
    total_despachos: 0,
    total_articulos: 0,
    total_costo_estimado: 0,
    top_consumibles: [],
    por_barbero: []
  });

  const resetSuppliesFilters = useCallback(() => {
    setSuppliesPeriod("month");
    setSuppliesYear(currentYear);
    setSuppliesMonth(currentMonth);
    setSuppliesDate(todayStr);
    setSuppliesBarberId("all");
  }, [currentYear, currentMonth, todayStr]);

  const suppliesPeriodLabel = useMemo(() => {
    if (suppliesPeriod === "day") {
      const d = suppliesDate || todayStr;
      return d === todayStr ? `hoy (${d})` : `el día ${d}`;
    }
    if (suppliesPeriod === "week") {
      return "la semana en curso";
    }
    if (suppliesPeriod === "month") {
      const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
      const mIdx = parseInt(suppliesMonth || currentMonth, 10) - 1;
      const mName = months[mIdx] || "este mes";
      return `${mName} de ${suppliesYear || currentYear}`;
    }
    if (suppliesPeriod === "year") {
      return `el año ${suppliesYear || currentYear}`;
    }
    return "todo el histórico";
  }, [suppliesPeriod, suppliesDate, suppliesMonth, suppliesYear, todayStr, currentMonth, currentYear]);

  // Sincronización en tiempo real centralizada con el backend (100% datos reales)
  const syncRealtime = useCallback(() => {
    const params = new URLSearchParams();
    if (periodFilter) params.set("period", periodFilter);
    if (yearFilter && yearFilter !== "all") params.set("year", yearFilter);
    if (monthFilter && monthFilter !== "all") params.set("month", monthFilter);
    if (dateFilter) params.set("date", dateFilter);

    apiRequest(`/api/dashboard/admin?${params.toString()}`)
      .then((data) => {
        if (data) {
          setKpis({
            citasHoy: data.citas_hoy !== undefined ? Number(data.citas_hoy) : 0,
            citasPeriodo: data.citas_periodo !== undefined ? Number(data.citas_periodo) : Number(data.citas_hoy || 0),
            ingresosHoy: data.ventas_hoy !== undefined ? Number(data.ventas_hoy) : 0,
            ingresosPeriodo: data.ventas_periodo !== undefined ? Number(data.ventas_periodo) : Number(data.ventas_hoy || 0),
            conteoVentasPeriodo: Number(data.conteo_ventas_periodo || 0),
            totalClientes: data.clientes_activos !== undefined ? Number(data.clientes_activos) : 0,
            stockCriticoCount: data.productos_bajo_stock !== undefined ? Number(data.productos_bajo_stock) : 0
          });

          if (data.period_label) setPeriodLabel(data.period_label);
          if (Array.isArray(data.available_years) && data.available_years.length > 0) {
            setAvailableYears(data.available_years);
          }
          if (Array.isArray(data.top_barberos)) {
            setTopBarbers(data.top_barberos);
          }
          if (Array.isArray(data.balance_financiero)) {
            setSalesHistoryData(data.balance_financiero);
          }
          if (Array.isArray(data.servicios_demandados)) {
            setServiceDemandData(data.servicios_demandados);
          }
        }
      })
      .catch((err) => console.warn("[AdminDashboard] Error en syncRealtime:", err));
  }, [periodFilter, yearFilter, monthFilter, dateFilter]);

  // Carga de datos operacionales (Barberos, Citas de hoy, Stock crítico)
  const loadOperationalData = useCallback(() => {
    apiRequest("/api/barbers")
      .then((barbers) => {
        if (Array.isArray(barbers) && barbers.length > 0) {
          setBarbersList(barbers);
        }
      })
      .catch(() => {});

    apiRequest(`/api/appointments?fecha=${todayStr}`)
      .then((apts) => {
        if (Array.isArray(apts)) {
          const formatted = apts.map((a) => ({
            time: (a.hora || "09:00").substring(0, 5),
            client: a.cliente_nombre || a.nombre_cliente || "Cliente",
            barber: a.barbero_nombre || a.nombre_barbero || "Barbero",
            service: a.nombre_item || a.servicio_nombre || "Corte Clásico",
            status: a.estado || "Programada"
          }));
          setTodayAppointments(formatted);
        }
      })
      .catch(() => {});

    apiRequest("/api/products")
      .then((prods) => {
        const list = Array.isArray(prods) ? prods : (Array.isArray(prods?.data) ? prods.data : []);
        if (list && list.length > 0) {
          const crit = list
            .filter((p) => p.stock !== undefined && Number(p.stock) <= 5 && p.estado === 1)
            .map((p) => ({
              name: p.nombre,
              stock: Number(p.stock),
              min: 10,
              category: p.categoria || "Insumo",
              percent: Math.min(Math.round((Number(p.stock) / 10) * 100), 100)
            }));
          setCriticalInventory(crit);
        }
      })
      .catch(() => {});
  }, [todayStr]);

  // Carga inicial operativa
  useEffect(() => {
    loadOperationalData();
  }, [loadOperationalData]);

  // Sincronización periódica y ante cambios de filtros
  useEffect(() => {
    syncRealtime();
    const dashInterval = setInterval(syncRealtime, 20000);
    const onWindowFocus = () => syncRealtime();
    window.addEventListener("focus", onWindowFocus);

    return () => {
      clearInterval(dashInterval);
      window.removeEventListener("focus", onWindowFocus);
    };
  }, [syncRealtime]);

  // Carga de la métrica de consumo de insumos por barbero
  const fetchSuppliesMetrics = useCallback(() => {
    const params = new URLSearchParams();
    params.set("barberId", suppliesBarberId);
    params.set("period", suppliesPeriod);
    if (suppliesPeriod === "day" || suppliesDate) {
      params.set("date", suppliesDate || todayStr);
    }
    if (suppliesPeriod === "month") {
      params.set("month", suppliesMonth || currentMonth);
      params.set("year", suppliesYear || currentYear);
    }
    if (suppliesPeriod === "year" || suppliesYear) {
      params.set("year", suppliesYear);
    }

    apiRequest(`/api/dashboard/supplies?${params.toString()}`)
      .then((data) => {
        if (data) {
          setSuppliesMetrics(data);
          if (Array.isArray(data.availableYears) && data.availableYears.length > 0) {
            setSuppliesAvailableYears((prev) => {
              const set = new Set([...prev, ...data.availableYears.map(String)]);
              return Array.from(set).sort((a, b) => Number(b) - Number(a));
            });
          }
        }
      })
      .catch(() => {});
  }, [suppliesBarberId, suppliesPeriod, suppliesYear, suppliesMonth, suppliesDate, currentYear, currentMonth, todayStr]);

  useEffect(() => {
    fetchSuppliesMetrics();
  }, [fetchSuppliesMetrics]);

  // Sincronización reactiva instantánea con cambios de cualquier entidad crítica
  useDataSync(
    [
      SYNC_ENTITIES.PRODUCTS,
      SYNC_ENTITIES.SUPPLIES,
      SYNC_ENTITIES.STATION_SUPPLIES,
      SYNC_ENTITIES.WAREHOUSE_ITEMS,
      SYNC_ENTITIES.SALES,
      SYNC_ENTITIES.APPOINTMENTS,
      SYNC_ENTITIES.PURCHASES
    ],
    () => {
      // 1. Recargar métricas de abastecimiento
      fetchSuppliesMetrics();

      // 2. Recargar métricas del dashboard general (ventas, citas, clientes, gráficos)
      syncRealtime();

      // 3. Recargar inventario y citas operativas
      loadOperationalData();
    }
  );

  const resetFilters = () => {
    setPeriodFilter("all");
    setYearFilter("all");
    setMonthFilter("all");
    setDateFilter("");
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
              {isRecepcionista ? "Dashboard de Recepción" : "Dashboard Ejecutivo"}
            </h1>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              Sistema en Línea
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isRecepcionista
              ? "Control operativo de agenda, citas del día, clientes e inventario"
              : "Control financiero, agenda, podio de barberos e inventario"}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground bg-card border border-border px-3 py-1.5 rounded-xl shadow-2xs">
          <Clock className="h-3.5 w-3.5 text-primary" />
          <span>Sincronización en Tiempo Real</span>
        </div>
      </div>

      {/* Filtro Temporal y Selector de Año */}
      <FinancialPeriodFilter
        period={periodFilter}
        onPeriodChange={setPeriodFilter}
        year={yearFilter}
        onYearChange={setYearFilter}
        month={monthFilter}
        onMonthChange={setMonthFilter}
        date={dateFilter}
        onDateChange={setDateFilter}
        onReset={resetFilters}
        availableYears={availableYears}
        title="Filtro de Rendimiento Financiero y Ventas"
      />

      {/* KPIs Dinámicos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <SpotlightCard>
          <KPICardContent
            title={periodFilter === "day" ? "Citas Hoy" : `Citas (${periodLabel || "Período"})`}
            value={periodFilter === "day" ? kpis.citasHoy : (kpis.citasPeriodo !== undefined ? kpis.citasPeriodo : kpis.citasHoy)}
            change={
              periodFilter === "day"
                ? (kpis.citasHoy === 0 ? "Agenda libre" : `${kpis.citasHoy} turno(s) activo(s)`)
                : `${kpis.citasPeriodo || 0} cita(s) en ${periodLabel || "período"}`
            }
            positive={true}
            icon={<Calendar className="h-5 w-5 text-primary" />}
            colorClass="bg-primary/10 text-primary"
          />
        </SpotlightCard>

        <SpotlightCard>
          <KPICardContent
            title={periodFilter === "day" ? "Ingresos del Día" : `Ingresos (${periodLabel || "Período"})`}
            value={`$${Number(periodFilter === "day" ? kpis.ingresosHoy : (kpis.ingresosPeriodo !== undefined ? kpis.ingresosPeriodo : kpis.ingresosHoy)).toLocaleString("es-CO")}`}
            change={
              periodFilter === "day"
                ? (kpis.ingresosHoy === 0 ? "Sin cobros aún" : `${kpis.conteoVentasPeriodo || 0} venta(s) hoy`)
                : `${kpis.conteoVentasPeriodo || 0} venta(s) registradas`
            }
            positive={true}
            icon={<DollarSign className="h-5 w-5 text-emerald-500" />}
            colorClass="bg-emerald-500/10 text-emerald-500"
          />
        </SpotlightCard>

        <SpotlightCard>
          <KPICardContent
            title="Clientes Registrados"
            value={kpis.totalClientes}
            change={kpis.totalClientes === 0 ? "Base limpia" : `${kpis.totalClientes} registrado(s)`}
            positive={true}
            icon={<Users className="h-5 w-5 text-amber-500" />}
            colorClass="bg-amber-500/10 text-amber-500"
          />
        </SpotlightCard>

        <SpotlightCard>
          <KPICardContent
            title="Stock Crítico"
            value={kpis.stockCriticoCount}
            change={kpis.stockCriticoCount === 0 ? "Nivel óptimo" : "Requiere compra"}
            positive={kpis.stockCriticoCount === 0}
            icon={<Package className="h-5 w-5 text-rose-500" />}
            colorClass={kpis.stockCriticoCount === 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}
          />
        </SpotlightCard>
      </div>

      {/* PODIO DE BARBEROS DESTACADOS */}
      <motion.div variants={itemVariants} className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold text-foreground tracking-tight">Podio de Barberos Destacados</h2>
          </div>
          <span className="text-xs text-muted-foreground font-medium">
            Rendimiento acumulado: {periodLabel || "Período actual"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topBarbers.map((barber) => (
            <motion.div
              key={barber.rank}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="p-5 rounded-2xl bg-card border border-border/80 shadow-xs relative overflow-hidden flex flex-col justify-between"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center font-bold text-base shadow-xs ${barber.medalColor}`}>
                    #{barber.rank}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">{barber.name}</h3>
                    <p className="text-[11px] text-muted-foreground">{barber.specialty}</p>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${barber.medalColor}`}>
                  {barber.badge}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-border/60 text-center">
                <div className="p-2 bg-secondary/30 rounded-xl">
                  <span className="text-[10px] text-muted-foreground block">Citas</span>
                  <span className="text-xs font-bold text-foreground">{barber.citas}</span>
                </div>
                <div className="p-2 bg-secondary/30 rounded-xl">
                  <span className="text-[10px] text-muted-foreground block">Recaudado</span>
                  <span className="text-xs font-bold text-emerald-500 truncate block">{barber.ingresos}</span>
                </div>
                <div className="p-2 bg-secondary/30 rounded-xl">
                  <span className="text-[10px] text-muted-foreground block">Satisfacción</span>
                  <span className="text-xs font-bold text-amber-500">{barber.satisfaction}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* GRÁFICOS: Finanzas (Ingresos vs Egresos) & Demanda de Servicios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico Financiero */}
        <motion.div
          variants={itemVariants}
          className="bg-card border border-border rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Balance Financiero (Ingresos vs. Egresos)</h3>
              <p className="text-xs text-muted-foreground">Comparativa de Ventas vs Compras a Proveedores</p>
            </div>
            <span className="text-xs font-bold text-muted-foreground bg-secondary px-2.5 py-1 rounded-lg border border-border">
              {yearFilter && yearFilter !== "all" ? `Año ${yearFilter}` : "Histórico"}
            </span>
          </div>

          {salesHistoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={salesHistoryData}>
                <defs>
                  <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C9A24A" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#C9A24A" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorCompras" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="month" stroke="var(--color-muted-foreground)" />
                <YAxis stroke="var(--color-muted-foreground)" />
                <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                <Legend />
                <Area type="monotone" dataKey="ventas" stroke="#C9A24A" strokeWidth={3} fillOpacity={1} fill="url(#colorVentas)" name="Ingresos (Ventas)" />
                <Area type="monotone" dataKey="compras" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorCompras)" name="Egresos (Compras)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex flex-col items-center justify-center text-center p-6 bg-secondary/10 rounded-2xl border border-dashed border-border/80">
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                <TrendingUp className="w-6 h-6 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-bold text-foreground">Sin movimientos financieros registrados</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                El balance entre ventas y compras se graficará automáticamente al registrar las primeras transacciones.
              </p>
            </div>
          )}
        </motion.div>

        {/* Gráfico Demanda de Servicios */}
        <motion.div
          variants={itemVariants}
          className="bg-card border border-border rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Servicios Más Demandados</h3>
              <p className="text-xs text-muted-foreground">Distribución porcentual por tipo de servicio</p>
            </div>
          </div>

          {serviceDemandData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={serviceDemandData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={85}
                  dataKey="value"
                >
                  {serviceDemandData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex flex-col items-center justify-center text-center p-6 bg-secondary/10 rounded-2xl border border-dashed border-border/80">
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                <Scissors className="w-6 h-6 text-muted-foreground/50" />
              </div>
              <p className="text-sm font-bold text-foreground">Sin demanda de servicios registrada</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                La gráfica de distribución porcentual se activará automáticamente a medida que se completen turnos en cabina.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* NUEVA MÉTRICA: CONSUMO DE INSUMOS POR BARBERO (SEMANA / MES) */}
      {(() => {
        const selectedSuppliesBarber = (barbersList || []).find((b) => String(b.id_barbero) === String(suppliesBarberId));
        const dashboardBarberOptions = [
          {
            value: "all",
            label: "Todos los Barberos (Consumo Global)",
            subtitle: "Consolidado total de la barbería"
          },
          ...(barbersList || []).map((b) => ({
            value: String(b.id_barbero),
            label: `${b.nombre} ${b.apellido || ""}`.trim(),
            subtitle: b.especialidad || "Barbero Profesional"
          }))
        ];

        return (
          <motion.div
            variants={itemVariants}
            className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-shadow space-y-5"
          >
            {/* Encabezado y Link al Módulo */}
            <div className="flex items-center justify-between flex-wrap gap-4 border-b border-border/60 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0">
                  <Boxes className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-foreground">
                      Consumo de Insumos por Barbero
                    </h3>
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      Gasto en Servicios
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Monitoreo de consumibles utilizados en servicios para control de costo y rendimiento
                  </p>
                </div>
              </div>

              <Link
                to="/dashboard/abastecimiento"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary/80 hover:bg-secondary text-xs font-bold text-primary border border-border transition-colors cursor-pointer"
              >
                Módulo de Abastecimiento <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Recuadros de los Filtros de la Métrica */}
            <div className="space-y-3">
              {/* Selector de Barbero */}
              <div className="p-4 rounded-xl bg-secondary/25 border border-border/70 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-3 h-3 text-primary" />
                    Barbero a Consultar
                  </label>
                  {suppliesBarberId !== "all" && (
                    <button
                      type="button"
                      onClick={() => setSuppliesBarberId("all")}
                      className="text-[10px] text-primary hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Ver todos
                    </button>
                  )}
                </div>
                <SearchableSelect
                  value={String(suppliesBarberId)}
                  onChange={(val) => setSuppliesBarberId(val)}
                  options={dashboardBarberOptions}
                  placeholder="Seleccionar barbero..."
                  searchPlaceholder="Buscar por nombre o especialidad..."
                  icon={<User className="w-3.5 h-3.5 text-primary" />}
                  size="md"
                  searchable={true}
                  className="w-full"
                />

                {/* Ficha rápida si hay barbero seleccionado */}
                {selectedSuppliesBarber && (
                  <div className="pt-2 border-t border-border/50 flex items-center justify-between flex-wrap gap-2 text-xs">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Viendo consumo de: <strong className="text-foreground">{selectedSuppliesBarber.nombre} {selectedSuppliesBarber.apellido || ""}</strong> ({selectedSuppliesBarber.especialidad || "Estilista"})
                    </span>
                    <span className="text-[11px] text-amber-500 font-bold font-mono">
                      Costo estimado: ${Number(suppliesMetrics.total_costo_estimado || 0).toLocaleString("es-CO")}
                    </span>
                  </div>
                )}
              </div>

              {/* Filtro Temporal y Selector de Año para Consumo de Insumos */}
              <FinancialPeriodFilter
                period={suppliesPeriod}
                onPeriodChange={setSuppliesPeriod}
                year={suppliesYear}
                onYearChange={setSuppliesYear}
                month={suppliesMonth}
                onMonthChange={setSuppliesMonth}
                date={suppliesDate}
                onDateChange={setSuppliesDate}
                onReset={resetSuppliesFilters}
                availableYears={suppliesAvailableYears}
                title="Filtro Temporal de Consumo de Insumos (Día, Semana, Mes, Año)"
                className="bg-secondary/25 border-border/70"
              />
            </div>

        {/* Resumen de Valores de la Métrica */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/70 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Insumos Gastados
              </span>
              <p className="text-xl font-black text-foreground">
                {Number(suppliesMetrics.total_articulos || 0).toLocaleString("es-CO")}{" "}
                <span className="text-xs font-medium text-muted-foreground">un.</span>
              </p>
            </div>
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Boxes className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/70 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Costo Operativo Estimado
              </span>
              <p className="text-xl font-black text-amber-500 font-mono">
                ${Number(suppliesMetrics.total_costo_estimado || 0).toLocaleString("es-CO")}
              </p>
            </div>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-secondary/30 border border-border/70 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                Vales Despachados
              </span>
              <p className="text-xl font-black text-emerald-500">
                {suppliesMetrics.total_despachos || 0}{" "}
                <span className="text-xs font-medium text-muted-foreground">despacho(s)</span>
              </p>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Desglose de Top Insumos Consumidos por el Barbero */}
        {suppliesMetrics.top_consumibles && suppliesMetrics.top_consumibles.length > 0 ? (
          <div className="space-y-2.5 pt-2 border-t border-border/50">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
              Insumos más gastados en {suppliesPeriodLabel} por {suppliesBarberId === "all" ? "el equipo" : "este barbero"}:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {suppliesMetrics.top_consumibles.slice(0, 6).map((prod, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-background border border-border rounded-xl flex items-center justify-between"
                >
                  <span className="text-xs font-bold text-foreground truncate pr-2">
                    {prod.nombre}
                  </span>
                  <span className="text-xs font-mono font-bold text-primary shrink-0">
                    {prod.total_cantidad} un.
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-4 text-center rounded-xl bg-secondary/10 border border-dashed border-border/50 text-xs text-muted-foreground">
            No hay insumos despachados registrados para {suppliesBarberId === "all" ? "ningún barbero" : "este barbero"} en {suppliesPeriodLabel}.
          </div>
        )}
      </motion.div>
    );
  })()}

      {/* FILA: Citas de Hoy en Vivo & Semáforo de Inventario Crítico */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Citas de Hoy */}
        <motion.div
          variants={itemVariants}
          className="bg-card border border-border rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-foreground">Citas de Hoy en Tiempo Real</h3>
                <p className="text-xs text-muted-foreground">Flujo del turno activo en la barbería</p>
              </div>
            </div>

            {todayAppointments.length > 0 ? (
              <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
                {todayAppointments.map((appointment, index) => {
                  const isEnCurso = appointment.status === "En Curso";
                  return (
                    <motion.div
                      key={index}
                      whileHover={{ x: 4 }}
                      transition={{ duration: 0.15 }}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                        isEnCurso
                          ? "border-primary bg-primary/5 shadow-xs barber-pole-badge"
                          : "bg-background border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-xs font-bold text-foreground font-mono bg-card px-2 py-1 rounded-md border border-border">
                          {appointment.time}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">{appointment.client}</p>
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Scissors className="h-3 w-3 text-primary" />
                            {appointment.service} · <span className="font-medium text-foreground">{appointment.barber}</span>
                          </p>
                        </div>
                      </div>

                      <div>
                        {isEnCurso ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary px-2.5 py-1 rounded-full bg-primary/20 border border-primary/30 pulse-gold-glow">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                            En Sillón
                          </span>
                        ) : appointment.status === "Completada" ? (
                          <span className="text-xs font-semibold text-emerald-500 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Lista
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-muted-foreground px-2.5 py-1 rounded-full bg-secondary border border-border">
                            {appointment.status}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center rounded-2xl bg-secondary/10 border border-dashed border-border/80">
                <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                  <Calendar className="w-6 h-6 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-bold text-foreground">No hay citas programadas para hoy</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  La agenda se encuentra libre y lista para recibir clientes en todos los turnos.
                </p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Semáforo de Inventario Crítico */}
        <motion.div
          variants={itemVariants}
          className="bg-card border border-border rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Semáforo de Inventario (Bajo Stock)</h3>
              <p className="text-xs text-muted-foreground">Insumos y productos próximos a agotarse</p>
            </div>
            {criticalInventory.length > 0 ? (
              <span className="flex items-center gap-1 text-xs font-bold text-rose-500 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20">
                <AlertTriangle className="h-3.5 w-3.5" />
                Alerta Activa ({criticalInventory.length})
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Niveles Óptimos
              </span>
            )}
          </div>

          {criticalInventory.length > 0 ? (
            <div className="space-y-3.5">
              {criticalInventory.map((item, idx) => (
                <div key={idx} className="p-3 bg-secondary/20 border border-border/70 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">{item.name}</span>
                    <span className="font-mono font-bold text-rose-500">
                      {item.stock} / {item.min} un.
                    </span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2 overflow-hidden border border-border/40">
                    <div
                      className="bg-gradient-to-r from-rose-500 to-amber-500 h-full rounded-full transition-all"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Categoría: {item.category}</span>
                    <span className="font-semibold text-rose-400">¡Reponer pronto!</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 px-4 text-center rounded-2xl bg-secondary/10 border border-dashed border-border/80">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
              </div>
              <p className="text-sm font-bold text-foreground">Inventario en niveles adecuados</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                Todos los productos y herramientas de cabina cuentan con stock suficiente.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Alertas Operativas */}
      <motion.div
        variants={itemVariants}
        className="bg-card border border-border rounded-2xl p-6 shadow-xs"
      >
        <h3 className="text-base font-bold text-foreground mb-3">Alertas Operativas del Sistema</h3>
        <div className="space-y-2.5">
          <AlertItem
            type="success"
            message="Sistema operativo y en línea. Todos los módulos (Citas, Clientes, Ventas e Inventario) se encuentran sincronizados y listos para operar."
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

function KPICardContent({ title, value, change, positive, icon, colorClass }) {
  return (
    <div className="p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</span>
        <div className={`p-2.5 rounded-xl ${colorClass}`}>{icon}</div>
      </div>
      <div>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          <AnimatedCounter value={value} />
        </h3>
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
          <span className={`text-xs font-semibold flex items-center gap-1 ${positive ? "text-emerald-500" : "text-rose-500"}`}>
            <TrendingUp className={`h-3.5 w-3.5 ${!positive && "rotate-180"}`} />
            {change}
          </span>
          <span className="text-[10px] text-muted-foreground font-medium">Actualizado hoy</span>
        </div>
      </div>
    </div>
  );
}

function AlertItem({ type, message }) {
  const colors = {
    warning: "bg-amber-500/10 border-amber-500/20 text-amber-500",
    info: "bg-primary/10 border-primary/20 text-primary",
    success: "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
  };
  return (
    <motion.div
      whileHover={{ scale: 1.008 }}
      transition={{ duration: 0.15 }}
      className={`flex items-start gap-3 p-3.5 rounded-xl border ${colors[type]}`}
    >
      <AlertCircle className="h-4.5 w-4.5 mt-0.5 shrink-0" />
      <p className="text-xs font-medium text-foreground">{message}</p>
    </motion.div>
  );
}
